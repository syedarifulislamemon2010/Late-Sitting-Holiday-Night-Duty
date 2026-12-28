'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  Users,
  FileCheck2,
  Eye,
  Edit2,
  PlusCircle,
  MapPin,
  UserCheck,
  Filter,
  Building2,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useLanguage } from '@/context/LanguageContext';
import { getLeaveTypeShortLabel, isOrdinaryLeaveType } from '@/constants/leave';
import { Cell, Employee, Holiday, Leave, UserSession } from '../types';
import {
  buildLeaveMonthMatrix,
  summarizeMonthLeaves,
} from '../leave-calendar-utils';

interface LeaveCalendarViewProps {
  currentUser: UserSession | null;
  archivedLeaves: Leave[];
  employees: Employee[];
  cells: Cell[];
  dbHolidays: Holiday[];
  todayStr: string;
  onLoadLeavePreview: (leave: Leave) => void;
  onEditLeave: (leave: Leave) => void;
  onQuickApplyDate: (dateStr: string) => void;
}

export default function LeaveCalendarView({
  currentUser,
  archivedLeaves,
  employees,
  cells,
  dbHolidays,
  todayStr,
  onLoadLeavePreview,
  onEditLeave,
  onQuickApplyDate,
}: LeaveCalendarViewProps) {
  const { lang, formatNumber, formatMonthYear, getWeekdays } = useLanguage();
  const isEn = lang === 'en';
  const isAdmin = currentUser?.role === 'ADMIN';

  const [departmentLeaves, setDepartmentLeaves] = useState<Leave[] | null>(null);
  const [loadingDepartment, setLoadingDepartment] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    setLoadingDepartment(true);
    fetch('/api/leaves', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data)) {
          setDepartmentLeaves(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingDepartment(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, archivedLeaves]);

  const allVisibleLeaves = isAdmin && departmentLeaves !== null ? departmentLeaves : archivedLeaves;

  const [viewDate, setViewDate] = useState<Date>(() => {
    const parts = todayStr ? todayStr.split('-').map(Number) : [];
    if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      return new Date(parts[0], parts[1] - 1, 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => todayStr || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [cellFilter, setCellFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'CL' | 'OL'>('ALL');

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();

  const monthNamesList = useMemo(
    () =>
      isEn
        ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
        : ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'],
    [isEn]
  );

  const weekdayHeaders = getWeekdays(true);

  const availableCellNames = useMemo(() => {
    const set = new Set<string>();
    cells.forEach((c) => {
      if (c.name) set.add(c.name);
    });
    allVisibleLeaves.forEach((lv) => {
      if (lv.cellName) set.add(lv.cellName);
    });
    return Array.from(set).sort();
  }, [cells, allVisibleLeaves]);

  const filteredLeaves = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allVisibleLeaves.filter((lv) => {
      if (cellFilter !== 'ALL' && lv.cellName !== cellFilter) return false;
      if (categoryFilter === 'OL' && !isOrdinaryLeaveType(lv.leaveType)) return false;
      if (categoryFilter === 'CL' && isOrdinaryLeaveType(lv.leaveType)) return false;
      if (q) {
        const matchedEmp = employees.find((e) => e.bankId?.trim() === lv.bankId?.trim());
        const hay = `${lv.applicantName} ${matchedEmp?.nameEn || ''} ${lv.bankId} ${lv.designation} ${lv.cellName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allVisibleLeaves, cellFilter, categoryFilter, searchQuery, employees]);

  const monthMatrix = useMemo(
    () => buildLeaveMonthMatrix(viewYear, viewMonth, filteredLeaves, dbHolidays, todayStr),
    [viewYear, viewMonth, filteredLeaves, dbHolidays, todayStr]
  );

  const monthSummary = useMemo(
    () => summarizeMonthLeaves(viewYear, viewMonth, filteredLeaves),
    [viewYear, viewMonth, filteredLeaves]
  );

  const todayLeaveCount = useMemo(() => {
    if (!todayStr) return 0;
    return filteredLeaves.filter((lv) => lv.startDate <= todayStr && todayStr <= lv.endDate).length;
  }, [filteredLeaves, todayStr]);

  const selectedCell = useMemo(
    () => monthMatrix.find((c) => c.dateStr === selectedDateStr) || null,
    [monthMatrix, selectedDateStr]
  );

  const goToPrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const goToToday = () => {
    const now = new Date();
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
    if (todayStr) setSelectedDateStr(todayStr);
  };

  const formatDisplayDate = (iso: string) => {
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    return `${formatNumber(parts[2])}-${formatNumber(parts[1])}-${formatNumber(parts[0])}`;
  };

  const getApplicantDisplayName = (lv: Leave) => {
    if (!isEn) return lv.applicantName;
    const emp = employees.find((e) => e.bankId?.trim() === lv.bankId?.trim());
    return emp?.nameEn?.trim() || lv.applicantName;
  };

  const getCoveringOfficerName = (delegateId?: string | null) => {
    if (!delegateId) return null;
    const emp = employees.find((e) => String(e.id) === String(delegateId));
    if (!emp) return null;
    const dispName = isEn && emp.nameEn ? emp.nameEn : emp.name;
    const dispDesig = isEn && emp.designationEn ? emp.designationEn : emp.designation;
    return `${dispName} (${dispDesig})`;
  };

  const yearOptions = useMemo(() => {
    const base = new Set<number>([2026, 2027, viewYear, new Date().getFullYear()]);
    allVisibleLeaves.forEach((lv) => {
      const y = parseInt((lv.startDate || '').slice(0, 4), 10);
      if (!isNaN(y) && y >= 2024) base.add(y);
    });
    return Array.from(base).sort((a, b) => a - b);
  }, [allVisibleLeaves, viewYear]);

  return (
    <div className="no-print xl:col-span-12 space-y-6 font-sans">
      {/* Monthly KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {isEn ? 'Monthly Applications' : 'এই মাসে মোট আবেদন'}
            </p>
            <p className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100 mt-1 tabular-nums">
              {formatNumber(monthSummary.totalApplications)}{isEn ? '' : 'টি'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <FileCheck2 size={18} />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {isEn ? 'Officers on Leave' : 'ছুটিতে থাকা কর্মকর্তা'}
            </p>
            <p className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 tabular-nums">
              {formatNumber(monthSummary.uniqueApplicants)} {isEn ? 'officers' : 'জন'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {isEn ? 'Casual / Ordinary' : 'নৈমিত্তিক / সাধারণ'}
            </p>
            <p className="text-lg sm:text-xl font-black text-slate-800 dark:text-slate-100 mt-1 tabular-nums">
              <span className="text-blue-600 dark:text-sky-400">{formatNumber(monthSummary.casualApplications)}</span>
              <span className="text-slate-400 mx-1">/</span>
              <span className="text-amber-600 dark:text-amber-400">{formatNumber(monthSummary.ordinaryApplications)}</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <CalendarDays size={18} />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {isEn ? 'On Leave Today' : 'আজ ছুটিতে আছেন'}
            </p>
            <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
              {formatNumber(todayLeaveCount)} {isEn ? 'officers' : 'জন'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <UserCheck size={18} />
          </div>
        </div>
      </div>

      {/* Filters & Controls */}
      <Card
        title={
          <span className="flex items-center gap-2">
            <CalendarDays size={18} className="text-primary" />
            {isEn
              ? `Monthly Leave Calendar — ${formatMonthYear(viewMonth, viewYear)}`
              : `মাসিক ছুটির ক্যালেন্ডার — ${formatMonthYear(viewMonth, viewYear)}`}
            {loadingDepartment && (
              <span className="text-xs font-semibold text-slate-400">
                {isEn ? '(Loading...)' : '(লোড হচ্ছে...)'}
              </span>
            )}
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={goToPrevMonth}
              aria-label={isEn ? 'Previous Month' : 'পূর্ববর্তী মাস'}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft size={15} />
            </button>

            <select
              aria-label={isEn ? 'Select Month' : 'মাস নির্বাচন করুন'}
              value={viewMonth}
              onChange={(e) => setViewDate(new Date(viewYear, parseInt(e.target.value, 10), 1))}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {monthNamesList.map((mName, idx) => (
                <option key={mName} value={idx}>{mName}</option>
              ))}
            </select>

            <select
              aria-label={isEn ? 'Select Year' : 'সাল নির্বাচন করুন'}
              value={viewYear}
              onChange={(e) => setViewDate(new Date(parseInt(e.target.value, 10), viewMonth, 1))}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>{formatNumber(yr)}</option>
              ))}
            </select>

            <Button type="button" variant="secondary" size="sm" onClick={goToToday}>
              {isEn ? 'Today' : 'আজ'}
            </Button>

            <button
              type="button"
              onClick={goToNextMonth}
              aria-label={isEn ? 'Next Month' : 'পরবর্তী মাস'}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Search & Category/Cell Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800">
            <div className="relative flex items-center">
              <Search size={14} className="absolute left-3 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={isEn ? 'Search by name, Bank ID, or designation' : 'কর্মকর্তার নাম বা ব্যাংক আইডি দিয়ে খুঁজুন'}
                placeholder={isEn ? 'Search name, Bank ID, or designation...' : 'নাম, ব্যাংক আইডি বা পদবী খুঁজুন...'}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-primary"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter size={14} className="text-slate-400 shrink-0" />
              <select
                aria-label={isEn ? 'Filter by Cell' : 'শাখা বা সেল ফিল্টার'}
                value={cellFilter}
                onChange={(e) => setCellFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="ALL">{isEn ? 'All Cells / Units' : 'সকল সেল / শাখা'}</option>
                {availableCellNames.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>

            <div>
              <select
                aria-label={isEn ? 'Filter by Leave Category' : 'ছুটির ধরণ ফিল্টার'}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | 'CL' | 'OL')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="ALL">{isEn ? 'All Leave Types (C/L + O/L)' : 'সকল ছুটির ধরণ (C/L + O/L)'}</option>
                <option value="CL">{isEn ? 'Casual Leave Only (C/L)' : 'শুধু নৈমিত্তিক ছুটি (C/L)'}</option>
                <option value="OL">{isEn ? 'Ordinary Leave Only (O/L)' : 'শুধু সাধারণ ছুটি (O/L)'}</option>
              </select>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-indigo-100 border border-indigo-400 dark:bg-indigo-950 dark:border-indigo-700" />
              {isEn ? 'Casual Leave (C/L)' : 'নৈমিত্তিক ছুটি (C/L)'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-100 border border-amber-400 dark:bg-amber-950 dark:border-amber-700" />
              {isEn ? 'Ordinary Leave (O/L)' : 'সাধারণ ছুটি (O/L)'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-rose-50 border border-rose-300 dark:bg-rose-950/40 dark:border-rose-800" />
              {isEn ? 'Public / Weekly Holiday' : 'সরকারি / সাপ্তাহিক ছুটি'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded ring-2 ring-primary bg-primary/10" />
              {isEn ? 'Today / Selected Date' : 'আজ / নির্বাচিত তারিখ'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span className="px-1.5 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-extrabold leading-none">
                {formatNumber(1)} {isEn ? 'off' : 'জন'}
              </span>
              {isEn ? '= Officers on leave that day' : '= ঐ তারিখে ছুটিতে থাকা কর্মকর্তা সংখ্যা'}
            </span>
          </div>

          {/* Main Split: Calendar Grid (8 cols) + Selected Date Detail Panel (4 cols) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Calendar Grid */}
            <div className="xl:col-span-8">
              <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-extrabold text-slate-500 dark:text-slate-400 pb-2">
                {weekdayHeaders.map((wd, idx) => (
                  <div key={wd} className={idx === 5 || idx === 6 ? 'text-rose-500 dark:text-rose-400' : ''}>
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {monthMatrix.map((cell, idx) => {
                  if (cell.day === null || !cell.dateStr) {
                    return <div key={`blank-${idx}`} className="min-h-[78px] sm:min-h-[96px] rounded-xl bg-slate-50/40 dark:bg-slate-900/20" />;
                  }

                  const isSelected = cell.dateStr === selectedDateStr;
                  const isOffDay = cell.isWeekend || cell.isHoliday;
                  const visibleLeaves = cell.leavesOnDay.slice(0, 2);
                  const hiddenCount = cell.leavesOnDay.length - visibleLeaves.length;

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => setSelectedDateStr(cell.dateStr!)}
                      aria-label={`${formatDisplayDate(cell.dateStr)}${cell.holidayName ? `, ${cell.holidayName}` : ''}, ${formatNumber(cell.leavesOnDay.length)} ${isEn ? 'leaves' : 'টি ছুটি'}`}
                      aria-pressed={isSelected}
                      className={`min-h-[78px] sm:min-h-[96px] p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer overflow-hidden ${
                        isSelected
                          ? 'ring-2 ring-primary border-primary bg-primary/5 dark:bg-primary/15 shadow-sm'
                          : isOffDay
                          ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200/70 dark:border-rose-900/40 hover:border-rose-300'
                          : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-primary/50 hover:shadow-xs'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span
                          className={`text-xs sm:text-sm font-black tabular-nums ${
                            cell.isToday
                              ? 'px-1.5 py-0.5 rounded-md bg-primary text-white'
                              : isOffDay
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {formatNumber(cell.day)}
                        </span>

                        {cell.leavesOnDay.length > 0 && (
                          <span
                            title={
                              isEn
                                ? `${cell.leavesOnDay.length} officer(s) on leave`
                                : `এই তারিখে ${formatNumber(cell.leavesOnDay.length)} জন কর্মকর্তা ছুটিতে`
                            }
                            className="px-1.5 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-extrabold leading-none tabular-nums whitespace-nowrap"
                          >
                            {formatNumber(cell.leavesOnDay.length)} {isEn ? 'off' : 'জন'}
                          </span>
                        )}
                      </div>

                      {cell.holidayName && (
                        <span
                          title={cell.holidayName}
                          className="text-xs font-semibold text-rose-600 dark:text-rose-400 truncate block w-full mt-0.5"
                        >
                          {cell.holidayName}
                        </span>
                      )}

                      <div className="space-y-0.5 mt-1 w-full">
                        {visibleLeaves.map((lv) => {
                          const isOl = isOrdinaryLeaveType(lv.leaveType);
                          const dispName = getApplicantDisplayName(lv);
                          return (
                            <div
                              key={`${cell.dateStr}-${lv.id}`}
                              title={`${dispName} (${getLeaveTypeShortLabel(lv.leaveType, lang)})`}
                              className={`px-1.5 py-0.5 rounded text-xs font-bold truncate ${
                                isOl
                                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                  : 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300'
                              }`}
                            >
                              {dispName}
                            </div>
                          );
                        })}
                        {hiddenCount > 0 && (
                          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 pl-1">
                            +{formatNumber(hiddenCount)} {isEn ? 'more' : 'জন'}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Polished Selected Date Detail Sidebar Panel */}
            <div className="xl:col-span-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
              {/* Top Accent Header Band */}
              <div className="bg-gradient-to-r from-indigo-50/90 via-sky-50/70 to-white dark:from-slate-800/90 dark:via-slate-800/50 dark:to-slate-900 px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-black text-slate-900 dark:text-slate-50 tracking-tight">
                      {selectedDateStr
                        ? (isEn ? `Date: ${formatDisplayDate(selectedDateStr)}` : `তারিখ: ${formatDisplayDate(selectedDateStr)}`)
                        : (isEn ? 'Select a Date' : 'যেকোনো তারিখ নির্বাচন করুন')}
                    </h4>
                    {selectedCell && selectedCell.leavesOnDay.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-extrabold tabular-nums">
                        {formatNumber(selectedCell.leavesOnDay.length)} {isEn ? 'on leave' : 'জন ছুটিতে'}
                      </span>
                    )}
                  </div>
                  {selectedCell?.holidayName && (
                    <p className="text-xs font-bold text-rose-600 dark:text-rose-400 mt-1">
                      {selectedCell.holidayName}
                    </p>
                  )}
                  {!selectedCell?.holidayName && selectedCell?.isWeekend && (
                    <p className="text-xs font-bold text-rose-500 mt-1">
                      {isEn ? 'Weekly Holiday' : 'সাপ্তাহিক ছুটি'}
                    </p>
                  )}
                </div>

                {selectedDateStr && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => onQuickApplyDate(selectedDateStr)}
                    className="shrink-0 whitespace-nowrap"
                  >
                    <PlusCircle size={13} className="mr-1 inline" />
                    {isEn ? 'Apply' : 'নতুন আবেদন'}
                  </Button>
                )}
              </div>

              <div className="p-4 bg-slate-50/40 dark:bg-slate-950/30">
                {!selectedCell || selectedCell.leavesOnDay.length === 0 ? (
                  <div className="py-10 text-center space-y-2.5">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center mx-auto text-slate-400 dark:text-slate-500">
                      <CalendarDays size={24} />
                    </div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {isEn
                        ? 'No saved or approved leave applications on this date.'
                        : 'এই তারিখে কোনো অনুমোদিত/সংরক্ষিত ছুটির আবেদন নেই।'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                    {selectedCell.leavesOnDay.map((lv) => {
                      const isOl = isOrdinaryLeaveType(lv.leaveType);
                      const coveringName = getCoveringOfficerName(lv.delegateId);
                      const dispName = getApplicantDisplayName(lv);

                      return (
                        <div
                          key={`detail-${lv.id}`}
                          className={`p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 border-l-4 ${
                            isOl ? 'border-l-amber-500' : 'border-l-indigo-600'
                          } shadow-xs space-y-2.5`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <h5 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                                {dispName}
                              </h5>
                              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-snug">
                                {lv.designation} · ID: <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{formatNumber(lv.bankId)}</span>
                              </p>
                            </div>
                            <span
                              className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
                                isOl
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                  : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                              }`}
                            >
                              {getLeaveTypeShortLabel(lv.leaveType, lang)}
                            </span>
                          </div>

                          <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                            <div className="flex items-start gap-1.5">
                              <Building2 size={13} className="text-slate-400 shrink-0 mt-0.5" />
                              <span className="leading-snug">
                                <strong>{isEn ? 'Cell:' : 'সেল:'}</strong> {lv.cellName}
                              </span>
                            </div>
                            <div className="flex items-start gap-1.5">
                              <CalendarDays size={13} className="text-slate-400 shrink-0 mt-0.5" />
                              <span className="leading-snug">
                                <strong>{isEn ? 'Duration:' : 'সময়কাল:'}</strong>{' '}
                                {formatDisplayDate(lv.startDate)} {isEn ? 'to' : 'থেকে'} {formatDisplayDate(lv.endDate)}
                              </span>
                            </div>
                            {(lv.selectedDistrict || lv.leaveLocation) && (
                              <div className="flex items-start gap-1.5">
                                <MapPin size={13} className="text-slate-400 shrink-0 mt-0.5" />
                                <span className="leading-snug">
                                  <strong>{isEn ? 'Location:' : 'অবস্থান:'}</strong> {lv.selectedDistrict || lv.leaveLocation}
                                </span>
                              </div>
                            )}
                            {coveringName && (
                              <div className="flex items-start gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold bg-emerald-50/70 dark:bg-emerald-950/30 px-2.5 py-1.5 rounded-lg">
                                <UserCheck size={13} className="shrink-0 mt-0.5" />
                                <span className="leading-snug">
                                  {isEn ? 'Covering:' : 'দায়িত্বপ্রাপ্ত:'} {coveringName}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => onLoadLeavePreview(lv)}
                              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <Eye size={13} /> {isEn ? 'Preview' : 'প্রিভিউ'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditLeave(lv)}
                              className="px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary dark:text-sky-400 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <Edit2 size={13} /> {isEn ? 'Edit' : 'এডিট'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
