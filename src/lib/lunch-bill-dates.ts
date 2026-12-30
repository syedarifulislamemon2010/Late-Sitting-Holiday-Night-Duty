import { ALL_DEFAULT_HOLIDAYS } from '@/constants/holidays';

export interface LunchBillHolidayLike {
  date: string;
  name?: string;
  isWorkingDay?: boolean;
}

export interface LunchBillDateBounds {
  monthStart: string;
  monthEnd: string;
  isDecemberCutoffApplied: boolean;
  includesPreviousDec31: boolean;
}

function toUtcIsoDate(year: number, monthIndex0: number, day: number): string {
  const dt = new Date(Date.UTC(year, monthIndex0, day));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseUtcIsoDate(dateStr: string): Date | null {
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * Resolves the date window used for Lunch Bill calculations:
 * - December (`YYYY-12`): `YYYY-12-01` .. `YYYY-12-30` (excludes Dec 31 due to year-end closing).
 * - January (`YYYY-01`): `(YYYY-1)-12-31` .. `YYYY-01-31` (carries over previous Dec 31 into January).
 * - Months `02`..`11`: standard calendar month boundaries `01` .. last day of month.
 */
export function getLunchBillDateBounds(yearMonth: string): LunchBillDateBounds {
  const match = yearMonth.trim().match(/^(\d{4})-(\d{2})$/);
  if (!match) {
    throw new Error('Invalid month format. Expected YYYY-MM');
  }
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  if (month < 1 || month > 12) {
    throw new Error('Invalid month number. Expected 01-12');
  }

  if (month === 12) {
    return {
      monthStart: `${year}-12-01`,
      monthEnd: `${year}-12-30`,
      isDecemberCutoffApplied: true,
      includesPreviousDec31: false,
    };
  }

  if (month === 1) {
    return {
      monthStart: `${year - 1}-12-31`,
      monthEnd: `${year}-01-31`,
      isDecemberCutoffApplied: false,
      includesPreviousDec31: true,
    };
  }

  const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, '0');
  return {
    monthStart: `${year}-${mm}-01`,
    monthEnd: `${year}-${mm}-${String(totalDays).padStart(2, '0')}`,
    isDecemberCutoffApplied: false,
    includesPreviousDec31: false,
  };
}

/**
 * Timezone-safe non-working day check for Lunch Bill (Friday/Saturday weekends, special
 * working Saturdays `2026-05-23` / `2026-10-17`, default holidays, and DB overrides).
 */
export function isNonWorkingDateForLunchBill(
  dateStr: string,
  holidaysList: LunchBillHolidayLike[] = []
): boolean {
  const dateObj = parseUtcIsoDate(dateStr);
  if (!dateObj) return false;

  const dayOfWeek = dateObj.getUTCDay();
  let isWeekend = dayOfWeek === 5 || dayOfWeek === 6;

  if (dateStr === '2026-05-23' || dateStr === '2026-10-17') {
    isWeekend = false;
  }

  const dbHol = holidaysList.find((h) => h.date === dateStr);
  if (dbHol) {
    return !dbHol.isWorkingDay;
  }

  const isDefaultHoliday = ALL_DEFAULT_HOLIDAYS.some((h) => h.date === dateStr);
  return isWeekend || isDefaultHoliday;
}

function countWorkingDaysInRange(
  startStr: string,
  endStr: string,
  holidaysList: LunchBillHolidayLike[]
): number {
  const curr = parseUtcIsoDate(startStr);
  const end = parseUtcIsoDate(endStr);
  if (!curr || !end) return 0;

  let count = 0;
  while (curr <= end) {
    const dStr = toUtcIsoDate(curr.getUTCFullYear(), curr.getUTCMonth(), curr.getUTCDate());
    if (!isNonWorkingDateForLunchBill(dStr, holidaysList)) {
      count++;
    }
    curr.setUTCDate(curr.getUTCDate() + 1);
  }
  return count;
}

/**
 * Calculates Lunch Bill working days for `YYYY-MM`, applying the Dec 30 cutoff and
 * carrying Dec 31 over into the following January.
 */
export function calculateLunchBillWorkingDays(
  yearMonth: string,
  holidaysList: LunchBillHolidayLike[] = []
): number {
  const { monthStart, monthEnd } = getLunchBillDateBounds(yearMonth);
  return countWorkingDaysInRange(monthStart, monthEnd, holidaysList);
}

/**
 * Standard full-calendar working days for `YYYY-MM` (01..lastDay) used only to detect
 * legacy pre-cutoff saved drafts in December/January so they can be cleanly normalized.
 */
export function calculateCalendarMonthWorkingDays(
  yearMonth: string,
  holidaysList: LunchBillHolidayLike[] = []
): number {
  const match = yearMonth.trim().match(/^(\d{4})-(\d{2})$/);
  if (!match) return 0;
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, '0');
  return countWorkingDaysInRange(`${year}-${mm}-01`, `${year}-${mm}-${String(totalDays).padStart(2, '0')}`, holidaysList);
}
