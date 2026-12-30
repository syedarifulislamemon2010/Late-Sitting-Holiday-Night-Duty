'use client';

import { useState, useEffect, useRef } from 'react';
import { toBanglaDigits } from '@/lib/bengali-converter';

interface TrainingBillCalendarPickerProps {
  value: string;
  onChange: (date: string) => void;
  isNonWorkingDay: (dateStr: string) => boolean;
  blockHolidays?: boolean;
  placeholder?: string;
  disabled?: boolean;
  isEn?: boolean;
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
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(() => {
    const val = value ? new Date(`${value}T00:00:00`) : new Date();
    return Number.isNaN(val.getTime()) ? new Date() : val;
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (disabled) return;
    if (!isOpen && value) {
      const parsed = new Date(`${value}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        setCurrentDate(parsed);
      }
    }
    setIsOpen((prev) => !prev);
  };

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

  const days = [];
  for (let i = 0; i < firstDayIndex; i++) {
    days.push(<div key={`empty-${i}`} className="w-8 h-8" />);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const isHolidayOrWeekend = isNonWorkingDay(dateStr);
    const isDisabledDay = blockHolidays && isHolidayOrWeekend;
    const isSelected = value === dateStr;

    days.push(
      <button
        key={`day-${d}`}
        type="button"
        disabled={isDisabledDay}
        onClick={() => {
          onChange(dateStr);
          setIsOpen(false);
        }}
        className={`w-8 h-8 flex items-center justify-center text-xs rounded-xl transition-all ${
          isSelected
            ? 'bg-indigo-600 text-white font-bold shadow-sm shadow-indigo-500/30'
            : isDisabledDay
              ? 'text-rose-500 bg-rose-50/10 dark:bg-rose-950/10 cursor-not-allowed opacity-40 font-medium'
              : isHolidayOrWeekend
                ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer font-semibold'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer font-semibold'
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

  return (
    <div ref={containerRef} className="relative font-sans w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-500 font-semibold text-xs text-left cursor-pointer transition-all disabled:bg-slate-100 disabled:dark:bg-slate-950 disabled:cursor-not-allowed flex items-center justify-between shadow-sm"
      >
        <span>{getDisplayDate()}</span>
        <span className="text-xs text-slate-400">📅</span>
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-72 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-40 p-3 animate-in fade-in slide-in-from-top-1 duration-150 select-none">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-900 pb-2">
            <button
              type="button"
              onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
              className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-pointer text-xs font-extrabold"
            >
              ◀
            </button>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {isEn ? `${monthNamesEN[month]} ${year}` : `${monthNamesBN[month]} ${toBanglaDigits(year)}`}
            </span>
            <button
              type="button"
              onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
              className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-pointer text-xs font-extrabold"
            >
              ▶
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center mb-1 text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>{isEn ? 'Sun' : 'রবি'}</span>
            <span>{isEn ? 'Mon' : 'সোম'}</span>
            <span>{isEn ? 'Tue' : 'মঙ্গল'}</span>
            <span>{isEn ? 'Wed' : 'বুধ'}</span>
            <span>{isEn ? 'Thu' : 'বৃহ'}</span>
            <span className="text-rose-500 font-bold">{isEn ? 'Fri' : 'শুক্র'}</span>
            <span className="text-rose-500 font-bold">{isEn ? 'Sat' : 'শনি'}</span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">{days}</div>
        </div>
      )}
    </div>
  );
}
