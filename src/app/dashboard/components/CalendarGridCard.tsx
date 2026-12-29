import { Calendar, ChevronLeft, ChevronRight, Upload } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { toBanglaDigits } from '@/lib/bengali-converter';
import { Holiday, MONTH_NAMES, CalendarSlot, DashboardDuty } from '../types';
import { parseIsoDateLocal } from '../calendar-utils';

interface CalendarGridCardProps {
  selectedYear: number;
  setSelectedYear: (year: number) => void;
  availableYears: number[];
  selectedMonth: number;
  setSelectedMonth: (month: number) => void;
  formatMonthYear: (month: number, year: number) => string;
  formatNumber: (n: number) => string;
  getWeekdays: () => string[];
  isEn: boolean;
  slots: CalendarSlot[];
  selectedMonthHolidays: Holiday[];
  todayStr: string;
  myDuties: DashboardDuty[];
  selectedDates: string[];
  handleDateClick: (dateStr: string) => void;
  isAdmin?: boolean;
  onOpenHolidayModal?: () => void;
}

export function CalendarGridCard({
  selectedYear,
  setSelectedYear,
  availableYears,
  selectedMonth,
  setSelectedMonth,
  formatMonthYear,
  formatNumber,
  getWeekdays,
  isEn,
  slots,
  selectedMonthHolidays,
  todayStr,
  myDuties,
  selectedDates,
  handleDateClick,
  isAdmin,
  onOpenHolidayModal
}: CalendarGridCardProps) {
  const showCustomActiveYear = !availableYears.includes(selectedYear);

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <Calendar className="text-primary-600" size={18} />
          {isEn
            ? `${selectedYear} Government Holiday Calendar`
            : `${toBanglaDigits(selectedYear)} সালের সরকারি ছুটির ক্যালেন্ডার`}
        </span>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2 font-sans">
          {isAdmin && onOpenHolidayModal && (
            <button
              type="button"
              onClick={onOpenHolidayModal}
              aria-label={isEn ? 'Upload or manage holidays' : 'ছুটির তালিকা আপলোড বা ব্যবস্থাপনা'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-colors cursor-pointer border border-primary/20"
            >
              <Upload size={13} />
              <span>{isEn ? 'Manage Holidays' : 'ছুটি আপলোড'}</span>
            </button>
          )}
          <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
          <button
            type="button"
            onClick={() => setSelectedYear(Math.max(2020, selectedYear - 1))}
            aria-label={isEn ? 'Previous Year' : 'পূর্ববর্তী সাল'}
            title={isEn ? 'Previous Year' : 'পূর্ববর্তী সাল'}
            className="p-1 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <ChevronLeft size={13} />
          </button>

          {availableYears.map((yr) => {
            const isActive = yr === selectedYear;
            return (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                aria-pressed={isActive}
                className={`px-2 py-0.5 text-xs font-bold rounded-lg transition-all cursor-pointer tabular-nums ${
                  isActive
                    ? 'bg-primary-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                }`}
              >
                {isEn ? yr : toBanglaDigits(yr)}
              </button>
            );
          })}

          {showCustomActiveYear && (
            <span className="px-2 py-0.5 text-xs font-bold rounded-lg bg-primary-600 text-white shadow-xs tabular-nums">
              {isEn ? selectedYear : toBanglaDigits(selectedYear)}
            </span>
          )}

          <button
            type="button"
            onClick={() => setSelectedYear(Math.min(2050, selectedYear + 1))}
            aria-label={isEn ? 'Next Year' : 'পরবর্তী সাল'}
            title={isEn ? 'Next Year' : 'পরবর্তী সাল'}
            className="p-1 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <ChevronRight size={13} />
          </button>
        </div>
        </div>
      }
      className="flex-1 flex flex-col justify-between"
    >
      {/* Month Selection Buttons */}
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 w-full mb-4">
        {MONTH_NAMES.map((name, idx) => (
          <Button
            key={name}
            onClick={() => setSelectedMonth(idx)}
            variant={selectedMonth === idx ? 'primary' : 'secondary'}
            size="sm"
            className="flex-1 min-w-0 text-center px-1 py-1.5 text-xs font-bold"
          >
            {name}
          </Button>
        ))}
      </div>

      {/* Interactive Grid Calendar */}
      <div className="border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md shadow-sm w-full">
        {/* Month Name and Summary Header */}
        <div className="text-center pb-4">
          <h4 className="text-lg sm:text-xl font-extrabold text-slate-850 dark:text-slate-100 tracking-tight">
            {formatMonthYear(selectedMonth, selectedYear)}
          </h4>
          <p className="font-sans mt-2 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-4 text-xs sm:text-sm">
            <span className="text-rose-600 dark:text-rose-400 font-extrabold">
              {isEn ? 'Total Public Holidays:' : 'মোট সরকারি ছুটি:'} {formatNumber(selectedMonthHolidays.length)} {isEn ? 'days' : 'টি'}
            </span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">
              {isEn ? 'Total Working Days:' : 'মোট কার্যদিবস:'} {formatNumber(slots.filter(s => s.day !== null && !s.isWeekend && !s.isHoliday).length)} {isEn ? 'days' : 'দিন'}
            </span>
          </p>
        </div>

        {/* Day-of-week Headers */}
        <div className="grid grid-cols-7 gap-2 text-center font-extrabold text-xs uppercase tracking-wider text-slate-400 pb-3 border-b border-slate-100 dark:border-slate-800/60">
          {getWeekdays().map((w, index) => (
            <div key={w} className={index === 5 || index === 6 ? 'text-rose-500 font-black' : ''}>
              {w}
            </div>
          ))}
        </div>

        {/* Calendar Slots */}
        <div className="grid grid-cols-7 gap-2 mt-3">
          {slots.map((slot, idx) => {
            if (slot.day === null) {
              return <div key={`empty-${idx}`} className="aspect-square" />;
            }

            const isToday = slot.dateStr === todayStr;
            const dayDuties = slot.dateStr ? myDuties.filter(d => d.date === slot.dateStr) : [];
            const existingDuty = dayDuties[0];
            const isSelected = slot.dateStr ? selectedDates.includes(slot.dateStr) : false;

            let cellClass = 'bg-white dark:bg-slate-900/80 text-slate-800 dark:text-slate-100 border border-slate-200/90 dark:border-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:shadow-none hover:bg-slate-50/90 dark:hover:bg-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-md hover:scale-105 hover:z-20 cursor-pointer relative transition-all duration-150 ease-premium';

            if (existingDuty) {
              if (existingDuty.type === 'LATE_SITTING') {
                cellClass = 'bg-amber-500/20 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 font-extrabold border border-amber-300 dark:border-amber-700/60 shadow-xs hover:shadow-md hover:scale-105 hover:z-20 transition-all duration-150 ease-premium cursor-pointer relative';
              } else if (existingDuty.type === 'HOLIDAY') {
                cellClass = 'bg-rose-500/20 dark:bg-rose-950/40 text-rose-900 dark:text-rose-300 font-extrabold border border-rose-300 dark:border-rose-700/60 shadow-xs hover:shadow-md hover:scale-105 hover:z-20 transition-all duration-150 ease-premium cursor-pointer relative';
              } else if (existingDuty.type === 'NIGHT_SHIFT') {
                cellClass = 'bg-purple-500/20 dark:bg-purple-950/40 text-purple-900 dark:text-purple-300 font-extrabold border border-purple-300 dark:border-purple-700/60 shadow-xs hover:shadow-md hover:scale-105 hover:z-20 transition-all duration-150 ease-premium cursor-pointer relative';
              }
            } else if (slot.isHoliday) {
              /* WCAG AA Contrast Pass: #DC2626/rose-700 against #FFFFFF yields 5.4:1 to 6.29:1 contrast ratio */
              cellClass = 'bg-gradient-to-br from-red-600 to-rose-700 dark:from-rose-600 dark:to-red-700 text-white font-black shadow-md scale-[1.02] border border-red-500/80 dark:border-rose-500/60 hover:scale-105 hover:z-20 shadow-red-500/25 cursor-pointer relative group transition-all duration-150 ease-premium';
            } else if (slot.isWeekend) {
              /* WCAG AA Contrast Pass: rose-700 (#be123c) on rose-50 (#fff1f2) yields 5.92:1 contrast ratio */
              cellClass = 'bg-rose-50/85 dark:bg-rose-950/25 text-rose-700 dark:text-rose-400 font-bold border border-rose-200 dark:border-rose-900/40 shadow-[0_1px_3px_rgba(244,63,94,0.06)] cursor-pointer hover:bg-rose-100/80 hover:shadow-md hover:scale-105 hover:z-20 transition-all duration-150 ease-premium';
            }

            if (isToday) {
              cellClass += ' ring-2 ring-indigo-600 dark:ring-indigo-400 ring-offset-2 dark:ring-offset-slate-900 bg-indigo-50/50 dark:bg-indigo-950/45 text-indigo-950 dark:text-indigo-200 shadow-sm font-black';
            }

            if (isSelected) {
              cellClass += ' ring-3 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900 scale-105 z-10 border-indigo-600 bg-indigo-100/70 dark:bg-indigo-900/60 shadow-md font-black';
            }

            return (
              <div
                key={`day-${slot.day}`}
                onClick={() => slot.dateStr && handleDateClick(slot.dateStr)}
                title={slot.holidayName || (slot.isWeekend ? (isEn ? 'Weekly Holiday' : 'সাপ্তাহিক ছুটি') : '')}
                className={`aspect-square rounded-xl text-xs flex flex-col items-center justify-center transition-all relative ${cellClass}`}
              >
                <span className="font-sans font-bold text-sm">
                  {slot.day}
                </span>
                {dayDuties.length > 0 && (
                  <span className="text-xs font-bold mt-0.5 px-1 py-0.2 rounded bg-white/60 dark:bg-slate-950/40 truncate max-w-full">
                    {dayDuties
                      .map((d) =>
                        d.type === 'LATE_SITTING'
                          ? (isEn ? 'Late' : 'লেট')
                          : d.type === 'HOLIDAY'
                          ? (isEn ? 'Hol.' : 'হলিডে')
                          : (isEn ? 'Night' : 'নাইট')
                      )
                      .join('+')}
                  </span>
                )}
                {isToday && !existingDuty && (
                  <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-indigo-650 dark:bg-indigo-400" />
                )}
                {slot.isHoliday && !existingDuty && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-white/80 animate-pulse" />
                )}

                {/* Hover Tooltip for Holidays */}
                {slot.isHoliday && slot.holidayName && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-36 hidden group-hover:block bg-slate-900 text-white text-xs leading-relaxed p-2 rounded-lg text-center z-10 shadow-lg font-sans font-bold">
                    {slot.holidayName}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* List of Holidays for Selected Month */}
      {selectedMonthHolidays.length > 0 ? (
        <div className="pt-2 space-y-2">
          <p className="text-xs font-bold text-slate-500">{isEn ? 'Holiday Details:' : 'ছুটির বিবরণীসমূহ:'}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {selectedMonthHolidays.map(h => (
              <div key={h.date} className="flex items-center gap-2 p-2 bg-rose-50/30 dark:bg-rose-955/5 border border-rose-100/30 dark:border-rose-950/10 rounded-xl">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isEn ? `${parseIsoDateLocal(h.date).getDate()}: ${h.name}` : `${toBanglaDigits(parseIsoDateLocal(h.date).getDate())} তারিখ: ${h.name}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-400 italic pt-2">{isEn ? 'No public holidays this month.' : 'এই মাসে সাধারণ সরকারি কোনো ছুটি নেই।'}</p>
      )}
    </Card>
  );
}
