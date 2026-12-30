import { describe, it, expect } from 'vitest';
import { getClosingDayLateSittingMessage, getEffectiveClosingDate, isBankClosingDay, isBankClosingDayAsync } from '../closing-day';
import { getHolidayStatus, isDateDisabledForType } from '@/app/roster/types';
import { computeReportData } from '@/app/billing/utils/billingCalculations';
import type { Employee, OfficeOrder } from '@/app/billing/types';

function makeUtcWeekendOrHolidayFn(extraHolidays: string[] = []) {
  const holidaySet = new Set(extraHolidays);
  return (dateStr: string): boolean => {
    if (holidaySet.has(dateStr)) return true;
    const [y, m, d] = dateStr.split('-').map(Number);
    const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return day === 5 || day === 6; // Friday or Saturday in Bangladesh
  };
}

describe('Bank Closing Day Rules (৩০ জুন ও ৩০ ডিসেম্বর)', () => {
  it('treats June 30 and December 30 as Closing Day when they fall on an office working day', () => {
    const isNonWorking = makeUtcWeekendOrHolidayFn();
    // 2026-06-30 = Tuesday, 2026-12-30 = Wednesday, 2027-12-30 = Thursday
    expect(isBankClosingDay('2026-06-30', isNonWorking)).toBe(true);
    expect(isBankClosingDay('2026-06-29', isNonWorking)).toBe(false);
    expect(isBankClosingDay('2026-12-30', isNonWorking)).toBe(true);
    expect(isBankClosingDay('2026-12-29', isNonWorking)).toBe(false);
    expect(isBankClosingDay('2027-12-30', isNonWorking)).toBe(true);
    expect(isBankClosingDay('2027-12-29', isNonWorking)).toBe(false);
    expect(isBankClosingDay('2026-12-15', isNonWorking)).toBe(false);
  });

  it('shifts Closing Day to preceding Thursday when June 30 falls on Friday (e.g. 2028-06-30)', () => {
    const isNonWorking = makeUtcWeekendOrHolidayFn();
    expect(getEffectiveClosingDate(2028, 6, isNonWorking)).toBe('2028-06-29');
    expect(isBankClosingDay('2028-06-30', isNonWorking)).toBe(false);
    expect(isBankClosingDay('2028-06-29', isNonWorking)).toBe(true);
  });

  it('shifts Closing Day to preceding Thursday when December 30 falls on Saturday (e.g. 2028-12-30)', () => {
    const isNonWorking = makeUtcWeekendOrHolidayFn();
    expect(getEffectiveClosingDate(2028, 12, isNonWorking)).toBe('2028-12-28');
    expect(isBankClosingDay('2028-12-30', isNonWorking)).toBe(false);
    expect(isBankClosingDay('2028-12-29', isNonWorking)).toBe(false);
    expect(isBankClosingDay('2028-12-28', isNonWorking)).toBe(true);
  });

  it('shifts Closing Day back further when 30th is declared a public holiday', async () => {
    const isNonWorking = makeUtcWeekendOrHolidayFn(['2027-12-30']);
    expect(getEffectiveClosingDate(2027, 12, isNonWorking)).toBe('2027-12-29');
    expect(await isBankClosingDayAsync('2027-12-29', async (d) => isNonWorking(d))).toBe(true);
    expect(await isBankClosingDayAsync('2027-12-30', async (d) => isNonWorking(d))).toBe(false);
  });

  it('integrates Closing Day status with Roster helpers and blocks only LATE_SITTING', () => {
    const status = getHolidayStatus('2026-12-30', []);
    expect(status.isWorkingDay).toBe(true);
    expect(status.isClosingDay).toBe(true);
    expect(isDateDisabledForType(status.isWorkingDay, 'LATE_SITTING', status.isClosingDay)).toBe(true);
    expect(isDateDisabledForType(status.isWorkingDay, 'NIGHT_SHIFT', status.isClosingDay)).toBe(false);

    const normalDay = getHolidayStatus('2026-12-15', []);
    expect(normalDay.isWorkingDay).toBe(true);
    expect(normalDay.isClosingDay).toBe(false);
    expect(isDateDisabledForType(normalDay.isWorkingDay, 'LATE_SITTING', normalDay.isClosingDay)).toBe(false);

    // Explicitly verify day before working Closing Day (29 Dec / 29 June) IS allowed for Late Sitting
    const dec29 = getHolidayStatus('2026-12-29', []);
    expect(dec29.isWorkingDay).toBe(true);
    expect(dec29.isClosingDay).toBe(false);
    expect(isDateDisabledForType(dec29.isWorkingDay, 'LATE_SITTING', dec29.isClosingDay)).toBe(false);

    const june29 = getHolidayStatus('2026-06-29', []);
    expect(june29.isWorkingDay).toBe(true);
    expect(june29.isClosingDay).toBe(false);
    expect(isDateDisabledForType(june29.isWorkingDay, 'LATE_SITTING', june29.isClosingDay)).toBe(false);

    const decMsg = getClosingDayLateSittingMessage('2026-12-30');
    expect(decMsg).toContain('৩০ ডিসেম্বর, ২০২৬');
    expect(decMsg).toContain('পূর্ববর্তী কর্মদিবসে লেট সিটিং দেওয়া যাবে');
    expect(decMsg).not.toContain('৩০ জুন');

    const juneMsg = getClosingDayLateSittingMessage('2026-06-30');
    expect(juneMsg).toContain('৩০ জুন, ২০২৬');
    expect(juneMsg).toContain('পূর্ববর্তী কর্মদিবসে লেট সিটিং দেওয়া যাবে');
    expect(juneMsg).not.toContain('৩০ ডিসেম্বর');

    const shiftedMsg = getClosingDayLateSittingMessage('2028-12-28');
    expect(shiftedMsg).toContain('৩০ ডিসেম্বর, ২০২৮ ছুটির দিন হওয়ায়');
    expect(shiftedMsg).toContain('২৮ ডিসেম্বর, ২০২৮');
    expect(shiftedMsg).not.toContain('৩০ জুন');
  });
});

describe('Billing Consolidated Report Seniority Sorting', () => {
  const sampleCell = { id: 9, name: 'R09 Development & Customization Cell', description: null };

  const employees: Employee[] = [
    {
      id: 101,
      name: 'মোঃ রিয়াজুল হাসান', // NFD য়
      designation: 'সিনিয়র প্রিন্সিপাল অফিসার (এসপিও)',
      bankId: '021728',
      fileNo: 'SPO-021728',
      cellId: 9,
      cell: sampleCell,
    },
    {
      id: 102,
      name: 'মোঃ শাহিনুর রহমান',
      designation: 'সিনিয়র প্রিন্সিপাল অফিসার (এসপিও)',
      bankId: '018273',
      fileNo: 'SPO-018273',
      cellId: 9,
      cell: sampleCell,
    },
  ];

  it('orders Shahinur before Riazul in employeesBreakdown even when Riazul has higher amount/days and no employeeId in bill duties', () => {
    const orders: OfficeOrder[] = [
      {
        id: 1,
        orderRef: 'BILL-LS-1',
        orderDate: '2026-12-30',
        category: 'BILL_LATE_SITTING',
        employeeName: 'মোঃ রিয়াজুল হাসান',
        cellName: sampleCell.name,
        status: 'Approved',
        duties: [
          {
            employeeName: 'জনাব মোঃ রিয়াজুল হাসান', // NFC য় and honourific prefix, no employeeId
            designation: 'সিনিয়র প্রিন্সিপাল অফিসার (এসপিও)',
            days: 16,
            totalTransport: 2500,
            totalApyaon: 3600,
            grandTotal: 6100,
          },
          {
            employeeName: 'জনাব মোঃ শাহিনুর রহমান',
            designation: 'সিনিয়র প্রিন্সিপাল অফিসার (এসপিও)',
            days: 4,
            totalTransport: 400,
            totalApyaon: 800,
            grandTotal: 1200,
          },
        ],
      },
    ];

    const report = computeReportData(orders, '2026-12-30', employees);
    expect(report.employeesBreakdown).toHaveLength(2);
    expect(report.employeesBreakdown[0].employeeName).toContain('শাহিনুর');
    expect(report.employeesBreakdown[0].bankId).toBe('018273');
    expect(report.employeesBreakdown[1].employeeName.replace(/\u09DF/g, '\u09AF\u09BC')).toContain('রিয়াজুল');
    expect(report.employeesBreakdown[1].bankId).toBe('021728');
  });
});
