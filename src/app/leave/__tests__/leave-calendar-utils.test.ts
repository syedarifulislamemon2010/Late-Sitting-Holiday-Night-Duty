import { describe, it, expect } from 'vitest';
import {
  buildLeaveMonthMatrix,
  doesLeaveCoverDate,
  summarizeMonthLeaves,
} from '../leave-calendar-utils';
import type { Holiday, Leave } from '../types';

const makeLeave = (overrides: Partial<Leave> = {}): Leave => ({
  id: 1,
  leaveType: 'CASUAL',
  startDate: '2026-12-14',
  endDate: '2026-12-15',
  applicationDate: '2026-12-13',
  applicantName: 'দেবাশীষ কুমার দে',
  designation: 'সিনিয়র অফিসার',
  bankId: '026799',
  cellName: 'অনলাইন ব্যাংকিং ডিপার্টমেন্ট',
  leaveLocation: 'ঢাকা',
  mobileNo: '01700000000',
  selectedDistrict: 'ঢাকা',
  delegateId: null,
  casualTotal: 20,
  casualUsed: 5,
  ordinaryTotal: 0,
  ordinaryUsed: 0,
  specialTotal: 0,
  specialUsed: 0,
  ...overrides,
});

describe('leave-calendar-utils', () => {
  it('doesLeaveCoverDate matches inclusive start/end boundaries', () => {
    const leave = makeLeave({ startDate: '2026-12-14', endDate: '2026-12-16' });
    expect(doesLeaveCoverDate(leave, '2026-12-13')).toBe(false);
    expect(doesLeaveCoverDate(leave, '2026-12-14')).toBe(true);
    expect(doesLeaveCoverDate(leave, '2026-12-15')).toBe(true);
    expect(doesLeaveCoverDate(leave, '2026-12-16')).toBe(true);
    expect(doesLeaveCoverDate(leave, '2026-12-17')).toBe(false);
  });

  it('buildLeaveMonthMatrix builds 7-column grid with holidays, overrides, and leave assignments', () => {
    const leaves = [
      makeLeave({ id: 10, startDate: '2026-12-14', endDate: '2026-12-15', bankId: '026799' }),
      makeLeave({
        id: 11,
        leaveType: 'ORDINARY',
        startDate: '2026-12-15',
        endDate: '2026-12-15',
        applicantName: 'সৈয়দ আরিফুল ইসলাম ইমন',
        bankId: '034269',
      }),
    ];
    const dbHolidays: Holiday[] = [
      { date: '2026-12-19', name: 'বিশেষ ব্যাংক খোলা', isWorkingDay: true }, // Saturday working override
    ];

    const matrix = buildLeaveMonthMatrix(2026, 11, leaves, dbHolidays, '2026-12-14');
    expect(matrix.length % 7).toBe(0);

    const dec14 = matrix.find((c) => c.dateStr === '2026-12-14');
    const dec15 = matrix.find((c) => c.dateStr === '2026-12-15');
    const dec16 = matrix.find((c) => c.dateStr === '2026-12-16'); // Victory Day default 2026 holiday
    const dec18 = matrix.find((c) => c.dateStr === '2026-12-18'); // Friday weekend
    const dec19 = matrix.find((c) => c.dateStr === '2026-12-19'); // Saturday working override

    expect(dec14?.isToday).toBe(true);
    expect(dec14?.leavesOnDay).toHaveLength(1);
    expect(dec15?.leavesOnDay).toHaveLength(2);
    expect(dec16?.isHoliday).toBe(true);
    expect(dec16?.holidayName).toContain('বিজয় দিবস');
    expect(dec18?.isWeekend).toBe(true);
    expect(dec19?.isWorkingDayOverride).toBe(true);
    expect(dec19?.isWeekend).toBe(false);
  });

  it('summarizeMonthLeaves accurately separates CL and OL and deduplicates applicants', () => {
    const leaves = [
      makeLeave({ id: 1, leaveType: 'CASUAL', startDate: '2026-12-01', endDate: '2026-12-02', bankId: '026799' }),
      makeLeave({ id: 2, leaveType: 'STATION_LEAVE', startDate: '2026-12-10', endDate: '2026-12-10', bankId: '026799' }),
      makeLeave({ id: 3, leaveType: 'ORDINARY', startDate: '2026-12-20', endDate: '2026-12-22', bankId: '034269' }),
      makeLeave({ id: 4, leaveType: 'CASUAL', startDate: '2026-11-10', endDate: '2026-11-12', bankId: '011111' }),
    ];

    const summary = summarizeMonthLeaves(2026, 11, leaves);
    expect(summary.totalApplications).toBe(3);
    expect(summary.uniqueApplicants).toBe(2);
    expect(summary.casualApplications).toBe(2);
    expect(summary.ordinaryApplications).toBe(1);
    expect(summary.totalCoveredDayInstances).toBe(6);
  });
});
