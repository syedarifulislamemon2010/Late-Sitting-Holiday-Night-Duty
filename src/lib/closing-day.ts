/**
 * Bank Closing Day Rules (Half-Yearly June 30 & Annual December 30):
 * - Anchor closing dates are June 30 (`-06-30`) and December 30 (`-12-30`).
 * - If the 30th falls on an office working day (Sun–Thu and not a holiday), THAT date is Closing Day.
 * - If the 30th falls on a weekend (Friday/Saturday) or public holiday, the nearest preceding
 *   office working day (e.g., Thursday the 28th or 29th) becomes Closing Day.
 * - Late Sitting (`LATE_SITTING`) is NOT permitted on Closing Day.
 */

function toIsoUtcDate(year: number, monthIndex0: number, day: number): string {
  const dt = new Date(Date.UTC(year, monthIndex0, day));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getClosingCandidateDatesWindow(dateStr: string): string[] {
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return [];
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  if (month !== 6 && month !== 12) return [];

  const dates: string[] = [];
  for (let d = 15; d <= 30; d++) {
    dates.push(toIsoUtcDate(year, month - 1, d));
  }
  return dates;
}

/**
 * Given a year and closing month (6 for June, 12 for December) and a non-working-day predicate,
 * returns the effective bank closing date (`YYYY-MM-DD`).
 */
export function getEffectiveClosingDate(
  year: number,
  month: 6 | 12,
  isNonWorkingDayFn: (dateStr: string) => boolean
): string {
  for (let day = 30; day >= 15; day--) {
    const candidate = toIsoUtcDate(year, month - 1, day);
    if (!isNonWorkingDayFn(candidate)) {
      return candidate;
    }
  }
  return toIsoUtcDate(year, month - 1, 30);
}

/**
 * Synchronous closing day checker.
 */
export function isBankClosingDay(
  dateStr: string,
  isNonWorkingDayFn: (candidateDate: string) => boolean
): boolean {
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  if ((month !== 6 && month !== 12) || day > 30 || day < 15) {
    return false;
  }

  const effectiveClosingDate = getEffectiveClosingDate(year, month as 6 | 12, isNonWorkingDayFn);
  return dateStr === effectiveClosingDate;
}

/**
 * Async closing day checker for server services that query DB holiday overrides.
 */
export async function isBankClosingDayAsync(
  dateStr: string,
  isNonWorkingDayAsyncFn: (candidateDate: string) => Promise<boolean>
): Promise<boolean> {
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  if ((month !== 6 && month !== 12) || day > 30 || day < 15) {
    return false;
  }

  for (let d = 30; d >= 15; d--) {
    const candidate = toIsoUtcDate(year, month - 1, d);
    const nonWorking = await isNonWorkingDayAsyncFn(candidate);
    if (!nonWorking) {
      return dateStr === candidate;
    }
  }

  return false;
}

/**
 * Clear, unambiguous Bengali message explaining why Late Sitting is blocked on Closing Day.
 * Distinguishes an actual working June 30 / Dec 30 from a date shifted earlier due to a holiday.
 */
export function getClosingDayLateSittingMessage(dateStr?: string): string {
  const isExact30 = typeof dateStr === 'string' && /^(\d{4})-(06|12)-30$/.test(dateStr.trim());
  if (isExact30) {
    return 'উক্ত তারিখটি ব্যাংক ক্লোজিং দিবস (৩০ জুন / ৩০ ডিসেম্বর অফিসিয়াল কর্মদিবস) হওয়ায় এই তারিখে লেট সিটিং ডিউটি এন্ট্রি করা যাবে না; তবে এর পূর্ববর্তী কর্মদিবসে লেট সিটিং দেওয়া যাবে।';
  }
  return '৩০ জুন / ৩০ ডিসেম্বর ছুটির দিন হওয়ায় এর ঠিক পূর্ববর্তী কর্মদিবসটি ব্যাংক ক্লোজিং দিবস হিসেবে নির্ধারিত হয়েছে — তাই এই তারিখে লেট সিটিং ডিউটি এন্ট্রি করা যাবে না।';
}
