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

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBnDigitsLocal(val: string | number): string {
  return String(val).replace(/[0-9]/g, (d) => BN_DIGITS[parseInt(d, 10)] ?? d);
}

function fromBnDigitsLocal(val: string): string {
  return val.replace(/[০-৯]/g, (ch) => {
    const idx = BN_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

/**
 * Official Bengali note printed on December and January Lunch Bills explaining the
 * Dec 31 exclusion from December and carryover adjustment into January.
 */
export function getLunchBillPrintNote(month?: string, monthName?: string): string | null {
  let yearNum: number | null = null;
  let monthNum: number | null = null;

  if (month && /^\d{4}-\d{2}$/.test(month.trim())) {
    const [y, m] = month.trim().split('-').map(Number);
    yearNum = y;
    monthNum = m;
  } else if (monthName) {
    const normalized = fromBnDigitsLocal(monthName);
    const yearMatch = normalized.match(/(20\d{2})/);
    if (yearMatch) {
      yearNum = parseInt(yearMatch[1], 10);
    }
    if (monthName.includes('ডিসেম্বর') || /december/i.test(monthName)) {
      monthNum = 12;
    } else if (
      monthName.includes('জানুয়ারি') ||
      monthName.includes('জানুয়ারী') ||
      monthName.includes('জানুয়ারী') ||
      /january/i.test(monthName)
    ) {
      monthNum = 1;
    }
  }

  if (monthNum === 12) {
    const curYearBn = yearNum ? toBnDigitsLocal(yearNum) : '';
    const nextYearBn = yearNum ? toBnDigitsLocal(yearNum + 1) : '';
    const dec31 = curYearBn ? `৩১ ডিসেম্বর, ${curYearBn}` : '৩১ ডিসেম্বর';
    const janNext = nextYearBn ? `জানুয়ারি ${nextYearBn}` : 'জানুয়ারি';
    const decRange = curYearBn ? `১–৩০ ডিসেম্বর, ${curYearBn}` : '১–৩০ ডিসেম্বর';
    return `বিঃদ্রঃ: বছর সমাপনী হিসাবের কারণে ${dec31} তারিখ ডিসেম্বরের লাঞ্চ বিলে অন্তর্ভুক্ত করা হয়নি (${decRange} পর্যন্ত হিসাবকৃত)। ${dec31} তারিখের লাঞ্চ বিল পরবর্তী ${janNext} মাসের লাঞ্চ বিলের সাথে সমন্বয় (Adjust) করে প্রদান করা হবে।`;
  }

  if (monthNum === 1) {
    const curYearBn = yearNum ? toBnDigitsLocal(yearNum) : '';
    const prevYearBn = yearNum ? toBnDigitsLocal(yearNum - 1) : '';
    const dec31Prev = prevYearBn ? `৩১ ডিসেম্বর, ${prevYearBn}` : 'পূর্ববর্তী ৩১ ডিসেম্বর';
    const janCur = curYearBn ? `জানুয়ারি ${curYearBn}` : 'জানুয়ারি';
    const rangeEnd = curYearBn ? `৩১ জানুয়ারি, ${curYearBn}` : '৩১ জানুয়ারি';
    return `বিঃদ্রঃ: বছর সমাপনী কারণে পূর্ববর্তী ডিসেম্বরে বাদ থাকা ${dec31Prev} তারিখের লাঞ্চ বিল ${janCur} মাসের এই বিলের সাথে সমন্বয়পূর্বক অন্তর্ভুক্ত করা হয়েছে (${dec31Prev} হতে ${rangeEnd} পর্যন্ত হিসাবকৃত)।`;
  }

  return null;
}
