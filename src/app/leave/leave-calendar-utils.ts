import { ALL_DEFAULT_HOLIDAYS, isNonWorkingDay } from '@/lib/leave-calculator';
import { isOrdinaryLeaveType } from '@/constants/leave';
import { Holiday, Leave } from './types';

export const BN_MONTH_NAMES = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export const BN_WEEKDAY_HEADERS = [
  'রবি',
  'সোম',
  'মঙ্গল',
  'বুধ',
  'বৃহঃ',
  'শুক্র',
  'শনি',
];

export interface LeaveCalendarDayCell {
  day: number | null;
  dateStr: string | null;
  isToday: boolean;
  isWeekend: boolean;
  isHoliday: boolean;
  isWorkingDayOverride: boolean;
  holidayName: string | null;
  leavesOnDay: Leave[];
}

export interface LeaveMonthSummary {
  totalApplications: number;
  uniqueApplicants: number;
  casualApplications: number;
  ordinaryApplications: number;
  totalCoveredDayInstances: number;
}

export function formatIsoDateParts(year: number, monthIndex0: number, day: number): string {
  const m = String(monthIndex0 + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function parseIsoDateParts(dateStr: string): { year: number; monthIndex0: number; day: number } | null {
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = parseInt(match[1], 10);
  const monthIndex0 = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  if (monthIndex0 < 0 || monthIndex0 > 11 || day < 1 || day > 31) return null;
  return { year, monthIndex0, day };
}

export function doesLeaveCoverDate(leave: Pick<Leave, 'startDate' | 'endDate'>, dateStr: string): boolean {
  if (!leave.startDate || !leave.endDate || !dateStr) return false;
  return leave.startDate <= dateStr && dateStr <= leave.endDate;
}

export function resolveHolidayNameForDate(dateStr: string, dbHolidays: Holiday[]): { name: string | null; isWorkingOverride: boolean } {
  const dbMatch = dbHolidays.find((h) => h.date === dateStr);
  if (dbMatch) {
    return {
      name: dbMatch.isWorkingDay ? `${dbMatch.name} (বিশেষ কর্মদিবস)` : dbMatch.name,
      isWorkingOverride: Boolean(dbMatch.isWorkingDay),
    };
  }
  const defaultMatch = ALL_DEFAULT_HOLIDAYS.find((h) => h.date === dateStr);
  return {
    name: defaultMatch ? defaultMatch.name : null,
    isWorkingOverride: dateStr === '2026-05-23' || dateStr === '2026-10-17',
  };
}

export function buildLeaveMonthMatrix(
  year: number,
  monthIndex0: number,
  leaves: Leave[],
  dbHolidays: Holiday[],
  todayStr: string
): LeaveCalendarDayCell[] {
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, monthIndex0, 1).getDay(); // 0=Sun..6=Sat

  const cells: LeaveCalendarDayCell[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push({
      day: null,
      dateStr: null,
      isToday: false,
      isWeekend: false,
      isHoliday: false,
      isWorkingDayOverride: false,
      holidayName: null,
      leavesOnDay: [],
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = formatIsoDateParts(year, monthIndex0, day);
    const dow = new Date(year, monthIndex0, day).getDay();
    const { name: holidayName, isWorkingOverride } = resolveHolidayNameForDate(dateStr, dbHolidays);
    const isWeekend = (dow === 5 || dow === 6) && !isWorkingOverride;
    const isHoliday = !isWorkingOverride && Boolean(holidayName) && isNonWorkingDay(dateStr, dbHolidays);
    const leavesOnDay = leaves.filter((lv) => doesLeaveCoverDate(lv, dateStr));

    cells.push({
      day,
      dateStr,
      isToday: dateStr === todayStr,
      isWeekend,
      isHoliday,
      isWorkingDayOverride: isWorkingOverride,
      holidayName,
      leavesOnDay,
    });
  }

  // Pad trailing cells to complete the final week row cleanly
  while (cells.length % 7 !== 0) {
    cells.push({
      day: null,
      dateStr: null,
      isToday: false,
      isWeekend: false,
      isHoliday: false,
      isWorkingDayOverride: false,
      holidayName: null,
      leavesOnDay: [],
    });
  }

  return cells;
}

export function summarizeMonthLeaves(
  year: number,
  monthIndex0: number,
  leaves: Leave[]
): LeaveMonthSummary {
  const monthStart = formatIsoDateParts(year, monthIndex0, 1);
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const monthEnd = formatIsoDateParts(year, monthIndex0, daysInMonth);

  const overlapping = leaves.filter(
    (lv) => lv.startDate && lv.endDate && lv.startDate <= monthEnd && lv.endDate >= monthStart
  );

  const applicantKeys = new Set<string>();
  let casualApplications = 0;
  let ordinaryApplications = 0;

  overlapping.forEach((lv) => {
    const key = (lv.bankId || lv.applicantName || String(lv.id)).trim().toLowerCase();
    applicantKeys.add(key);
    if (isOrdinaryLeaveType(lv.leaveType)) {
      ordinaryApplications++;
    } else {
      casualApplications++;
    }
  });

  let totalCoveredDayInstances = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const dStr = formatIsoDateParts(year, monthIndex0, day);
    for (const lv of overlapping) {
      if (doesLeaveCoverDate(lv, dStr)) {
        totalCoveredDayInstances++;
      }
    }
  }

  return {
    totalApplications: overlapping.length,
    uniqueApplicants: applicantKeys.size,
    casualApplications,
    ordinaryApplications,
    totalCoveredDayInstances,
  };
}
