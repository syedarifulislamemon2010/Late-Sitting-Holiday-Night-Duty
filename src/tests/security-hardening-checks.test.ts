import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockGetCurrentUser = vi.fn();
const mockDbLimit = vi.fn(async (): Promise<unknown[]> => []);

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
          limit: () => mockDbLimit(),
          then: vi.fn((cb: (v: unknown[]) => unknown) => Promise.resolve(cb([]))),
        })),
        then: vi.fn((cb: (v: unknown[]) => unknown) => Promise.resolve(cb([]))),
      })),
    })),
    execute: vi.fn(async () => []),
  },
}));

describe('Zero-regression security hardening checks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDbLimit.mockResolvedValue([]);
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

  it('/api/leaves/balance fails closed for a zero-cell non-admin querying another employee', async () => {
    const { GET } = await import('@/app/api/leaves/balance/route');

    mockGetCurrentUser.mockResolvedValueOnce({
      id: 6,
      username: '026800',
      name: 'NoCellUser',
      role: 'USER',
      cells: [],
    });
    mockDbLimit.mockResolvedValueOnce([{ cellId: 2 }]);

    const res = await GET(new Request('http://localhost:3000/api/leaves/balance?bankId=021766'));
    expect(res.status).toBe(403);
  });

  it('generate-bill-memo fails closed for a zero-cell non-admin modifying another cell order', async () => {
    const { POST } = await import('@/app/api/documents/generate-bill-memo/route');

    mockGetCurrentUser.mockResolvedValueOnce({
      id: 7,
      username: '026801',
      name: 'NoCellOperator',
      role: 'USER',
      cells: [],
    });
    mockDbLimit.mockResolvedValueOnce([{ id: 12, orderRef: 'JB/ITD/2026-99', cellName: 'Core Banking Cell' }]);

    const res = await POST(
      new Request('http://localhost:3000/api/documents/generate-bill-memo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          billRef: 'JB/ITD/2026-99',
          billDate: '2026-12-29',
          subjectText: 'বিল মেমো',
          openingParagraph: 'অতিরিক্ত ডিউটি ভাতা বিল।',
          representativeName: 'জনাব করিম',
          representativeDesignation: 'অফিসার',
          summaries: [],
        }),
      })
    );
    expect(res.status).toBe(403);
  });
});
