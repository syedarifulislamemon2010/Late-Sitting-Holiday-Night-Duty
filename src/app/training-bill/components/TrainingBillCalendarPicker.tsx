'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { toBanglaDigits } from '@/lib/bengali-converter';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';

interface TrainingBillCalendarPickerProps {
  value: string;
  onChange: (date: string) => void;
  isNonWorkingDay: (dateStr: string) => boolean;
  blockHolidays?: boolean;
  placeholder?: string;
  disabled?: boolean;
  isEn?: boolean;
}

interface PopoverCoords {
  top: number;
  left: number;
  openUpwards: boolean;
}

export default function TrainingBillCalendarPicker({
  value,
  onChange,
  isNonWorkingDay,
  blockHolidays = false,
  placeholder,
  disabled = false,
  isEn = false,
}: TrainingBillCalendarPickerProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords>({ top: 0, left: 0, openUpwards: false });
  const [currentDate, setCurrentDate] = useState(() => {
    const val = value ? new Date(`${value}T00:00:00`) : new Date();
    return Number.isNaN(val.getTime()) ? new Date() : val;
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popoverWidth = 304;
    const popoverEstimatedHeight = 335;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpwards = spaceBelow < popoverEstimatedHeight && rect.top > popoverEstimatedHeight;

    let left = rect.left;
    if (left + popoverWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - popoverWidth - 12);
    }

    const top = openUpwards
      ? Math.max(12, rect.top - popoverEstimatedHeight - 6)
      : Math.min(window.innerHeight - popoverEstimatedHeight - 12, rect.bottom + 6);

    setCoords({ top, left, openUpwards });
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [isOpen, updatePosition]);

  const handleToggle = () => {
    if (disabled) return;
    if (!isOpen) {
      if (value) {
        const parsed = new Date(`${value}T00:00:00`);
        if (!Number.isNaN(parsed.getTime())) {
          setCurrentDate(parsed);
        }
      }
      updatePosition();
    }
    setIsOpen((prev) => !prev);
  };

  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  const monthNamesBN = [
    'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
  ];
  const monthNamesEN = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const getDisplayDate = () => {
    const resolvedPlaceholder = placeholder || (isEn ? 'Select Date' : 'তারিখ নির্বাচন করুন');
    if (!value) return resolvedPlaceholder;
    const parts = value.split('-');
    if (parts.length !== 3) return value;
    const [y, m, d] = parts;
    const monthIdx = parseInt(m, 10) - 1;
    if (isEn) {
      return `${parseInt(d, 10)} ${monthNamesEN[monthIdx] || m}, ${y}`;
    }
    return `${toBanglaDigits(d)}/${toBanglaDigits(m)}/${toBanglaDigits(y)} ইং`;
  };

  const yearOptions = Array.from({ length: 7 }, (_, i) => today.getFullYear() - 2 + i);

  const days = [];
  for (let i = 0; i < firstDayIndex; i++) {
    days.push(<div key={`empty-${i}`} className="w-9 h-8" />);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const isHolidayOrWeekend = isNonWorkingDay(dateStr);
    const isDisabledDay = blockHolidays && isHolidayOrWeekend;
    const isSelected = value === dateStr;
    const isToday = dateStr === todayIso;

    days.push(
      <button
        key={`day-${d}`}
        type="button"
        disabled={isDisabledDay}
        onClick={() => {
          onChange(dateStr);
          setIsOpen(false);
        }}
        className={`w-9 h-8 flex items-center justify-center text-xs rounded-xl transition-all relative ${
          isSelected
            ? 'bg-gradient-to-br from-indigo-600 to-blue-600 text-white font-extrabold shadow-sm shadow-indigo-500/30'
            : isDisabledDay
              ? 'text-rose-500/70 bg-rose-50/40 dark:bg-rose-950/20 cursor-not-allowed opacity-50 line-through font-medium'
              : isHolidayOrWeekend
                ? 'text-rose-600 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/20 hover:bg-rose-100 dark:hover:bg-rose-950/40 cursor-pointer font-semibold'
                : isToday
                  ? 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 ring-1.5 ring-indigo-500/60 hover:bg-indigo-100 cursor-pointer font-extrabold'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer font-semibold'
        }`}
        title={
          isDisabledDay
            ? isEn
              ? 'Holiday / Weekend (Disabled)'
              : 'ছুটির দিন নির্বাচন করা যাবে না'
            : isHolidayOrWeekend
              ? isEn
                ? 'Weekend / Public Holiday'
                : 'সাপ্তাহিক/সরকারি ছুটি'
              : undefined
        }
      >
        {isEn ? d : toBanglaDigits(d)}
      </button>
    );
  }

  const canSelectToday = !(blockHolidays && isNonWorkingDay(todayIso));

  const popoverContent = isOpen ? (
    <div
      ref={popoverRef}
      style={{ top: `${coords.top}px`, left: `${coords.left}px`, width: '304px' }}
      className="fixed bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-[9999] p-3.5 select-none animate-in fade-in duration-150 font-sans"
    >
      {/* Header Month/Year Controls */}
      <div className="flex items-center justify-between gap-1.5 mb-3 pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
        <button
          type="button"
          onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
          className="w-7 h-7 flex items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer transition-colors"
          aria-label="Previous month"
        >
          <ChevronLeft size={15} />
        </button>

        <div className="flex items-center gap-1.5">
          <select
            value={month}
            onChange={(e) => setCurrentDate(new Date(year, parseInt(e.target.value, 10), 1))}
            className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none cursor-pointer"
          >
            {(isEn ? monthNamesEN : monthNamesBN).map((label, idx) => (
              <option key={idx} value={idx}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setCurrentDate(new Date(parseInt(e.target.value, 10), month, 1))}
            className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none cursor-pointer"
          >
            {yearOptions.map((yOpt) => (
              <option key={yOpt} value={yOpt}>
                {isEn ? yOpt : toBanglaDigits(yOpt)}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
          className="w-7 h-7 flex items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer transition-colors"
          aria-label="Next month"
        >
          <ChevronRight size={15} />
        </button>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 text-center mb-1.5 text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
        <span>{isEn ? 'Sun' : 'রবি'}</span>
        <span>{isEn ? 'Mon' : 'সোম'}</span>
        <span>{isEn ? 'Tue' : 'মঙ্গল'}</span>
        <span>{isEn ? 'Wed' : 'বুধ'}</span>
        <span>{isEn ? 'Thu' : 'বৃহ'}</span>
        <span className="text-rose-500">{isEn ? 'Fri' : 'শুক্র'}</span>
        <span className="text-rose-500">{isEn ? 'Sat' : 'শনি'}</span>
      </div>

      {/* Calendar Days Grid */}
      <div className="grid grid-cols-7 gap-1 text-center">{days}</div>

      {/* Footer Quick Jump & Legend */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 font-medium">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            {isEn ? 'Holiday' : 'ছুটির দিন'}
          </span>
        </div>
        <button
          type="button"
          disabled={!canSelectToday}
          onClick={() => {
            onChange(todayIso);
            setIsOpen(false);
          }}
          className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {isEn ? 'Today' : 'আজকের তারিখ'}
        </button>
      </div>
    </div>
  ) : null;

  return (
    <div className="relative font-sans w-full">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 text-slate-800 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-500 font-semibold text-xs text-left cursor-pointer transition-all disabled:bg-slate-100 disabled:dark:bg-slate-950 disabled:cursor-not-allowed flex items-center justify-between shadow-xs"
      >
        <span>{getDisplayDate()}</span>
        <CalendarIcon size={15} className="text-indigo-500 shrink-0" />
      </button>

      {typeof document !== 'undefined' && popoverContent ? createPortal(popoverContent, document.body) : null}
    </div>
  );
}
