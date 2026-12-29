'use client';
import { useLanguage } from '@/context/LanguageContext';
import logger from '@/lib/logger';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { 
  BarChart2, 
  TrendingUp, 
  Filter, 
  RefreshCw, 
  AlertCircle,
  ChevronDown,
  FileSpreadsheet,
  X
} from 'lucide-react';
import { toBanglaDigits } from '@/lib/bengali-converter';
import SummaryReportModal from './components/SummaryReportModal';
import { AnalyticsSkeleton } from '@/components/ui/Skeleton';

function AnalyticsChartsLoading() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  return (
    <div className="min-h-[400px] w-full flex items-center justify-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-400 dark:text-slate-400">{isEn ? 'Loading analytics charts...' : 'গ্রাফিক্যাল চার্ট লোড হচ্ছে...'}</p>
      </div>
    </div>
  );
}

// Dynamically import the charts component to disable Server-Side Rendering (SSR) for Recharts.
// This completely resolves hydration mismatch and SSR "window is not defined" warnings.
const AnalyticsCharts = dynamic(
  () => import('./components/AnalyticsCharts'),
  { 
    ssr: false,
    loading: () => <AnalyticsChartsLoading />
  }
);

interface BillRelease {
  orderDate: string;
  count: number;
}

interface EmployeeBillCount {
  employeeName: string;
  count: number;
}

interface AnalyticsSummary {
  totalReleasedBills: number;
  totalDutiesCompleted: number;
  totalApprovedBillAmount?: number;
}

interface CurrentUserSession {
  role?: string;
  [key: string]: unknown;
}

interface AllowanceTrend {
  month: string;
  totalAllowance: number;
}

const DUTY_TYPE_OPTIONS = [
  { value: 'NIGHT_SHIFT', label: 'রাত্রীকালীন ডিউটি (Night Shift)' },
  { value: 'LATE_SITTING', label: 'লেট সিটিং (Late Sitting)' },
  { value: 'HOLIDAY', label: 'ছুটির দিন (Holiday)' },
];

const MONTH_OPTIONS_BASE = [
  { monthNum: '01', label: 'জানুয়ারি' },
  { monthNum: '02', label: 'ফেব্রুয়ারি' },
  { monthNum: '03', label: 'মার্চ' },
  { monthNum: '04', label: 'এপ্রিল' },
  { monthNum: '05', label: 'মে' },
  { monthNum: '06', label: 'জুন' },
  { monthNum: '07', label: 'জুলাই' },
  { monthNum: '08', label: 'আগস্ট' },
  { monthNum: '09', label: 'সেপ্টেম্বর' },
  { monthNum: '10', label: 'অক্টোবর' },
  { monthNum: '11', label: 'নভেম্বর' },
  { monthNum: '12', label: 'ডিসেম্বর' },
];

interface MultiSelectProps {
  options: { value: string; label: string }[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
}

function MultiSelect({ options, selectedValues, onChange, placeholder }: MultiSelectProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [isOpen, setIsOpen] = useState(false);
  
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.multi-select-container')) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('click', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('click', handleOutsideClick);
    };
  }, [isOpen]);

  const toggleOption = (val: string) => {
    if (selectedValues.includes(val)) {
      onChange(selectedValues.filter(v => v !== val));
    } else {
      onChange([...selectedValues, val]);
    }
  };

  const selectAll = () => {
    if (selectedValues.length === options.length) {
      onChange([]);
    } else {
      onChange(options.map(o => o.value));
    }
  };

  const displayLabel = () => {
    if (selectedValues.length === 0) return placeholder || (isEn ? 'Select...' : 'সিলেক্ট করুন');
    if (selectedValues.length === options.length) return isEn ? 'All Selected' : 'সবগুলো সিলেক্টেড';
    return options
      .filter(o => selectedValues.includes(o.value))
      .map(o => o.label)
      .join(', ');
  };

  return (
    <div className="relative multi-select-container font-sans select-none">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between gap-2 px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold outline-none focus:border-primary bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 min-w-[130px] max-w-[200px] text-left cursor-pointer transition-all shadow-sm"
      >
        <span className="truncate pr-1">{displayLabel()}</span>
        <ChevronDown size={12} className={`text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-60 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-30 p-2 max-h-64 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150">
          <div 
            onClick={selectAll}
            className="flex items-center gap-2.5 px-2.5 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-xl cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300 border-b border-slate-100 dark:border-slate-900 mb-1 pb-2"
          >
            <input 
              type="checkbox" 
              checked={selectedValues.length === options.length}
              onChange={() => {}}
              className="accent-primary h-4 w-4 rounded-md border-slate-350 dark:border-slate-700" 
            />
            <span>{isEn ? 'Select All' : 'সবগুলো (Select All)'}</span>
          </div>
          <div className="space-y-0.5">
            {options.map((opt) => {
              const isChecked = selectedValues.includes(opt.value);
              return (
                <div
                  key={opt.value}
                  onClick={() => toggleOption(opt.value)}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-xl cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => {}}
                    className="accent-primary h-4 w-4 rounded-md border-slate-350 dark:border-slate-700"
                  />
                  <span className="truncate">{opt.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface TopPerformer {
  employeeId: number;
  employeeName: string;
  designation: string;
  count: number;
}

interface CellBudget {
  cellId: number;
  cellName: string;
  totalAllowance: number;
}

interface LeavePattern {
  year: string;
  month: string;
  count: number;
}

export default function AnalyticsDashboardPage() {
  const { lang, formatNumber } = useLanguage();
  const isEn = lang === 'en';
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showMonthlySummary, setShowMonthlySummary] = useState(true);
  
  // Filters
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [selectedYear, setSelectedYear] = useState('2026');
  const [selectedDutyTypes, setSelectedDutyTypes] = useState<string[]>([]);

  const dutyTypeOptions = [
    { value: 'NIGHT_SHIFT', label: isEn ? 'Night Shift' : 'রাত্রীকালীন ডিউটি (Night Shift)' },
    { value: 'LATE_SITTING', label: isEn ? 'Late Sitting' : 'লেট সিটিং (Late Sitting)' },
    { value: 'HOLIDAY', label: isEn ? 'Holiday Duty' : 'ছুটির দিন (Holiday)' },
  ];

  const monthsOptionsEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthsOptions = MONTH_OPTIONS_BASE.map((m, idx) => ({
    value: `${selectedYear}-${m.monthNum}`,
    label: isEn ? `${monthsOptionsEn[idx]} ${selectedYear}` : `${m.label} ${toBanglaDigits(selectedYear)}`
  }));
  const [cellsList, setCellsList] = useState<{ id: number; name: string }[]>([]);
  const [selectedCellId, setSelectedCellId] = useState('all');
  const [selectedReleaseDate, setSelectedReleaseDate] = useState('');
  const [availableReleaseDates, setAvailableReleaseDates] = useState<string[]>([]);
  const [resolvedReleaseDate, setResolvedReleaseDate] = useState('');

  // Aggregated Data State
  const [allowanceTrend, setAllowanceTrend] = useState<AllowanceTrend[]>([]);
  const [personalAllowanceTrend, setPersonalAllowanceTrend] = useState<AllowanceTrend[]>([]);
  const [topPerformers, setTopPerformers] = useState<TopPerformer[]>([]);
  const [cellBudget, setCellBudget] = useState<CellBudget[]>([]);
  const [leavePatterns, setLeavePatterns] = useState<LeavePattern[]>([]);
  const [billReleases, setBillReleases] = useState<BillRelease[]>([]);
  const [employeeBillCounts, setEmployeeBillCounts] = useState<EmployeeBillCount[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [role, setRole] = useState('');
  const [, setHasEmployeeProfile] = useState(false);

  // Double Check security redirect for client session
  const [currentUser, setCurrentUser] = useState<CurrentUserSession | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('currentUser');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setCurrentUser(parsed);
      } catch {
        setCurrentUser(null);
      }
    }
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError('');
      
      const queryParams = new URLSearchParams();
      if (selectedMonths.length > 0) {
        queryParams.set('month', selectedMonths.join(','));
      } else if (selectedYear) {
        queryParams.set('year', selectedYear);
      }
      if (selectedDutyTypes.length > 0) {
        queryParams.set('dutyType', selectedDutyTypes.join(','));
      }
      if (selectedCellId && selectedCellId !== 'all') {
        queryParams.set('cellId', selectedCellId);
      }
      if (selectedReleaseDate) {
        queryParams.set('releaseDate', selectedReleaseDate);
      }

      const res = await fetch(`/api/analytics?${queryParams.toString()}`);
      if (!res.ok) {
        if (res.status === 403) {
          throw new Error('অননুমোদিত প্রবেশ! আপনার এই অ্যানালিটিক্স দেখার ক্ষমতা নেই।');
        }
        throw new Error('অ্যানালিটিক্স ডাটা লোড করতে ব্যর্থ হয়েছে');
      }
      
      const data = await res.json();
      setAllowanceTrend(data.allowanceTrend || []);
      setPersonalAllowanceTrend(data.personalAllowanceTrend || []);
      setTopPerformers(data.topPerformers || []);
      setCellBudget(data.cellBudget || []);
      setLeavePatterns(data.leavePatterns || []);
      setBillReleases(data.billReleases || []);
      setEmployeeBillCounts(data.employeeBillCounts || []);
      setSummary(data.summary || null);
      setRole(data.role || '');
      setHasEmployeeProfile(data.hasEmployeeProfile || false);
      setAvailableReleaseDates(data.availableReleaseDates || []);
      setResolvedReleaseDate(data.selectedReleaseDate || '');
    } catch (err: unknown) {
      logger.error(err);
      setError(err instanceof Error ? err.message : 'ডাটাবেজ সংযোগ ত্রুটি।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchCells = async () => {
      if (currentUser && currentUser.role === 'ADMIN') {
        try {
          const res = await fetch('/api/cells');
          if (res.ok) {
            const data = await res.json();
            setCellsList(data);
          }
        } catch (e) {
          logger.error('Error fetching cells for analytics filter:', e);
        }
      }
    };
    fetchCells();
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      loadAnalytics();
    }
  }, [selectedMonths.join(','), selectedYear, selectedDutyTypes.join(','), selectedCellId, selectedReleaseDate, currentUser]);

  const clearFilters = () => {
    setSelectedMonths([]);
    setSelectedYear('2026');
    setSelectedDutyTypes([]);
    setSelectedCellId('all');
    setSelectedReleaseDate('');
  };

  const formatBengaliDate = (dateStr: string) => {
    if (!dateStr || !dateStr.includes('-')) return dateStr;
    const [y, m, d] = dateStr.split('-');
    const months = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
    const bnDay = toBanglaDigits(parseInt(d, 10).toString());
    const bnYear = toBanglaDigits(y);
    return `${bnDay}ই ${months[parseInt(m, 10) - 1]} ${bnYear}`;
  };

  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  if (loading) {
    return <AnalyticsSkeleton />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      
      {/* 1. Header Block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <BarChart2 className="text-primary" size={24} />
            {isEn ? 'System Analytics Dashboard' : 'সিস্টেম অ্যানালিটিক্স ড্যাশবোর্ড'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
            {role === 'EMPLOYEE' 
              ? (isEn ? 'Personal allowance stats and released bill analytics' : 'আমার প্রাপ্ত ভাতা এবং সামগ্রিক বিল রিলিজ সংক্রান্ত পরিসংখ্যান ও গ্রাফিকাল চার্ট')
              : (isEn ? 'Overview of allowance expenses, top duty performers & cell-wise budgets' : 'ভাতা খরচ, ডিউটি পারফর্মার এবং সেল-ভিত্তিক বাজেটের সামগ্রিক পরিসংখ্যান')}
          </p>
        </div>
        
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsReportModalOpen(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer shrink-0 border border-emerald-500"
          >
            <FileSpreadsheet size={15} />
            {isEn ? 'Closing Summary Report' : 'সমাপনী সামারি রিপোর্ট'}
          </button>

          <button 
            onClick={loadAnalytics}
            disabled={loading}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 border border-slate-200 dark:border-slate-700"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            {isEn ? 'Refresh' : 'রিফ্রেশ করুন'}
          </button>
        </div>
      </div>

      {currentUser?.role === 'ADMIN' && new Date().getDate() <= 7 && showMonthlySummary && (
        <div className="bg-gradient-to-r from-indigo-50/60 to-purple-50/60 dark:from-indigo-950/30 dark:to-purple-950/30 border border-indigo-200/50 dark:border-indigo-800/50 rounded-2xl p-4 flex items-start gap-4 relative animate-in fade-in overflow-hidden shadow-sm">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-indigo-500/10" />
          <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 z-10 relative shadow-sm border border-indigo-200 dark:border-indigo-800/80">
            <TrendingUp size={20} />
          </div>
          <div className="flex-1 z-10">
            <h3 className="text-sm font-bold text-indigo-900 dark:text-indigo-100 mb-1">{isEn ? '📋 Last Month Executive Summary' : '📋 গত মাসের এক্সিকিউটিভ সামারি'}</h3>
            <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium leading-relaxed">
              সেল-ওয়াইজ ডিউটি ও খরচের বিশ্লেষণ দেখতে নিচে স্ক্রল করুন
            </p>
          </div>
          <button 
            onClick={() => setShowMonthlySummary(false)}
            className="text-indigo-400 hover:text-indigo-600 dark:text-indigo-500 dark:hover:text-indigo-300 p-1.5 rounded-xl hover:bg-indigo-100/50 dark:hover:bg-indigo-900/50 transition-colors z-10 relative cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* KPI Summary Cards (Pure Organization & Cell-level Aggregates) */}
      {summary && (() => {
        const totalOrgBudget = summary.totalApprovedBillAmount !== undefined 
          ? summary.totalApprovedBillAmount 
          : cellBudget.reduce((acc, c) => acc + (c.totalAllowance || 0), 0);
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 font-sans">
            {/* Card 1: Total Released Bills */}
            <div className="bg-gradient-to-br from-white to-blue-50/25 dark:from-slate-900 dark:to-blue-950/20 rounded-2xl p-5 border-y border-r border-blue-100/70 dark:border-blue-900/40 border-l-4 border-l-blue-500 shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:shadow-none hover:shadow-md transition-all duration-normal ease-premium flex items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="app-card-heading text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Total Released Bills' : 'মোট রিলিজ হওয়া বিল'}</span>
                <p className="app-metric-hero text-slate-850 dark:text-slate-100">{isEn ? `${formatNumber(summary.totalReleasedBills.toString())}` : `${toBanglaDigits(summary.totalReleasedBills.toString())} টি`}</p>
                <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold">{isEn ? 'Finalized orders across all cells' : 'সকল সেল ভিত্তিক চূড়ান্ত আদেশ'}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xl shadow-xs border border-blue-100 dark:border-blue-900/50 shrink-0">
                📊
              </div>
            </div>

            {/* Card 2: Total Duties Completed */}
            <div className="bg-gradient-to-br from-white to-indigo-50/25 dark:from-slate-900 dark:to-indigo-950/20 rounded-2xl p-5 border-y border-r border-indigo-100/70 dark:border-indigo-900/40 border-l-4 border-l-indigo-500 shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:shadow-none hover:shadow-md transition-all duration-normal ease-premium flex items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="app-card-heading text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Total Duties Completed' : 'মোট ডিউটি সম্পন্ন'}</span>
                <p className="app-metric-hero text-slate-850 dark:text-slate-100">{isEn ? `${formatNumber(summary.totalDutiesCompleted.toString())}` : `${toBanglaDigits(summary.totalDutiesCompleted.toString())} টি`}</p>
                <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">{isEn ? 'Late Sitting, Holiday & Night Duty' : 'লেট, হলিডে ও নাইট ডিউটি'}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xl shadow-xs border border-indigo-100 dark:border-indigo-900/50 shrink-0">
                ✅
              </div>
            </div>

            {/* Card 3: Total Org Allowance / Budget */}
            <div className="bg-gradient-to-br from-white to-emerald-50/25 dark:from-slate-900 dark:to-emerald-950/20 rounded-2xl p-5 border-y border-r border-emerald-100/70 dark:border-emerald-900/40 border-l-4 border-l-emerald-500 shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:shadow-none hover:shadow-md transition-all duration-normal ease-premium flex items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="app-card-heading text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Total Approved Allowance' : 'মোট অনুমোদিত ভাতা খরচ'}</span>
                <p className="app-metric-hero text-slate-850 dark:text-slate-100">৳ {toBanglaDigits(totalOrgBudget.toLocaleString())}/-</p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">{isEn ? 'Budget & allowance breakdown' : 'বাজেট ও ভাতা ব্যয় বিভাজন'}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl font-bold shadow-xs border border-emerald-100 dark:border-emerald-900/50 shrink-0">
                ৳
              </div>
            </div>
          </div>
        );
      })()}

      {/* 2. Filter Bar with Active State Feedback */}
      {(() => {
        const isCellActive = selectedCellId !== 'all';
        const isDutyTypeActive = selectedDutyTypes.length > 0;
        const isMonthActive = selectedMonths.length > 0;
        const isYearActive = selectedYear !== '2026';
        const isReleaseDateActive = selectedReleaseDate !== '';
        const hasActiveFilters = isCellActive || isDutyTypeActive || isMonthActive || isYearActive || isReleaseDateActive;

        return (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:shadow-none flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-20">
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-xs">
              <Filter size={16} className="text-primary" />
              <span>{isEn ? 'Duty & Bill Filtering:' : 'ডিউটি ও বিল ফিল্টারিং:'}</span>
              {hasActiveFilters && (
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              
              {/* Cell Filter - Only shown for ADMIN role */}
              {currentUser?.role === 'ADMIN' && (
                <>
                  <div className="flex items-center gap-1.5 animate-in fade-in">
                    <label className="text-xs text-slate-400 font-bold uppercase font-sans">{isEn ? 'Cell' : 'সেল'}</label>
                    <div className="relative">
                      <select
                        value={selectedCellId}
                        onChange={(e) => setSelectedCellId(e.target.value)}
                        className={`px-3 py-1.5 border rounded-xl text-xs font-semibold outline-none font-sans bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 cursor-pointer transition-all ${
                          isCellActive 
                            ? 'border-primary ring-1 ring-primary/40 bg-blue-50/20 dark:bg-blue-950/20 text-primary font-bold' 
                            : 'border-slate-200 dark:border-slate-800 focus:border-primary'
                        }`}
                      >
                        <option value="all">{isEn ? 'Overall (All Cells)' : 'ওভারল (সব সেল)'}</option>
                        {cellsList.map((cell) => (
                          <option key={cell.id} value={String(cell.id)}>
                            {cell.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
                </>
              )}

              {/* Duty Type Filter */}
              <div className="flex items-center gap-1.5 animate-in fade-in">
                <label className="text-xs text-slate-450 font-bold uppercase dark:text-slate-400">{isEn ? 'Duty Type' : 'ডিউটি ধরন'}</label>
                <MultiSelect
                  options={dutyTypeOptions}
                  selectedValues={selectedDutyTypes}
                  onChange={setSelectedDutyTypes}
                  placeholder={isEn ? 'Select' : 'সিলেক্ট করুন'}
                />
              </div>

              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>

              {/* Month Filter */}
              <div className="flex items-center gap-1.5 animate-in fade-in">
                <label className="text-xs text-slate-455 font-bold uppercase dark:text-slate-400">{isEn ? 'Month' : 'মাস'}</label>
                <MultiSelect
                  options={monthsOptions}
                  selectedValues={selectedMonths}
                  onChange={setSelectedMonths}
                  placeholder={isEn ? 'Select' : 'সিলেক্ট করুন'}
                />
              </div>

              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>

              {/* Year Filter */}
              <div className="flex items-center gap-1.5">
                <label className="text-xs text-slate-450 font-bold uppercase dark:text-slate-400">{isEn ? 'Year' : 'বছর'}</label>
                <select
                  value={selectedYear}
                  onChange={(e) => {
                    setSelectedYear(e.target.value);
                    setSelectedMonths([]); // clear selected months when year changes
                  }}
                  className={`px-3 py-1.5 border rounded-xl text-xs font-semibold outline-none font-sans bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 cursor-pointer transition-all ${
                    isYearActive 
                      ? 'border-primary ring-1 ring-primary/40 bg-blue-50/20 dark:bg-blue-950/20 text-primary font-bold' 
                      : 'border-slate-200 dark:border-slate-800 focus:border-primary'
                  }`}
                >
                  <option value="2026">{formatNumber(2026)}</option>
                  <option value="2025">{formatNumber(2025)}</option>
                  <option value="2024">{formatNumber(2024)}</option>
                </select>
              </div>

              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>

              {/* Bill Release Date Filter */}
              <div className="flex items-center gap-1.5">
                <label className="text-xs text-slate-450 font-bold uppercase font-sans dark:text-slate-400">{isEn ? 'Bill Release Date' : 'বিল ছাড়ার তারিখ'}</label>
                <select
                  value={selectedReleaseDate}
                  onChange={(e) => setSelectedReleaseDate(e.target.value)}
                  className={`px-3 py-1.5 border rounded-xl text-xs font-semibold outline-none font-sans bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 animate-in fade-in cursor-pointer transition-all ${
                    isReleaseDateActive 
                      ? 'border-primary ring-1 ring-primary/40 bg-blue-50/20 dark:bg-blue-950/20 text-primary font-bold' 
                      : 'border-slate-200 dark:border-slate-800 focus:border-primary'
                  }`}
                >
                  <option value="">{isEn ? `Latest Date ${resolvedReleaseDate ? `(${resolvedReleaseDate})` : ''}` : `সর্বশেষ তারিখ ${resolvedReleaseDate ? `(${formatBengaliDate(resolvedReleaseDate)})` : ''}`}</option>
                  {availableReleaseDates.map((date) => (
                    <option key={date} value={date}>
                      {isEn ? date : formatBengaliDate(date)}
                    </option>
                  ))}
                  <option value="all">{isEn ? 'All Bills (All Dates)' : 'সকল তারিখের বিল (All Bills)'}</option>
                </select>
              </div>

              {/* Reset Button - Prominent when filters active */}
              {hasActiveFilters ? (
                <button
                  onClick={clearFilters}
                  className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-xl border border-rose-200 dark:border-rose-900/50 cursor-pointer transition-all shadow-xs flex items-center gap-1 animate-in fade-in"
                >
                  <X size={13} />
                  <span>{isEn ? 'Reset' : 'রিসেট'}</span>
                </button>
              ) : (
                <span className="text-xs text-slate-400 select-none hidden lg:inline font-sans">
                  {isEn ? 'Default Filter' : 'ডিফল্ট ফিল্টার'}
                </span>
              )}

            </div>
          </div>
        );
      })()}

      {/* 3. Main Data Content Area */}
      {error ? (
        <div className="p-8 max-w-lg mx-auto bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-red-100 dark:border-red-950/40 space-y-4 text-center mt-12">
          <div className="w-16 h-16 bg-red-50 dark:bg-red-950/30 text-red-500 dark:text-red-400 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">{isEn ? 'Data Loading Error' : 'ডাটা লোড সমস্যা'}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{error}</p>
        </div>
      ) : (
        <div className="min-h-[400px] relative z-10">
          {loading ? (
            <div className="min-h-[400px] w-full flex items-center justify-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm animate-pulse">
              <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-xs font-bold text-slate-400 dark:text-slate-400">{isEn ? 'Analyzing data...' : 'ডাটা বিশ্লেষণ করা হচ্ছে...'}</p>
              </div>
            </div>
          ) : (
            <AnalyticsCharts 
              allowanceTrend={allowanceTrend}
              personalAllowanceTrend={personalAllowanceTrend}
              topPerformers={topPerformers}
              cellBudget={cellBudget}
              leavePatterns={leavePatterns}
              billReleases={billReleases}
              employeeBillCounts={employeeBillCounts}
              role={role}
            />
          )}
        </div>
      )}

      {/* Executive Summary Report Modal */}
      <SummaryReportModal 
        isOpen={isReportModalOpen} 
        onClose={() => setIsReportModalOpen(false)} 
        availableCells={cellsList}
      />

    </div>
  );
}
