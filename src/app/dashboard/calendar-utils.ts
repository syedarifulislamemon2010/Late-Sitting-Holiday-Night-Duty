import { ALL_DEFAULT_HOLIDAYS } from '@/constants/holidays';
import { CalendarSlot, Holiday } from './types';

export function formatLocalDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDateLocal(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getMonthStartAndDays(year: number, monthIndex: number): {
  daysInMonth: number;
  startDay: number;
} {
  return {
    daysInMonth: new Date(year, monthIndex + 1, 0).getDate(),
    startDay: new Date(year, monthIndex, 1).getDay(),
  };
}

/**
 * Merges default annual holidays with database holiday overrides across all years,
 * or filtered to a specific year when provided.
 */
export function mergeHolidaysWithDb(dbHolidays: Holiday[], year?: number): { date: string; name: string }[] {
  const yearPrefix = year !== undefined ? `${year}-` : null;
  let merged: { date: string; name: string }[] = ALL_DEFAULT_HOLIDAYS
    .filter(h => !yearPrefix || h.date.startsWith(yearPrefix))
    .map(h => ({ date: h.date, name: h.name }));

  dbHolidays.forEach((h: Holiday) => {
    if (yearPrefix && !h.date.startsWith(yearPrefix)) return;
    if (h.isWorkingDay) {
      merged = merged.filter(dh => dh.date !== h.date);
    } else if (!merged.some(dh => dh.date === h.date)) {
      merged.push({ date: h.date, name: h.name });
    }
  });

  merged.sort((a, b) => a.date.localeCompare(b.date));
  return merged;
}

export function isWorkingDayOverride(dateStr: string, dbHolidays: Holiday[]): boolean {
  if (dateStr === '2026-05-23' || dateStr === '2026-10-17') {
    return true;
  }
  const dbHol = dbHolidays.find(h => h.date === dateStr);
  return !!(dbHol && dbHol.isWorkingDay);
}

export function buildCalendarSlots(
  year: number,
  monthIndex: number,
  yearHolidays: { date: string; name: string }[],
  dbHolidays: Holiday[]
): CalendarSlot[] {
  const { daysInMonth, startDay } = getMonthStartAndDays(year, monthIndex);
  const slots: CalendarSlot[] = [];

  for (let i = 0; i < startDay; i++) {
    slots.push({ day: null, dateStr: null, isHoliday: false, holidayName: null, isWeekend: false });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${(monthIndex + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    const d = new Date(year, monthIndex, day);
    const dayOfWeek = d.getDay();

    let isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
    if (isWorkingDayOverride(dateStr, dbHolidays)) {
      isWeekend = false;
    }

    const hol = yearHolidays.find(h => h.date === dateStr);
    slots.push({
      day,
      dateStr,
      isHoliday: !!hol,
      holidayName: hol ? hol.name : null,
      isWeekend,
    });
  }

  return slots;
}

export function buildUpcomingHolidays(
  selectedYear: number,
  currentYear: number,
  todayStr: string,
  dbHolidays: Holiday[],
  limit = 12
): { date: string; name: string }[] {
  if (selectedYear !== currentYear) {
    return mergeHolidaysWithDb(dbHolidays, selectedYear).slice(0, limit);
  }

  const allMerged = mergeHolidaysWithDb(dbHolidays);
  const upcoming = allMerged.filter(h => h.date >= todayStr).slice(0, limit);
  if (upcoming.length > 0) {
    return upcoming;
  }
  return mergeHolidaysWithDb(dbHolidays, selectedYear).slice(0, limit);
}
