import { useState, useEffect, useRef } from 'react';
import logger from '@/lib/logger';
import { useToast } from '@/context/ToastContext';
import { mergePortalDutiesWithOrdersAndBills } from '@/lib/my-portal-duty-sync';
import { Holiday, MONTH_NAMES, DashboardDuty, DashboardEmployee } from '../types';
import {
  buildCalendarSlots,
  buildUpcomingHolidays,
  formatLocalDateIso,
  isWorkingDayOverride,
  mergeHolidaysWithDb,
  parseIsoDateLocal,
} from '../calendar-utils';

export function useDashboardData() {
  const { showToast } = useToast();

  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [employee, setEmployee] = useState<DashboardEmployee | null>(null);
  const [isEmployee, setIsEmployee] = useState(false);
  const [myDuties, setMyDuties] = useState<DashboardDuty[]>([]);

  const [showHolidayReminder, setShowHolidayReminder] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
      if (user.role === 'ADMIN') setIsAdmin(true);
    } catch {}
  }, []);

  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [formDutyType, setFormDutyType] = useState('LATE_SITTING');
  const [savingDuties, setSavingDuties] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);

  const [currentYear, setCurrentYear] = useState<number>(() => new Date().getFullYear());
  const [selectedYear, setSelectedYearState] = useState<number>(() => new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(() => new Date().getMonth());
  const hasManualYearChangeRef = useRef(false);

  const setSelectedYear = (year: number) => {
    hasManualYearChangeRef.current = true;
    setSelectedYearState(year);
  };

  const [activeChart, setActiveChart] = useState<'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT' | null>(null);
  const [cellWiseData, setCellWiseData] = useState<{ name: string; count: number }[]>([]);
  const [monthlyTrend, setMonthlyTrend] = useState<{ name: string; count: number }[]>([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [recentModules, setRecentModules] = useState<{ title: string; url: string }[]>([]);

  const loadRecentModules = () => {
    const stored = localStorage.getItem('recentModules');
    if (stored) {
      try {
        setRecentModules(JSON.parse(stored));
      } catch {
        setRecentModules([]);
      }
    } else {
      setRecentModules([]);
    }
  };

  useEffect(() => {
    let lastRaw: string | null = null;
    const syncRecentModules = (e?: Event) => {
      if (e && typeof StorageEvent !== 'undefined' && e instanceof StorageEvent) {
        if (e.key !== null && e.key !== 'recentModules') return;
      }
      const stored = localStorage.getItem('recentModules');
      if (stored === lastRaw && e) return;
      lastRaw = stored;
      loadRecentModules();
    };
    syncRecentModules();
    window.addEventListener('storage', syncRecentModules);
    return () => window.removeEventListener('storage', syncRecentModules);
  }, []);

  useEffect(() => {
    if (!activeChart) return;

    async function fetchChartData() {
      setChartLoading(true);
      try {
        const res = await fetch(`/api/duties?type=${activeChart}`);
        if (res.ok) {
          const list = await res.json();

          const cellsMap: Record<string, number> = {};
          const monthlyCounts = Array(12).fill(0);

          list.forEach((duty: { employee?: { cell?: { name?: string } }; date?: string }) => {
            const cellName = duty.employee?.cell?.name || 'অন্যান্য';
            cellsMap[cellName] = (cellsMap[cellName] || 0) + 1;

            if (duty.date) {
              const monthIndex = new Date(duty.date).getMonth();
              if (monthIndex >= 0 && monthIndex < 12) {
                monthlyCounts[monthIndex]++;
              }
            }
          });

          const cellData = Object.keys(cellsMap).map(name => ({
            name,
            count: cellsMap[name]
          })).sort((a, b) => b.count - a.count);

          const trendData = MONTH_NAMES.map((name, idx) => ({
            name: name.substring(0, 3),
            count: monthlyCounts[idx]
          }));

          setCellWiseData(cellData);
          setMonthlyTrend(trendData);
        }
      } catch (err) {
        logger.error('Analytics aggregation error:', err);
      } finally {
        setChartLoading(false);
      }
    }

    fetchChartData();
  }, [activeChart]);

  const refreshHolidays = async () => {
    try {
      const holidayRes = await fetch('/api/holidays', { cache: 'no-store' });
      const holidaysData = await holidayRes.json();
      setHolidays(Array.isArray(holidaysData) ? holidaysData : []);
    } catch (err) {
      logger.error('Error refreshing holidays:', err);
    }
  };

  useEffect(() => {
    async function loadStats() {
      try {
        await refreshHolidays();

        const portalRes = await fetch('/api/my-portal', { cache: 'no-store' });
        if (portalRes.ok) {
          const portalData = await portalRes.json();
          if (portalData.employee) {
            setEmployee(portalData.employee);
            setIsEmployee(true);
            const rawDuties = Array.isArray(portalData.duties) ? portalData.duties : [];
            const billsAndOrders = [
              ...(Array.isArray(portalData.bills) ? portalData.bills : []),
              ...(Array.isArray(portalData.officeOrders) ? portalData.officeOrders : []),
            ];
            const unified = mergePortalDutiesWithOrdersAndBills({
              primaryEmployeeId: portalData.employee.id,
              targets: [portalData.employee],
              dbDuties: rawDuties,
              officeOrders: billsAndOrders,
            });
            setMyDuties(unified as unknown as DashboardDuty[]);
          } else if (Array.isArray(portalData.duties)) {
            setMyDuties(portalData.duties);
          }
        }

        // Sync calendar year with live client clock in case static HTML came from an earlier year
        const now = new Date();
        const liveYear = now.getFullYear();
        setCurrentYear(liveYear);
        if (!hasManualYearChangeRef.current && liveYear !== selectedYear) {
          setSelectedYearState(liveYear);
          setSelectedMonth(now.getMonth());
        }
      } catch (err) {
        logger.error('Error fetching dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  const todayStr = formatLocalDateIso(new Date());
  const allHolidays = mergeHolidaysWithDb(holidays, selectedYear);
  const allYearHolidaysMerged = mergeHolidaysWithDb(holidays);
  const finalUpcomingHolidays = buildUpcomingHolidays(selectedYear, currentYear, todayStr, holidays, 12);
  const slots = buildCalendarSlots(selectedYear, selectedMonth, allHolidays, holidays);

  // Quick-select year buttons: always show 2026, currentYear, currentYear + 1 (plus any configured holiday years)
  const yearSet = new Set<number>([2026, currentYear, currentYear + 1]);
  holidays.forEach(h => {
    const parsedYear = parseInt(h.date.slice(0, 4), 10);
    if (!isNaN(parsedYear) && parsedYear >= 2026) {
      yearSet.add(parsedYear);
    }
  });
  const availableYears = Array.from(yearSet).sort((a, b) => a - b);

  const checkIsHolidayOrWeekend = (dateStr: string): boolean => {
    const foundSlot = slots.find(s => s.dateStr === dateStr);
    if (foundSlot) {
      return foundSlot.isHoliday || foundSlot.isWeekend;
    }
    const dateObj = parseIsoDateLocal(dateStr);
    const dayOfWeek = dateObj.getDay();
    let isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
    if (isWorkingDayOverride(dateStr, holidays)) {
      isWeekend = false;
    }
    const hol = allYearHolidaysMerged.some(h => h.date === dateStr);
    return isWeekend || hol;
  };

  useEffect(() => {
    if (selectedDates.length > 0) {
      const isLateSittingDisabled = selectedDates.some(date => checkIsHolidayOrWeekend(date));
      const isHolidayDisabled = selectedDates.some(date => !checkIsHolidayOrWeekend(date));

      setFormDutyType(prev => {
        if (prev === 'LATE_SITTING' && isLateSittingDisabled) {
          return isHolidayDisabled ? 'NIGHT_SHIFT' : 'HOLIDAY';
        }
        if (prev === 'HOLIDAY' && isHolidayDisabled) {
          return isLateSittingDisabled ? 'NIGHT_SHIFT' : 'LATE_SITTING';
        }
        return prev;
      });
    }
  }, [selectedDates]);

  const handleDateClick = (dateStr: string) => {
    if (!isEmployee) {
      showToast('দুঃখিত, এই সুবিধাটি শুধুমাত্র কর্মকর্তা অ্যাকাউন্টের জন্য প্রযোজ্য। আপনার অ্যাকাউন্টের সাথে কোনো কর্মকর্তা রেকর্ড যুক্ত নেই।', 'error');
      return;
    }
    setSelectedDates(prev => {
      if (prev.includes(dateStr)) {
        return [];
      } else {
        return [dateStr];
      }
    });
  };

  const handleSaveDutyForDate = async (dateStr: string, selectedOption: string) => {
    if (!employee) return;
    setSavingDuties(true);
    setEntryError(null);
    try {
      const existing = myDuties.filter(d => d.date === dateStr);
      const dutiesToDelete = existing
        .map(d => d.id)
        .filter((id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0);

      if (selectedOption === 'DELETE') {
        if (dutiesToDelete.length === 0) {
          throw new Error('এই ডিউটিটি ইতিমধ্যে সংরক্ষিত অফিস আদেশ বা বিল থেকে লোড হয়েছে; অনুগ্রহ করে অফিস আদেশ/বিল থেকে পরিবর্তন করুন।');
        }
        for (const dId of dutiesToDelete) {
          const res = await fetch(`/api/duties/${dId}`, { method: 'DELETE' });
          if (!res.ok) {
            const data = await res.json();
            throw new Error(data.message || 'ডিউটি মুছতে ব্যর্থ হয়েছে।');
          }
        }
        showToast('ডিউটি সফলভাবে মুছে ফেলা হয়েছে!', 'success');
      } else {
        let assignments: Array<{ employeeId: number; date: string; type: string }> = [];
        if (selectedOption === 'LATE_SITTING') {
          assignments = [{ employeeId: employee.id, date: dateStr, type: 'LATE_SITTING' }];
        } else if (selectedOption === 'NIGHT_SHIFT') {
          assignments = [{ employeeId: employee.id, date: dateStr, type: 'NIGHT_SHIFT' }];
        } else if (selectedOption === 'HOLIDAY') {
          assignments = [{ employeeId: employee.id, date: dateStr, type: 'HOLIDAY' }];
        } else if (selectedOption === 'BOTH') {
          assignments = [
            { employeeId: employee.id, date: dateStr, type: 'HOLIDAY' },
            { employeeId: employee.id, date: dateStr, type: 'NIGHT_SHIFT' }
          ];
        }

        const res = await fetch('/api/duties', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assignments,
            dutiesToDelete: dutiesToDelete.length > 0 ? dutiesToDelete : undefined
          })
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'ডিউটি এন্ট্রি করা সম্ভব হয়নি।');
        }
        showToast('ডিউটি সফলভাবে সংরক্ষণ করা হয়েছে!', 'success');
      }

      setSelectedDates([]);
      setEntryError(null);

      const portalRes = await fetch('/api/my-portal', { cache: 'no-store' });
      if (portalRes.ok) {
        const portalData = await portalRes.json();
        if (portalData.employee) {
          const rawDuties = Array.isArray(portalData.duties) ? portalData.duties : [];
          const billsAndOrders = [
            ...(Array.isArray(portalData.bills) ? portalData.bills : []),
            ...(Array.isArray(portalData.officeOrders) ? portalData.officeOrders : []),
          ];
          const unified = mergePortalDutiesWithOrdersAndBills({
            primaryEmployeeId: portalData.employee.id,
            targets: [portalData.employee],
            dbDuties: rawDuties,
            officeOrders: billsAndOrders,
          });
          setMyDuties(unified as unknown as DashboardDuty[]);
        } else if (Array.isArray(portalData.duties)) {
          setMyDuties(portalData.duties);
        }
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'ডিউটি সংরক্ষণে সমস্যা হয়েছে';
      setEntryError(errorMsg);
      showToast(errorMsg, 'error');
      throw err;
    } finally {
      setSavingDuties(false);
    }
  };

  // Filter holidays of the active year & month
  const selectedMonthHolidays = allHolidays.filter(h => {
    const parts = h.date.split('-');
    return parseInt(parts[0], 10) === selectedYear && parseInt(parts[1], 10) === (selectedMonth + 1);
  });

  return {
    holidays,
    loading,
    employee,
    isEmployee,
    myDuties,
    showHolidayReminder,
    setShowHolidayReminder,
    isAdmin,
    selectedDates,
    setSelectedDates,
    formDutyType,
    setFormDutyType,
    savingDuties,
    entryError,
    currentYear,
    selectedYear,
    setSelectedYear,
    availableYears,
    selectedMonth,
    setSelectedMonth,
    activeChart,
    setActiveChart,
    cellWiseData,
    monthlyTrend,
    chartLoading,
    recentModules,
    allHolidays,
    finalUpcomingHolidays,
    slots,
    todayStr,
    checkIsHolidayOrWeekend,
    handleDateClick,
    handleSaveDutyForDate,
    refreshHolidays,
    selectedMonthHolidays
  };
}
