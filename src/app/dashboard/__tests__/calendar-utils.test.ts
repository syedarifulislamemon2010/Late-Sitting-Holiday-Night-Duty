import { describe, it, expect } from 'vitest';
import {
  getMonthStartAndDays,
  mergeHolidaysWithDb,
  buildCalendarSlots,
  buildUpcomingHolidays,
  formatLocalDateIso,
  parseIsoDateLocal,
} from '../calendar-utils';

describe('dashboard calendar-utils', () => {
  it('computes accurate month length and weekday offset for 2026, 2027, and leap year 2028', () => {
    // 2026-01-01 is Thursday (4)
    expect(getMonthStartAndDays(2026, 0)).toEqual({ daysInMonth: 31, startDay: 4 });
    // 2027-01-01 is Friday (5)
    expect(getMonthStartAndDays(2027, 0)).toEqual({ daysInMonth: 31, startDay: 5 });
    // 2027-02 is 28 days, starts Monday (1)
    expect(getMonthStartAndDays(2027, 1)).toEqual({ daysInMonth: 28, startDay: 1 });
    // 2028 is a leap year: Feb has 29 days, starts Tuesday (2)
    expect(getMonthStartAndDays(2028, 1)).toEqual({ daysInMonth: 29, startDay: 2 });
  });

  it('merges 2027 default holidays and honors DB isWorkingDay overrides', () => {
    const holidays2027 = mergeHolidaysWithDb(
      [
        { date: '2027-03-05', name: 'Override Working Day', isWorkingDay: true },
        { date: '2027-12-31', name: 'Special Holiday', isWorkingDay: false },
      ],
      2027
    );

    expect(holidays2027.some(h => h.date === '2027-01-24' && h.name.includes('শবে বরাত'))).toBe(true);
    expect(holidays2027.some(h => h.date === '2027-03-05')).toBe(false);
    expect(holidays2027.some(h => h.date === '2027-12-31')).toBe(true);
    expect(holidays2027.every(h => h.date.startsWith('2027-'))).toBe(true);
  });

  it('builds 2027 calendar slots with correct weekend and public holiday indicators', () => {
    const holidays2027 = mergeHolidaysWithDb([], 2027);
    const febSlots = buildCalendarSlots(2027, 1, holidays2027, []);
    // Feb 1, 2027 is Monday -> 1 empty padding slot (Sunday)
    expect(febSlots[0].day).toBeNull();
    expect(febSlots[1].day).toBe(1);

    const feb21 = febSlots.find(s => s.dateStr === '2027-02-21');
    expect(feb21?.isHoliday).toBe(true);
    expect(feb21?.holidayName).toContain('শহীদ দিবস');
  });

  it('shows upcoming 2027 holidays seamlessly from late 2026 and shows full 2027 holidays when switched to 2027', () => {
    const fromDec2026 = buildUpcomingHolidays(2026, 2026, '2026-12-10', [], 12);
    expect(fromDec2026.some(h => h.date === '2026-12-16')).toBe(true);
    expect(fromDec2026.some(h => h.date === '2027-01-24')).toBe(true);

    const switchedTo2027 = buildUpcomingHolidays(2027, 2026, '2026-12-10', [], 12);
    expect(switchedTo2027.length).toBe(12);
    expect(switchedTo2027[0].date).toBe('2027-01-24');
  });

  it('formats and parses local ISO dates cleanly without timezone shifts', () => {
    const d = parseIsoDateLocal('2027-01-24');
    expect(formatLocalDateIso(d)).toBe('2027-01-24');
  });
});
