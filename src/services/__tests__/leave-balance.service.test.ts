import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LeaveBalanceService } from '../leave-balance.service';
import { db } from '@/lib/db';

vi.mock('@/lib/db', () => {
  return {
    db: {
      select: vi.fn(),
    },
  };
});

describe('LeaveBalanceService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return default balance when bankId is empty', async () => {
    const result = await LeaveBalanceService.calculateLeaveBalance('');
    expect(result.casualTotal).toBe(20);
    expect(result.casualUsed).toBe(0);
    expect(result.casualRemaining).toBe(20);
    expect(result.ordinaryTotal).toBe(0);
    expect(result.specialTotal).toBe(0);
  });

  it('should calculate accurate leave balance when service book recorded casualUsed is 7', async () => {
    const mockYearApps = [
      {
        id: 10,
        bankId: '026795',
        startDate: '2026-09-09',
        endDate: '2026-09-09',
        leaveType: 'CASUAL',
        casualTotal: 20,
        casualUsed: 7,
      }
    ];

    const mockLatestApps = [
      {
        id: 10,
        bankId: '026795',
        casualTotal: 20,
        casualUsed: 7,
        ordinaryTotal: 120,
        ordinaryUsed: 0,
        specialTotal: 0,
        specialUsed: 0,
      }
    ];

    const mockHolidays = [
      { id: 1, date: '2026-02-21', name: 'Shaheed Day', isWorkingDay: false }
    ];

    let selectCallCount = 0;
    (db.select as unknown as ReturnType<typeof vi.fn>).mockImplementation(() => ({
      from: vi.fn().mockImplementation(() => {
        selectCallCount++;
        if (selectCallCount === 1) {
          // yearApplications query
          return {
            where: vi.fn().mockReturnValue({
              orderBy: vi.fn().mockResolvedValue(mockYearApps),
            }),
          };
        } else if (selectCallCount === 2) {
          // latestApplications query
          return {
            where: vi.fn().mockReturnValue({
              orderBy: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue(mockLatestApps),
              }),
            }),
          };
        } else {
          // holidays query
          return Promise.resolve(mockHolidays);
        }
      }),
    }));

    const result = await LeaveBalanceService.calculateLeaveBalance('026795', 2026);
    expect(result.casualTotal).toBe(20);
    expect(result.casualUsed).toBe(7);
    expect(result.casualRemaining).toBe(13); // 20 - 7 = 13
    expect(result.ordinaryTotal).toBe(120);
    expect(result.ordinaryRemaining).toBe(120);
    expect(result.specialTotal).toBe(0);
  });

  it('should prioritize the highest recorded casualUsed or calculated leave days', async () => {
    const mockYearApps = [
      {
        id: 2,
        bankId: '028166',
        startDate: '2026-09-01',
        endDate: '2026-09-01',
        leaveType: 'CASUAL',
        casualTotal: 20,
        casualUsed: 7,
      },
      {
        id: 1,
        bankId: '028166',
        startDate: '2026-07-16',
        endDate: '2026-07-16',
        leaveType: 'CASUAL',
        casualTotal: 20,
        casualUsed: 6,
      }
    ];

    const mockLatestApps = [mockYearApps[0]];
    const mockHolidays: unknown[] = [];

    let selectCallCount = 0;
    (db.select as unknown as ReturnType<typeof vi.fn>).mockImplementation(() => ({
      from: vi.fn().mockImplementation(() => {
        selectCallCount++;
        if (selectCallCount === 1) {
          return {
            where: vi.fn().mockReturnValue({
              orderBy: vi.fn().mockResolvedValue(mockYearApps),
            }),
          };
        } else if (selectCallCount === 2) {
          return {
            where: vi.fn().mockReturnValue({
              orderBy: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue(mockLatestApps),
              }),
            }),
          };
        } else {
          return Promise.resolve(mockHolidays);
        }
      }),
    }));

    const result = await LeaveBalanceService.calculateLeaveBalance('028166', 2026);
    expect(result.casualTotal).toBe(20);
    expect(result.casualUsed).toBe(7);
    expect(result.casualRemaining).toBe(13);
  });

  it('should reset casual leave balance to 20 / 0 / 20 for new calendar year 2027 even if 2026 had custom total or full usage', async () => {
    const mockYearApps2027: unknown[] = [];
    const mockLatestAppsFrom2026 = [
      {
        id: 25,
        bankId: '026799',
        startDate: '2026-12-20',
        endDate: '2026-12-20',
        leaveType: 'CASUAL',
        casualTotal: 15,
        casualUsed: 15,
        ordinaryTotal: 180,
        ordinaryUsed: 12,
        specialTotal: 10,
        specialUsed: 2,
      }
    ];
    const mockHolidays: unknown[] = [];

    let selectCallCount = 0;
    (db.select as unknown as ReturnType<typeof vi.fn>).mockImplementation(() => ({
      from: vi.fn().mockImplementation(() => {
        selectCallCount++;
        if (selectCallCount === 1) {
          return {
            where: vi.fn().mockReturnValue({
              orderBy: vi.fn().mockResolvedValue(mockYearApps2027),
            }),
          };
        } else if (selectCallCount === 2) {
          return {
            where: vi.fn().mockReturnValue({
              orderBy: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue(mockLatestAppsFrom2026),
              }),
            }),
          };
        } else {
          return Promise.resolve(mockHolidays);
        }
      }),
    }));

    const result = await LeaveBalanceService.calculateLeaveBalance('026799', 2027);
    expect(result.year).toBe(2027);
    expect(result.casualTotal).toBe(20);
    expect(result.casualUsed).toBe(0);
    expect(result.casualRemaining).toBe(20);
    // Service Book ordinary & special balances carry forward from latestApp
    expect(result.ordinaryTotal).toBe(180);
    expect(result.ordinaryUsed).toBe(12);
    expect(result.ordinaryRemaining).toBe(168);
    expect(result.specialTotal).toBe(10);
    expect(result.specialUsed).toBe(2);
    expect(result.specialRemaining).toBe(8);
  });
});
