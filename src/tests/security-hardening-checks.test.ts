import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import http from 'http';
import { EventEmitter } from 'events';

const mockGetCurrentUser = vi.fn();

vi.mock('@/lib/auth-wrapper', () => ({
  getCurrentUser: () => mockGetCurrentUser(),
  invalidateUserCache: vi.fn(),
}));

vi.mock('@/lib/audit', () => ({
  logActivity: vi.fn(async () => true),
}));

vi.mock('@/lib/db', () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          limit: vi.fn(async () => []),
          then: vi.fn((cb: (v: unknown[]) => unknown) => Promise.resolve(cb([]))),
        })),
        then: vi.fn((cb: (v: unknown[]) => unknown) => Promise.resolve(cb([]))),
      })),
    })),
    execute: vi.fn(async () => []),
  },
}));

describe('Zero-regression security hardening checks', () => {
  const originalSmsAuth = process.env.SMS_API_AUTH;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    if (originalSmsAuth !== undefined) {
      process.env.SMS_API_AUTH = originalSmsAuth;
    } else {
      delete process.env.SMS_API_AUTH;
    }
  });

  it('sendJanataSms supports SMS_API_AUTH override and preserves fallback when unset', async () => {
    const capturedHeaders: Array<Record<string, unknown>> = [];
    const reqSpy = vi.spyOn(http, 'request').mockImplementation(((
      options: http.RequestOptions,
      cb?: (res: http.IncomingMessage) => void
    ) => {
      capturedHeaders.push((options.headers ?? {}) as Record<string, unknown>);
      const reqEmitter = new EventEmitter() as unknown as http.ClientRequest & EventEmitter;
      reqEmitter.write = vi.fn(() => true);
      reqEmitter.end = vi.fn(() => {
        const resEmitter = new EventEmitter() as unknown as http.IncomingMessage & EventEmitter;
        cb?.(resEmitter);
        resEmitter.emit('data', JSON.stringify({ StatusCode: 1, StatusText: 'SUCCESS', SmsID: 'mock-1' }));
        resEmitter.emit('end');
        return reqEmitter;
      });
      reqEmitter.destroy = vi.fn(() => reqEmitter);
      return reqEmitter;
    }) as typeof http.request);

    try {
      delete process.env.SMS_API_AUTH;
      const { sendJanataSms } = await import('@/lib/sms');
      const fallbackResult = await sendJanataSms('01712345678', 'Test OTP');
      expect(fallbackResult.success).toBe(true);
      expect(typeof capturedHeaders[0]?.Authorization).toBe('string');
      expect(String(capturedHeaders[0]?.Authorization)).toContain('Basic ');

      process.env.SMS_API_AUTH = '"Basic custom-override-token"';
      const overrideResult = await sendJanataSms('01712345678', 'Test OTP 2');
      expect(overrideResult.success).toBe(true);
      expect(capturedHeaders[1]?.Authorization).toBe('Basic custom-override-token');
    } finally {
      reqSpy.mockRestore();
    }
  });

  it('sendJanataSms reports clear HTTP 401 auth error instead of invalid JSON error and clearOtp resets cooldown', async () => {
    const reqSpy = vi.spyOn(http, 'request').mockImplementation(((
      _options: http.RequestOptions,
      cb?: (res: http.IncomingMessage) => void
    ) => {
      const reqEmitter = new EventEmitter() as unknown as http.ClientRequest & EventEmitter;
      reqEmitter.write = vi.fn(() => true);
      reqEmitter.end = vi.fn(() => {
        const resEmitter = new EventEmitter() as unknown as http.IncomingMessage & EventEmitter;
        resEmitter.statusCode = 401;
        cb?.(resEmitter);
        resEmitter.emit('end');
        return reqEmitter;
      });
      reqEmitter.destroy = vi.fn(() => reqEmitter);
      return reqEmitter;
    }) as typeof http.request);

    try {
      const { sendJanataSms } = await import('@/lib/sms');
      const result = await sendJanataSms('01712345678', 'Test OTP');
      expect(result.success).toBe(false);
      expect(result.statusCode).toBe(401);
      expect(result.error).toContain('HTTP 401');

      const { issueOtp, checkCanSendOtp, clearOtp } = await import('@/lib/otp-store');
      issueOtp('099999', '01712345678');
      expect(checkCanSendOtp('099999').allowed).toBe(false);
      clearOtp('099999');
      expect(checkCanSendOtp('099999').allowed).toBe(true);
    } finally {
      reqSpy.mockRestore();
    }
  });

  it('generate-bill-memo enforces early auth and rejects unauthenticated or EMPLOYEE requests', async () => {
    const { POST } = await import('@/app/api/documents/generate-bill-memo/route');

    mockGetCurrentUser.mockResolvedValueOnce(null);
    const unauthRes = await POST(
      new Request('http://localhost:3000/api/documents/generate-bill-memo', {
        method: 'POST',
        body: JSON.stringify({}),
      })
    );
    expect(unauthRes.status).toBe(401);

    mockGetCurrentUser.mockResolvedValueOnce({
      id: 10,
      username: '099999',
      name: 'Emp',
      role: 'EMPLOYEE',
      cells: [],
    });
    const empRes = await POST(
      new Request('http://localhost:3000/api/documents/generate-bill-memo', {
        method: 'POST',
        body: JSON.stringify({}),
      })
    );
    expect(empRes.status).toBe(403);
  });

  it('generate-office-order enforces early auth and rejects unauthenticated or EMPLOYEE requests', async () => {
    const { POST } = await import('@/app/api/documents/generate-office-order/route');

    mockGetCurrentUser.mockResolvedValueOnce(null);
    const unauthRes = await POST(
      new Request('http://localhost:3000/api/documents/generate-office-order', {
        method: 'POST',
        body: JSON.stringify({}),
      })
    );
    expect(unauthRes.status).toBe(401);

    mockGetCurrentUser.mockResolvedValueOnce({
      id: 10,
      username: '099999',
      name: 'Emp',
      role: 'EMPLOYEE',
      cells: [],
    });
    const empRes = await POST(
      new Request('http://localhost:3000/api/documents/generate-office-order', {
        method: 'POST',
        body: JSON.stringify({}),
      })
    );
    expect(empRes.status).toBe(403);
  });

  it('/api/backup GET disables unencrypted format=raw export', async () => {
    const { NextRequest } = await import('next/server');
    const { GET } = await import('@/app/api/backup/route');

    mockGetCurrentUser.mockResolvedValueOnce({
      id: 1,
      username: 'admin',
      name: 'Admin',
      role: 'ADMIN',
      cells: [],
    });
    const res = await GET(new NextRequest('http://localhost:3000/api/backup?format=raw'));
    expect(res.status).toBe(403);
  });

  it('/api/leaves/balance prevents EMPLOYEE from querying another bankId', async () => {
    const { GET } = await import('@/app/api/leaves/balance/route');

    mockGetCurrentUser.mockResolvedValueOnce({
      id: 5,
      username: '026799',
      name: 'Officer',
      role: 'EMPLOYEE',
      cells: [],
    });
    const res = await GET(new Request('http://localhost:3000/api/leaves/balance?bankId=021766'));
    expect(res.status).toBe(403);
  });

  it('/api/auth/forgot-password avoids bankId enumeration when user is missing', async () => {
    const { POST } = await import('@/app/api/auth/forgot-password/route');
    const res = await POST(
      new Request('http://localhost:3000/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ action: 'SEND_OTP', bankId: '999999', mobile: '01711111111' }),
      })
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('verification_failed');
  });
});
