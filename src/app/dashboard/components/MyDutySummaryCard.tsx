'use client';
import logger from '@/lib/logger';

import { useState, useEffect } from 'react';
import { toBanglaDigits } from '@/lib/bengali-converter';
import Link from 'next/link';
import { 
  Calendar, 
  Clock, 
  Banknote, 
  CalendarCheck,
  Sparkles,
  ChevronRight,
  Award,
  ShieldCheck
} from 'lucide-react';

import { useLanguage } from '@/context/LanguageContext';

interface Duty {
  id: number;
  type: string;
  date: string;
  totalBill: number;
  orderRef?: string | null;
  orderDate?: string | null;
}

interface LeaveBalance {
  total: number;
  used: number;
  remaining: number;
}

interface Employee {
  id: number;
  name: string;
  designation: string;
  bankId: string;
  cellName: string;
  fileNo?: string | null;
  mobile?: string | null;
}

export default function MyDutySummaryCard() {
  const { lang, formatNumber, formatMonthYear } = useLanguage();
  const isEn = lang === 'en';

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [duties, setDuties] = useState<Duty[]>([]);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEmployee, setIsEmployee] = useState(false);

  const [filterType, setFilterType] = useState<'all' | 'month' | 'latest_bill'>('all');
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    async function loadSummaryData() {
      try {
        const res = await fetch('/api/my-portal', { cache: 'no-store' });
        if (!res.ok) {
          setIsEmployee(false);
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (data.employee) {
          const emp = data.employee;
          setEmployee(emp);
          
          const rawDuties = data.duties || [];
          const bills = data.bills || [];
          
          const mergedDuties: Duty[] = [];

          // Helper to parse DD-MM-YYYY to YYYY-MM-DD
          const parseBanglaDateToEnglishStr = (dStr: string) => {
            const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
            const engDigits = dStr.trim().replace(/[০-৯]/g, (w) => String(banglaDigits.indexOf(w)));
            const parts = engDigits.split('-');
            if (parts.length === 3) {
              return `${parts[2]}-${parts[1]}-${parts[0]}`; // YYYY-MM-DD
            }
            return '';
          };

          // 1. Extract duties from bills
          (bills as Array<{ category?: string; orderRef?: string; orderDate?: string; dutiesJson?: string }>).forEach((bill) => {
            try {
              const ds = JSON.parse(bill.dutiesJson || '[]');
              const myEntry = (ds as Array<{ employeeId: string | number; datesFormatted?: string }>).find((d) => 
                String(d.employeeId) === String(emp.bankId) || 
                String(d.employeeId) === String(emp.id)
              );
              if (myEntry) {
                const type = bill.category === 'BILL_LATE_SITTING'
                  ? 'LATE_SITTING'
                  : bill.category === 'BILL_HOLIDAY'
                  ? 'HOLIDAY'
                  : bill.category === 'BILL_NIGHT_SHIFT'
                  ? 'NIGHT_SHIFT'
                  : 'LATE_SITTING';
                
                const dailyRate = type === 'LATE_SITTING' ? 300 : type === 'HOLIDAY' ? 500 : 1000;
                const datesStr = myEntry.datesFormatted || '';
                const dates = datesStr.split(',').map((s: string) => s.trim()).filter(Boolean);
                
                dates.forEach((dStr: string) => {
                  const formattedDate = parseBanglaDateToEnglishStr(dStr);
                  if (formattedDate) {
                    mergedDuties.push({
                      id: Math.random(),
                      type,
                      date: formattedDate,
                      totalBill: dailyRate,
                      orderRef: bill.orderRef,
                      orderDate: bill.orderDate
                    });
                  }
                });
              }
            } catch (e) {
              logger.error('Error parsing bill dutiesJson:', e);
            }
          });

          // 2. Add unbilled duties from rawDuties (avoiding duplicates by date and type)
          (rawDuties as Array<{ id: number; type: string; date: string; totalBill: number; orderRef?: string | null }>).forEach((d) => {
            const isAlreadyBilled = mergedDuties.some(bd => bd.date === d.date && bd.type === d.type);
            if (!isAlreadyBilled) {
              mergedDuties.push({
                id: d.id,
                type: d.type,
                date: d.date,
                totalBill: d.totalBill,
                orderRef: d.orderRef || null,
                orderDate: null
              });
            }
          });

          // Sort descending by date
          mergedDuties.sort((a, b) => b.date.localeCompare(a.date));

          setDuties(mergedDuties);
          setLeaveBalance(data.leaveBalance || null);
          setIsEmployee(true);

          // Default selectedMonths to the most recent month in the merged duties list
          const months = Array.from(
            new Set(mergedDuties.map(d => d.date ? d.date.substring(0, 7) : null).filter(Boolean))
          ).sort().reverse() as string[];
          if (months.length > 0) {
            setSelectedMonths([months[0]]);
          }
        }
      } catch (err) {
        logger.error('Error fetching personal summary:', err);
        setIsEmployee(false);
      } finally {
        setLoading(false);
      }
    }
    loadSummaryData();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
        <div className="h-32 bg-slate-100 dark:bg-slate-800 rounded-2xl" />
        <div className="h-32 bg-slate-105 dark:bg-slate-800 rounded-2xl" />
        <div className="h-32 bg-slate-105 dark:bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  if (!isEmployee || !employee) {
    return null;
  }

  // Calculations for static top summaries (Current Month)
  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`; // e.g. "2026-06"
  
  const currentMonthDuties = duties.filter(d => d.date && d.date.startsWith(currentMonthStr));
  const currentMonthCount = currentMonthDuties.length;
  
  const staticLateSittingCount = currentMonthDuties.filter(d => d.type === 'LATE_SITTING').length;
  const staticHolidayCount = currentMonthDuties.filter(d => d.type === 'HOLIDAY').length;
  const staticNightShiftCount = currentMonthDuties.filter(d => d.type === 'NIGHT_SHIFT').length;

  const pendingDuties = duties.filter(d => !d.orderRef);
  const pendingCount = pendingDuties.length;
  const pendingTotalAmount = pendingDuties.reduce((sum, d) => sum + (d.totalBill || 0), 0);

  const remainingLeave = leaveBalance?.remaining ?? 0;

  // Available unique months
  const availableMonths = Array.from(
    new Set(duties.map(d => d.date ? d.date.substring(0, 7) : null).filter(Boolean))
  ).sort().reverse() as string[];

  // Find the latest bill release date
  const billedDuties = duties.filter(d => d.orderDate);
  const latestBillDate = billedDuties.length > 0 
    ? billedDuties.map(d => d.orderDate as string).sort().reverse()[0] 
    : '';

  // Get all unique order references for the latest bill date
  const latestBillRefs = Array.from(new Set(
    duties.filter(d => d.orderDate === latestBillDate).map(d => d.orderRef).filter(Boolean)
  )) as string[];

  // Dynamic filter query resolution
  const filteredDuties = (() => {
    if (filterType === 'all') {
      return duties;
    }
    if (filterType === 'month') {
      if (selectedMonths.length === 0) return [];
      return duties.filter(d => d.date && selectedMonths.some(m => d.date.startsWith(m)));
    }
    if (filterType === 'latest_bill') {
      if (!latestBillDate) return [];
      return duties.filter(d => d.orderDate === latestBillDate);
    }
    return duties;
  })();

  const filteredCount = filteredDuties.length;
  const lateSittingMonthDuties = filteredDuties.filter(d => d.type === 'LATE_SITTING');
  const lateSittingCount = lateSittingMonthDuties.length;
  const lateSittingAmount = lateSittingMonthDuties.reduce((sum, d) => sum + (d.totalBill || 0), 0);

  const holidayMonthDuties = filteredDuties.filter(d => d.type === 'HOLIDAY');
  const holidayCount = holidayMonthDuties.length;
  const holidayAmount = holidayMonthDuties.reduce((sum, d) => sum + (d.totalBill || 0), 0);

  const nightShiftMonthDuties = filteredDuties.filter(d => d.type === 'NIGHT_SHIFT');
  const nightShiftCount = nightShiftMonthDuties.length;
  const nightShiftAmount = nightShiftMonthDuties.reduce((sum, d) => sum + (d.totalBill || 0), 0);

  const totalAmountSum = lateSittingAmount + holidayAmount + nightShiftAmount;

  return (
    <div className="w-full flex flex-col gap-6 font-sans">
      
      {/* Top Row: Quick Summaries (Current Month stats) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Current Month Duties */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 border-t-3 border-t-indigo-500 rounded-2xl flex flex-col justify-between space-y-3 shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-normal ease-premium">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Current Month Duties' : 'চলতি মাসের ডিউটি'}</p>
              <p className="app-metric-hero text-indigo-600 dark:text-indigo-400 mt-1">
                {formatNumber(currentMonthCount)} {isEn ? 'duties' : 'টি'}
              </p>
            </div>
            <span className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 shrink-0">
              <Calendar size={18} />
            </span>
          </div>
          
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/60 text-xs font-semibold">
            <span className="px-2 py-0.5 bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-400 rounded-md border border-indigo-100/40 dark:border-indigo-900/30">
              {isEn ? 'Late Sitting:' : 'লেট সিটিং:'} {formatNumber(staticLateSittingCount)}
            </span>
            <span className="px-2 py-0.5 bg-sky-50/50 dark:bg-sky-950/20 text-sky-700 dark:text-sky-400 rounded-md border border-sky-100/40 dark:border-sky-900/30">
              {isEn ? 'Holiday:' : 'ছুটি:'} {formatNumber(staticHolidayCount)}
            </span>
            <span className="px-2 py-0.5 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 rounded-md border border-emerald-100/40 dark:border-indigo-900/30">
              {isEn ? 'Night:' : 'নাইট:'} {formatNumber(staticNightShiftCount)}
            </span>
          </div>
        </div>

        {/* Card 2: Pending/Unbilled Bill */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 border-t-3 border-t-amber-500 rounded-2xl flex flex-col justify-between space-y-3 shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-normal ease-premium">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Pending (Unbilled) Duties' : 'অমীমাংসিত (অ-বিল্ড) ডিউটি'}</p>
              <p className="app-metric-hero text-amber-600 dark:text-amber-400 mt-1">
                {formatNumber(pendingCount)} {isEn ? 'duties' : 'টি'}
              </p>
            </div>
            <span className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 shrink-0">
              <Clock size={18} />
            </span>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <Banknote size={13} className="text-emerald-500" />
              <span>{isEn ? 'Estimated Allowance:' : 'প্রাক্কলিত ভাতা:'}</span>
            </span>
            <span className="app-amount-text text-slate-800 dark:text-slate-200">
              ৳{formatNumber(pendingTotalAmount.toLocaleString(isEn ? 'en-US' : 'bn-BD'))}
            </span>
          </div>
        </div>

        {/* Card 3: Remaining Casual Leave */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 border-t-3 border-t-rose-500 rounded-2xl flex flex-col justify-between space-y-3 shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-normal ease-premium">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Remaining Casual Leave' : 'অবশিষ্ট নৈমিত্তিক ছুটি'}</p>
              <p className="app-metric-hero text-rose-600 dark:text-rose-455 mt-1">
                {formatNumber(remainingLeave)} {isEn ? 'days' : 'দিন'}
              </p>
            </div>
            <span className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-455 shrink-0">
              <CalendarCheck size={18} />
            </span>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 text-xs text-slate-400 dark:text-slate-400 font-semibold leading-normal">
            {isEn ? '* Station leave & post-facto applications are included in this balance.' : '* স্টেশন ত্যাগ ও ঘটনোত্তর আবেদন এই ছুটির হিসাবের অন্তর্ভুক্ত।'}
          </div>
        </div>
      </div>

      {/* Main Row: Personal Allowance Statement Sheet */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-6 shadow-xs flex flex-col gap-4">
        
        {/* Header containing Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/60 pb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="text-indigo-650 dark:text-indigo-400 shrink-0 animate-pulse" size={18} />
            <h3 className="app-card-heading text-slate-850 dark:text-slate-150">
              {isEn ? `Personal Duty & Allowance Statement (${employee.name})` : `ব্যক্তিগত ডিউটি ও ভাতার বিবরণী (${employee.name})`}
            </h3>
          </div>

          {/* Dynamic Segmented Filter Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/50 dark:border-slate-700/50 text-xs font-bold font-sans">
              <button
                type="button"
                onClick={() => setFilterType('all')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  filterType === 'all'
                    ? 'bg-white dark:bg-slate-700 text-indigo-650 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {isEn ? 'All Total' : 'সর্বমোট'}
              </button>
              <button
                type="button"
                onClick={() => setFilterType('month')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  filterType === 'month'
                    ? 'bg-white dark:bg-slate-700 text-indigo-650 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {isEn ? 'By Month' : 'মাস ভিত্তিক'}
              </button>
              {latestBillDate && (
                <button
                  type="button"
                  onClick={() => setFilterType('latest_bill')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    filterType === 'latest_bill'
                      ? 'bg-white dark:bg-slate-700 text-indigo-650 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                  title={`লেটেস্ট বিলের তারিখ: ${latestBillDate}`}
                >
                  {isEn ? 'Latest Bill' : 'লেটেস্ট বিল'}
                </button>
              )}
            </div>

            {/* Custom Checkbox Dropdown for Month Selection */}
            {filterType === 'month' && availableMonths.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-750 dark:text-slate-300 outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-sans cursor-pointer shadow-xs flex items-center gap-1.5 min-w-[140px] justify-between"
                >
                  <span>
                    {selectedMonths.length === 0
                      ? (isEn ? 'No Month' : 'কোনো মাস নয়')
                      : selectedMonths.length === 1
                      ? (() => { const [yy, mm] = String(selectedMonths[0]).split('-'); const mi = parseInt(mm, 10) - 1; return isNaN(mi) ? selectedMonths[0] : formatMonthYear(mi, parseInt(yy, 10)); })()
                      : (isEn ? `${selectedMonths.length} month(s) selected` : `${toBanglaDigits(selectedMonths.length)}টি মাস নির্বাচিত`)}
                  </span>
                  <span className="text-xs text-slate-400">▼</span>
                </button>

                {isDropdownOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => setIsDropdownOpen(false)}
                    />
                    <div className="absolute right-0 mt-1.5 w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl z-20 p-2.5 flex flex-col gap-1 max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150">
                      <div className="flex items-center justify-between px-2 pb-1.5 mb-1.5 border-b border-slate-100 dark:border-slate-700 text-xs font-bold text-slate-400">
                        <span>{isEn ? 'Select Months' : 'মাস নির্বাচন করুন'}</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedMonths.length === availableMonths.length) {
                              setSelectedMonths([]);
                            } else {
                              setSelectedMonths([...availableMonths]);
                            }
                          }}
                          className="text-indigo-650 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
                        >
                          {selectedMonths.length === availableMonths.length ? (isEn ? 'Clear All' : 'সব মুছুন') : (isEn ? 'Select All' : 'সব সিলেক্ট')}
                        </button>
                      </div>
                      
                      {availableMonths.map((m) => {
                        const isChecked = selectedMonths.includes(m);
                        return (
                          <label
                            key={m}
                            className="flex items-center gap-2 px-2.5 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-lg cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-350 transition-colors"
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  setSelectedMonths(selectedMonths.filter(x => x !== m));
                                } else {
                                  setSelectedMonths([...selectedMonths, m]);
                                }
                              }}
                              className="rounded border-slate-300 text-indigo-655 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer accent-indigo-655"
                            />
                            <span>{(() => { const [yy, mm] = String(m).split('-'); const mi = parseInt(mm, 10) - 1; return isNaN(mi) ? m : formatMonthYear(mi, parseInt(yy, 10)); })()}</span>
                          </label>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            <Link 
              href="/my-portal" 
              className="text-xs text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 font-bold flex items-center gap-0.5 group transition-colors pl-2"
            >
              {isEn ? 'My Portal' : 'আমার পোর্টাল'}
              <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Selected Bill Metadata Banner */}
        {filterType === 'latest_bill' && latestBillDate && (
          <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/40 dark:border-indigo-900/30 rounded-xl text-xs font-bold text-indigo-700 dark:text-indigo-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-sans animate-fade-in">
            <span>স্মারক রেফারেন্সসমূহ: <span className="font-mono text-indigo-850 dark:text-indigo-300 font-black break-all">{latestBillRefs.join(', ')}</span></span>
            <span className="text-xs bg-indigo-100 dark:bg-indigo-900/50 px-2.5 py-0.5 rounded-full font-bold shrink-0">লেটেস্ট বিলের বিবরণী ({toBanglaDigits(latestBillDate)})</span>
          </div>
        )}

        {/* Statement Grid */}
        <div className="grid grid-cols-1 gap-3 text-xs">
          
          {/* Row 1: Late Sitting */}
          <div className="flex items-center justify-between p-3.5 bg-indigo-50/20 dark:bg-indigo-950/15 border-y border-r border-slate-200/60 dark:border-slate-800/60 border-l-4 border-l-indigo-500 rounded-2xl hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs transition-all duration-normal ease-premium">
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 shrink-0 border border-indigo-100/50 dark:border-indigo-900/30">
                <Clock size={16} />
              </span>
              <div>
                <p className="app-card-heading text-slate-850 dark:text-slate-150">{isEn ? 'Late Sitting Bill (Snacks + Travel)' : 'লেট সিটিং বিল (Snacks + Travel)'}</p>
                <p className="app-body-subtext mt-0.5">{isEn ? 'Snacks ৳100 + Conveyance ৳200 (৳300/day)' : 'নাস্তা ৳১০০ + যাতায়াত ৳২০০ (৳৩০০/দিন)'}</p>
              </div>
            </div>
            <div className="text-right flex items-center gap-6 sm:gap-8">
              <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-350 font-bold text-xs font-sans tabular-nums border border-indigo-100/50 dark:border-indigo-900/30">
                {formatNumber(lateSittingCount)} {isEn ? 'days' : 'দিন'}
              </span>
              <span className="app-amount-text text-slate-900 dark:text-slate-100 text-sm sm:text-base font-black w-24 text-right">
                ৳{formatNumber(lateSittingAmount.toLocaleString('en-US'))}/-
              </span>
            </div>
          </div>

          {/* Row 2: Holiday Duty */}
          <div className="flex items-center justify-between p-3.5 bg-sky-50/20 dark:bg-sky-950/15 border-y border-r border-slate-200/60 dark:border-slate-800/60 border-l-4 border-l-sky-500 rounded-2xl hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs transition-all duration-normal ease-premium">
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 shrink-0 border border-sky-100/50 dark:border-sky-900/30">
                <Award size={16} />
              </span>
              <div>
                <p className="app-card-heading text-slate-850 dark:text-slate-150">{isEn ? 'Holiday Duty Bill (Lunch + Travel)' : 'হলিডে ডিউটি বিল (Lunch + Travel)'}</p>
                <p className="app-body-subtext mt-0.5">{isEn ? 'Lunch ৳250 + Conveyance ৳250 (৳500/day)' : 'দুপুরের খাবার ৳২৫০ + যাতায়াত ৳২৫০ (৳৫০০/দিন)'}</p>
              </div>
            </div>
            <div className="text-right flex items-center gap-6 sm:gap-8">
              <span className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-350 font-bold text-xs font-sans tabular-nums border border-sky-100/50 dark:border-sky-900/30">
                {formatNumber(holidayCount)} {isEn ? 'days' : 'দিন'}
              </span>
              <span className="app-amount-text text-slate-900 dark:text-slate-100 text-sm sm:text-base font-black w-24 text-right">
                ৳{formatNumber(holidayAmount.toLocaleString('en-US'))}/-
              </span>
            </div>
          </div>

          {/* Row 3: Night Shift */}
          <div className="flex items-center justify-between p-3.5 bg-emerald-50/20 dark:bg-emerald-950/15 border-y border-r border-slate-200/60 dark:border-slate-800/60 border-l-4 border-l-emerald-500 rounded-2xl hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs transition-all duration-normal ease-premium">
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 shrink-0 border border-emerald-100/50 dark:border-emerald-900/30">
                <ShieldCheck size={16} />
              </span>
              <div>
                <p className="app-card-heading text-slate-850 dark:text-slate-150">{isEn ? 'Night Shift Bill (Dinner + Travel)' : 'নাইট শিফট বিল (Dinner + Travel)'}</p>
                <p className="app-body-subtext mt-0.5">{isEn ? 'Dinner ৳600 + Conveyance ৳400 (৳1,000/day)' : 'রাতের খাবার ৳৬০০ + যাতায়াত ৳৪০০ (৳১০০০/দিন)'}</p>
              </div>
            </div>
            <div className="text-right flex items-center gap-6 sm:gap-8">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-350 font-bold text-xs font-sans tabular-nums border border-emerald-100/50 dark:border-emerald-900/30">
                {formatNumber(nightShiftCount)} {isEn ? 'days' : 'দিন'}
              </span>
              <span className="app-amount-text text-slate-900 dark:text-slate-100 text-sm sm:text-base font-black w-24 text-right">
                ৳{formatNumber(nightShiftAmount.toLocaleString('en-US'))}/-
              </span>
            </div>
          </div>

        </div>

        {/* Grand Total Row */}
        <div className="border-t border-slate-100 dark:border-slate-800/60 pt-4 mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-[13px] font-bold text-slate-600 dark:text-slate-300">
            {filterType === 'all' && (isEn ? 'Total Earned Personal Duties & Allowance:' : 'অর্জিত সর্বমোট ব্যক্তিগত ডিউটি ও প্রদেয় ভাতা:')}
            {filterType === 'month' && (
              selectedMonths.length === 0
                ? (isEn ? 'No month selected:' : 'কোনো মাস নির্বাচন করা হয়নি:')
                : selectedMonths.length === 1
                ? (isEn
                    ? `Duties & Allowance for ${(() => { const [yy, mm] = String(selectedMonths[0]).split('-'); const mi = parseInt(mm, 10) - 1; return isNaN(mi) ? selectedMonths[0] : formatMonthYear(mi, parseInt(yy, 10)); })()}:`
                    : `${(() => { const [yy, mm] = String(selectedMonths[0]).split('-'); const mi = parseInt(mm, 10) - 1; return isNaN(mi) ? selectedMonths[0] : formatMonthYear(mi, parseInt(yy, 10)); })()} মাসের ডিউটি ও প্রদেয় ভাতা:`)
                : (isEn
                    ? `Earned Duties & Allowance for ${formatNumber(selectedMonths.length)} months:`
                    : `${toBanglaDigits(selectedMonths.length)}টি মাসের অর্জিত ডিউটি ও প্রদেয় ভাতা:`)
            )}
            {filterType === 'latest_bill' && (isEn ? 'Payable Allowance under Latest Office Order:' : 'লেটেস্ট অফিস আদেশের আওতাধীন প্রদেয় ভাতা:')}
          </div>
          <div className="text-right flex items-center justify-end gap-5 text-xs font-sans">
            <span className="px-3.5 py-1 rounded-xl bg-indigo-650 text-white font-black text-xs tabular-nums shadow-xs">
              {formatNumber(filteredCount)} {isEn ? 'days' : 'দিন'}
            </span>
            <span className="app-amount-text text-indigo-650 dark:text-indigo-400 text-base sm:text-lg font-black">
              {isEn ? `BDT ${totalAmountSum.toLocaleString('en-US')}/-` : `৳${toBanglaDigits(totalAmountSum.toLocaleString('en-US'))}/- টাকা`}
            </span>
          </div>
        </div>

      </div>

    </div>
  );
}
