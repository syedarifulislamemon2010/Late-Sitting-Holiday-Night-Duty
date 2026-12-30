'use client';

import { useState, useEffect, useRef } from 'react';
import logger from '@/lib/logger';
import { 
  isNonWorkingDay as libIsNonWorkingDay, 
  getSucceedingContiguousHolidaysCount as libGetSucceedingContiguousHolidaysCount, 
  getCalculatedLeaveDetails as libGetCalculatedLeaveDetails 
} from '@/lib/leave-calculator';
import { sortEmployeesBySeniority } from '@/lib/seniority';
import { Employee, Cell, UserSession, Leave, Holiday, LeaveCategory, LeaveTypeValue } from '../types';
import {
  getLeaveCategoryFromType,
  isOrdinaryLeaveType,
  isPostFactoLeaveType,
  mapLeaveTypeToCategory
} from '@/constants/leave';
import { toBanglaDigits } from '@/lib/bengali-converter';
import { useLatestRequest } from '@/hooks/useLatestRequest';

export const cleanDesignationForLeave = (desig: string): string => {
  if (!desig) return '';
  return desig.replace(/\s*\([^)]*\)/g, '').trim();
};

const resolveAutoLeaveType = (
  category: LeaveCategory | '',
  dateStr: string,
  district: string,
  todayStr: string
): LeaveTypeValue => {
  const isOrdinary = category === 'OL';
  if (dateStr < todayStr) {
    return isOrdinary ? 'ORDINARY_POST_FACTO' : 'POST_FACTO';
  }
  if (district === 'ঢাকা' || !district) {
    return isOrdinary ? 'ORDINARY' : 'CASUAL';
  }
  return isOrdinary ? 'ORDINARY_STATION_LEAVE' : 'STATION_LEAVE';
};

export function useLeaveData(currentUser: UserSession | null) {
  const { createRequest, isLatest } = useLatestRequest();
  const [matchedEmp, setMatchedEmp] = useState<Employee | null>(null);
  const [selectedApplicantEmp, setSelectedApplicantEmp] = useState<Employee | null>(null);
  const [isProfileUnresolved, setIsProfileUnresolved] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [cells, setCells] = useState<Cell[]>([]);
  const [dbHolidays, setDbHolidays] = useState<Holiday[]>([]);
  const [selectedCellId, setSelectedCellId] = useState<number | ''>('');
  const [hasSyncedProfile, setHasSyncedProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showValidationErrors, setShowValidationErrors] = useState(false);

  // Leave Form States
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [durationMode, setDurationMode] = useState<'SINGLE' | 'MULTIPLE'>('SINGLE');
  const [applicationDate, setApplicationDate] = useState('');
  
  // Custom applicant details
  const [applicantName, setApplicantName] = useState('');
  const [designation, setDesignation] = useState('');
  const [bankId, setBankId] = useState('');
  const [fileNo, setFileNo] = useState('');
  const [cellName, setCellName] = useState('অনলাইন ব্যাংকিং ডিপার্টমেন্ট');
  const [leaveLocation, setLeaveLocation] = useState('ঢাকা');
  const [mobileNo, setMobileNo] = useState('');

  // Leave Archive & CRUD States
  const [leaveCategory, setLeaveCategory] = useState<LeaveCategory | ''>('');
  const leaveCategoryRef = useRef<LeaveCategory | ''>('');
  useEffect(() => {
    leaveCategoryRef.current = leaveCategory;
  }, [leaveCategory]);
  const [leaveType, setLeaveType] = useState<LeaveTypeValue | ''>('');
  const [ordinaryWarningModal, setOrdinaryWarningModal] = useState<{ isOpen: boolean }>({ isOpen: false });
  const skipAutoDetermineRef = useRef(false);
  const [activeTab, setActiveTab] = useState<'NEW' | 'ARCHIVE' | 'CALENDAR'>('NEW');
  const [archivedLeaves, setArchivedLeaves] = useState<Leave[]>([]);
  const [latestLeave, setLatestLeave] = useState<Leave | null>(null);
  const lastLoadedBankIdRef = useRef('');
  const [editingLeaveId, setEditingLeaveId] = useState<number | null>(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    isOpen: boolean;
    leaveId: number | null;
    isLoading: boolean;
  }>({
    isOpen: false,
    leaveId: null,
    isLoading: false
  });

  // Stayed Location State (District)
  const [selectedDistrict, setSelectedDistrict] = useState('');

  // Duty delegate officer
  const [delegateId, setDelegateId] = useState<string>('');
  
  // Leaves Table Balance Sheet States
  const [isAutoBalance, setIsAutoBalance] = useState(true);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [casualTotal, setCasualTotal] = useState<number | string>(20);
  const [casualUsed, setCasualUsed] = useState<number | string>(0);
  const [ordinaryTotal, setOrdinaryTotal] = useState<number | string>(0);
  const [ordinaryUsed, setOrdinaryUsed] = useState<number | string>(0);
  const [specialTotal, setSpecialTotal] = useState<number | string>(0);
  const [specialUsed, setSpecialUsed] = useState<number | string>(0);

  // Track if the user has manually edited any balance fields in the form
  const userEditedBalanceRef = useRef<{
    casual: boolean;
    ordinary: boolean;
    special: boolean;
  }>({
    casual: false,
    ordinary: false,
    special: false,
  });

  const setCasualTotalManual = (val: number | string) => {
    userEditedBalanceRef.current.casual = true;
    setCasualTotal(val);
  };
  const setCasualUsedManual = (val: number | string) => {
    userEditedBalanceRef.current.casual = true;
    setCasualUsed(val);
  };
  const setOrdinaryTotalManual = (val: number | string) => {
    userEditedBalanceRef.current.ordinary = true;
    setOrdinaryTotal(val);
  };
  const setOrdinaryUsedManual = (val: number | string) => {
    userEditedBalanceRef.current.ordinary = true;
    setOrdinaryUsed(val);
  };
  const setSpecialTotalManual = (val: number | string) => {
    userEditedBalanceRef.current.special = true;
    setSpecialTotal(val);
  };
  const setSpecialUsedManual = (val: number | string) => {
    userEditedBalanceRef.current.special = true;
    setSpecialUsed(val);
  };

  // Fetch all archived leaves for the current officer
  const fetchArchivedLeaves = async (targetBankId?: string) => {
    const { requestId, signal } = createRequest();
    try {
      let url = '/api/leaves';
      if (targetBankId) {
        url += `?bankId=${encodeURIComponent(targetBankId)}`;
      }
      const res = await fetch(url, { signal });
      if (res.ok) {
        const data = await res.json();
        if (!isLatest(requestId)) return;
        setArchivedLeaves(data);
        if (data.length > 0) {
          setLatestLeave(data[0]);
        } else {
          setLatestLeave(null);
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      if (!isLatest(requestId)) return;
      logger.error('Error fetching archived leaves:', err);
    }
  };

  // Load archive on user/applicant change
  useEffect(() => {
    if (currentUser) {
      const activeBankId = selectedApplicantEmp?.bankId || (currentUser.role === 'ADMIN' ? '' : currentUser.username);
      let active = true;
      const getLeavesOnMount = async () => {
        try {
          let url = '/api/leaves';
          if (activeBankId) {
            url += `?bankId=${encodeURIComponent(activeBankId)}`;
          }
          const res = await fetch(url);
          if (res.ok && active) {
            const data = await res.json();
            setArchivedLeaves(data);
            if (data.length > 0) {
              setLatestLeave(data[0]);
            } else {
              setLatestLeave(null);
            }
          }
        } catch (err) {
          logger.error('Error fetching archived leaves:', err);
        }
      };
      getLeavesOnMount();
      return () => {
        active = false;
      };
    }
  }, [currentUser, selectedApplicantEmp]);

  // Initialize application date to today
  useEffect(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const date = String(today.getDate()).padStart(2, '0');
    const formatted = `${year}-${month}-${date}`;
    const timer = setTimeout(() => {
      setApplicationDate(formatted);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Fetch initial data (employees, holidays & cells)
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [empsRes, holidaysRes, cellsRes] = await Promise.all([
          fetch('/api/employees'),
          fetch('/api/holidays'),
          fetch('/api/cells')
        ]);

        if (empsRes.ok) {
          const empsData = await empsRes.json();
          setEmployees(Array.isArray(empsData) ? empsData : []);
        }

        if (holidaysRes.ok) {
          const holData = await holidaysRes.json();
          setDbHolidays(Array.isArray(holData) ? holData : []);
        }

        if (cellsRes.ok) {
          const cellsData = await cellsRes.json();
          setCells(Array.isArray(cellsData) ? cellsData : []);
        }
      } catch (err) {
        logger.error('Error fetching initial static leave data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Sync state once currentUser, employees and cells are loaded
  useEffect(() => {
    if (!currentUser || employees.length === 0 || hasSyncedProfile) return;

    let initialBankId = '';
    if (currentUser.role === 'ADMIN') {
      const firstNonAdminEmp = employees.find((e: Employee) => 
        e.bankId?.trim().toLowerCase() !== currentUser.username?.trim().toLowerCase()
      ) || employees[0];
      
      if (firstNonAdminEmp) {
        setSelectedApplicantEmp(firstNonAdminEmp);
        setSelectedCellId(firstNonAdminEmp.cellId);
        setApplicantName((firstNonAdminEmp.name || '').replace(/^জনাব\s+/, ''));
        setDesignation(cleanDesignationForLeave(firstNonAdminEmp.designation));
        setBankId(firstNonAdminEmp.bankId || '');
        setFileNo(firstNonAdminEmp.fileNoBn || firstNonAdminEmp.fileNo || '');
        setMobileNo(firstNonAdminEmp.mobile || '');
        if (firstNonAdminEmp.cell && firstNonAdminEmp.cell.name) {
          setCellName(firstNonAdminEmp.cell.name);
        }
        initialBankId = firstNonAdminEmp.bankId || '';
        setHasSyncedProfile(true);
      }
    } else {
      setApplicantName((currentUser.name || '').replace(/^জনাব\s+/, ''));
      setBankId(currentUser.username || '');
      initialBankId = currentUser.username || '';
      
      const foundEmp = employees.find((e: Employee) => 
        e.bankId && e.bankId.trim().toLowerCase() === currentUser.username?.trim().toLowerCase()
      );
      if (foundEmp) {
        setMatchedEmp(foundEmp);
        setSelectedApplicantEmp(foundEmp);
        setSelectedCellId(foundEmp.cellId);
        setApplicantName((foundEmp.name || '').replace(/^জনাব\s+/, ''));
        setDesignation(cleanDesignationForLeave(foundEmp.designation));
        if (foundEmp.fileNoBn || foundEmp.fileNo) {
          setFileNo(foundEmp.fileNoBn || foundEmp.fileNo || '');
        }
        setMobileNo(foundEmp.mobile || '');
        if (foundEmp.cell && foundEmp.cell.name) {
          setCellName(foundEmp.cell.name);
        }
        initialBankId = foundEmp.bankId || currentUser.username || '';
        setHasSyncedProfile(true);
      } else {
        setIsProfileUnresolved(true);
        fetch('/api/leaves/log-resolve-failed', { method: 'POST' }).catch(err => logger.error(err));
      }
    }

    if (initialBankId) {
      fetchArchivedLeaves(initialBankId);
    }
  }, [currentUser, employees, hasSyncedProfile]);

  const parsedStartYear = startDate ? parseInt(startDate.slice(0, 4), 10) : NaN;
  const parsedAppYear = applicationDate ? parseInt(applicationDate.slice(0, 4), 10) : NaN;
  const targetLeaveYear =
    !Number.isNaN(parsedStartYear) && parsedStartYear >= 2000
      ? parsedStartYear
      : !Number.isNaN(parsedAppYear) && parsedAppYear >= 2000
        ? parsedAppYear
        : new Date().getFullYear();

  const lastTargetYearRef = useRef<number>(targetLeaveYear);

  // Prepopulate balance sheet editor when active employee or target year changes
  useEffect(() => {
    if (!editingLeaveId) {
      const activeBankId = selectedApplicantEmp?.bankId || '';
      const balanceKey = `${activeBankId}:${targetLeaveYear}`;
      if (lastTargetYearRef.current !== targetLeaveYear) {
        lastTargetYearRef.current = targetLeaveYear;
        if (leaveCategory !== 'OL') {
          userEditedBalanceRef.current.casual = false;
        }
      }
      if (balanceKey !== lastLoadedBankIdRef.current) {
        const isSameYearLeave = Boolean(
          latestLeave?.startDate && latestLeave.startDate.startsWith(String(targetLeaveYear))
        );
        if (latestLeave) {
          if (!userEditedBalanceRef.current.casual) {
            setCasualTotal(isSameYearLeave ? (latestLeave.casualTotal ?? 20) : 20);
            setCasualUsed(isSameYearLeave ? (latestLeave.casualUsed ?? 0) : 0);
          }
          setOrdinaryTotal(latestLeave.ordinaryTotal ?? 0);
          setOrdinaryUsed(latestLeave.ordinaryUsed ?? 0);
          setSpecialTotal(latestLeave.specialTotal ?? 0);
          setSpecialUsed(latestLeave.specialUsed ?? 0);
        } else {
          if (!userEditedBalanceRef.current.casual) {
            setCasualTotal(20);
            setCasualUsed(0);
          }
          setOrdinaryTotal(0);
          setOrdinaryUsed(0);
          setSpecialTotal(0);
          setSpecialUsed(0);
        }
        lastLoadedBankIdRef.current = balanceKey;
        userEditedBalanceRef.current = { casual: false, ordinary: false, special: false };
      }
    }
  }, [latestLeave, editingLeaveId, selectedApplicantEmp, targetLeaveYear, leaveCategory]);

  useEffect(() => {
    if (!isAutoBalance || !bankId || editingLeaveId) return;
    let cancelled = false;
    const fetchBalance = async () => {
      setBalanceLoading(true);
      try {
        const res = await fetch(`/api/leaves/balance?bankId=${encodeURIComponent(bankId)}&year=${targetLeaveYear}`);
        if (res.ok && !cancelled) {
          const data = await res.json();
          const cUsed = data.casualUsed ?? data.casual?.used;
          const cTotal = data.casualTotal ?? data.casual?.total;
          const oUsed = data.ordinaryUsed ?? data.ordinary?.used;
          const oTotal = data.ordinaryTotal ?? data.ordinary?.total;
          const sUsed = data.specialUsed ?? data.special?.used;
          const sTotal = data.specialTotal ?? data.special?.total;

          // Only update fields that the user has not manually edited in the form
          if (!userEditedBalanceRef.current.casual) {
            if (cTotal !== undefined) setCasualTotal(cTotal);
            if (cUsed !== undefined) setCasualUsed(cUsed);
          }
          if (!userEditedBalanceRef.current.ordinary) {
            if (oTotal !== undefined) setOrdinaryTotal(oTotal);
            if (oUsed !== undefined) setOrdinaryUsed(oUsed);
          }
          if (!userEditedBalanceRef.current.special) {
            if (sTotal !== undefined) setSpecialTotal(sTotal);
            if (sUsed !== undefined) setSpecialUsed(sUsed);
          }
        }
      } catch { /* silent */ }
      if (!cancelled) {
        setBalanceLoading(false);
      }
    };
    fetchBalance();
    return () => {
      cancelled = true;
    };
  }, [bankId, isAutoBalance, targetLeaveYear, editingLeaveId]);

  // Date Check logic: public holiday or weekend
  const isNonWorkingDay = (dateStr: string): boolean => {
    return libIsNonWorkingDay(dateStr, dbHolidays);
  };

  const getSucceedingContiguousHolidaysCount = (startDateStr: string): number => {
    return libGetSucceedingContiguousHolidaysCount(startDateStr, dbHolidays);
  };

  const getCalculatedLeaveDetails = () => {
    return libGetCalculatedLeaveDetails(startDate, endDate, dbHolidays);
  };

  const leaveDetails = getCalculatedLeaveDetails();

  const todayVal = new Date();
  const getLocalDateStr = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const date = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${date}`;
  };

  const todayStr = getLocalDateStr(todayVal);
  const tomorrowVal = new Date(todayVal);
  tomorrowVal.setDate(tomorrowVal.getDate() + 1);
  const tomorrowStr = getLocalDateStr(tomorrowVal);

  const yesterdayVal = new Date(todayVal);
  yesterdayVal.setDate(yesterdayVal.getDate() - 1);
  const yesterdayStr = getLocalDateStr(yesterdayVal);

  const parsedCasualTotal = parseInt(String(casualTotal ?? ''), 10);
  const casualTotalNum = isNaN(parsedCasualTotal) ? 20 : Math.max(0, parsedCasualTotal);
  const parsedCasualUsed = parseInt(String(casualUsed ?? ''), 10);
  const casualUsedNum = isNaN(parsedCasualUsed) ? 0 : Math.max(0, parsedCasualUsed);
  const casualRemainingNum = Math.max(0, casualTotalNum - casualUsedNum);

  const dateLimits = {
    min: (leaveType && !isPostFactoLeaveType(leaveType)) ? tomorrowStr : undefined,
    max: isPostFactoLeaveType(leaveType) ? yesterdayStr : undefined
  };

  // Automatically determine leave type based on dates and location
  useEffect(() => {
    if (!startDate) return;
    if (skipAutoDetermineRef.current) {
      skipAutoDetermineRef.current = false;
      return;
    }

    const currentCat = leaveCategoryRef.current;
    const effectiveCategory: LeaveCategory = currentCat === 'OL' ? 'OL' : 'CL';
    if (!currentCat) {
      setLeaveCategory(effectiveCategory);
    }
    setLeaveType(resolveAutoLeaveType(effectiveCategory, startDate, selectedDistrict, todayStr));
  }, [startDate, selectedDistrict, todayStr]);

  const handleLeaveCategoryChange = (newCategory: LeaveCategory | '') => {
    if (newCategory === '') {
      setLeaveCategory('');
      setLeaveType('');
      return;
    }

    if (newCategory === 'OL') {
      // Show warning modal to confirm casual leave quota (20/20) is exhausted before showing ordinary leave options
      setOrdinaryWarningModal({ isOpen: true });
      return;
    }

    // Switching to Casual Leave (CL)
    setLeaveCategory('CL');
    setShowValidationErrors(false);
    if (leaveType) {
      setLeaveType(mapLeaveTypeToCategory(leaveType, 'CL'));
    } else if (startDate) {
      setLeaveType(resolveAutoLeaveType('CL', startDate, selectedDistrict, todayStr));
    }
  };

  const handleConfirmOrdinaryLeave = () => {
    setOrdinaryWarningModal({ isOpen: false });
    setLeaveCategory('OL');
    setShowValidationErrors(false);

    // Ensure casual leave balance reflects 20/20 used (0 remaining)
    if (casualUsedNum < casualTotalNum) {
      setCasualUsedManual(casualTotalNum);
    }

    if (leaveType) {
      setLeaveType(mapLeaveTypeToCategory(leaveType, 'OL'));
    } else if (startDate) {
      setLeaveType(resolveAutoLeaveType('OL', startDate, selectedDistrict, todayStr));
    }
  };

  const handleCancelOrdinaryLeave = () => {
    setOrdinaryWarningModal({ isOpen: false });
    setLeaveCategory('CL');
    setShowValidationErrors(false);

    if (leaveType) {
      setLeaveType(mapLeaveTypeToCategory(leaveType, 'CL'));
    } else if (startDate) {
      setLeaveType(resolveAutoLeaveType('CL', startDate, selectedDistrict, todayStr));
    }
  };

  const handleLeaveTypeChange = (newType: LeaveTypeValue | '') => {
    setLeaveType(newType);
    if (newType) {
      setShowValidationErrors(false);
      setLeaveCategory(getLeaveCategoryFromType(newType));
      if (!isPostFactoLeaveType(newType)) {
        if (startDate && startDate < tomorrowStr) {
          setStartDate('');
          setEndDate('');
        }
      } else {
        if (startDate && startDate > yesterdayStr) {
          setStartDate('');
          setEndDate('');
        }
      }
    }
  };

  const isSingleDay = Boolean(startDate && endDate && startDate === endDate);

  // Dropdown Validation Logic
  const getDropdownValidation = () => {
    const missing = [];
    if (currentUser?.role === 'ADMIN' && !selectedApplicantEmp) {
      missing.push('আবেদনকারী কর্মকর্তা');
    }
    if (!selectedDistrict) {
      missing.push('ছুটিতে থাকাকালীন অবস্থান (জেলা)');
    }
    if (!leaveCategory) {
      missing.push('ছুটির ধরণ');
    } else if (!leaveType) {
      missing.push('ছুটির উপ-ধরণ');
    }
    if (!delegateId) {
      missing.push('দায়িত্ব পালনকারী কর্মকর্তা');
    }

    if (missing.length > 0) {
      return {
        isValid: false,
        message: `অনুগ্রহ করে নিচের ফিল্ডগুলো নির্বাচন করুন: ${missing.join(', ')}`
      };
    }

    if (isOrdinaryLeaveType(leaveType) && casualRemainingNum > 0) {
      return {
        isValid: false,
        message: `সাধারণ ছুটি নেওয়ার জন্য নৈমিত্তিক ছুটির কোটা শেষ (প্রাপ্তব্য ${toBanglaDigits(casualTotalNum)}, ভোগকৃত ${toBanglaDigits(casualTotalNum)}, অবশিষ্ট ০) হতে হবে।`
      };
    }

    return { isValid: true, message: '' };
  };

  // Handle Save / Update to Archive
  const handleSaveToArchive = async (autoSwitchTab: boolean = true) => {
    if (!startDate || !endDate) {
      setErrorMsg('অনুগ্রহ করে ছুটির শুরুর এবং শেষের তারিখ নির্বাচন করুন।');
      setTimeout(() => setErrorMsg(''), 4000);
      return false;
    }

    const valResult = getDropdownValidation();
    if (!valResult.isValid) {
      setShowValidationErrors(true);
      setErrorMsg(valResult.message);
      setTimeout(() => setErrorMsg(''), 4000);
      return false;
    }

    const finalCasualUsed = casualUsedNum;

    const payload = {
      leaveType,
      startDate,
      endDate,
      applicationDate,
      applicantName,
      designation,
      bankId,
      fileNo,
      cellName,
      leaveLocation,
      mobileNo,
      selectedDistrict,
      delegateId,
      casualTotal: parseInt(String(casualTotal || 0), 10) || 0,
      casualUsed: finalCasualUsed,
      ordinaryTotal: parseInt(String(ordinaryTotal || 0), 10) || 0,
      ordinaryUsed: parseInt(String(ordinaryUsed || 0), 10) || 0,
      specialTotal: parseInt(String(specialTotal || 0), 10) || 0,
      specialUsed: parseInt(String(specialUsed || 0), 10) || 0
    };

    try {
      let res;
      if (editingLeaveId) {
        res = await fetch(`/api/leaves/${editingLeaveId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch('/api/leaves', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (res.ok) {
        await res.json();
        setSuccessMsg(editingLeaveId ? 'আবেদনটি সফলভাবে আপডেট করা হয়েছে।' : 'আবেদনটি সফলভাবে আর্কাইভে সংরক্ষণ করা হয়েছে।');
        setErrorMsg('');
        
        if (editingLeaveId) {
          setEditingLeaveId(null);
        }
        
        const activeBankId = selectedApplicantEmp?.bankId || (currentUser?.role === 'ADMIN' ? '' : currentUser?.username);
        await fetchArchivedLeaves(activeBankId);

        try {
          const empsRes = await fetch('/api/employees');
          if (empsRes.ok) {
            const empsData = await empsRes.json();
            const empsArray = Array.isArray(empsData) ? empsData : [];
            setEmployees(empsArray);
            
            if (selectedApplicantEmp?.bankId) {
              const updatedApplicant = empsArray.find((emp: { bankId?: string | null }) => emp.bankId === selectedApplicantEmp.bankId);
              if (updatedApplicant) {
                setSelectedApplicantEmp(updatedApplicant);
              }
            }
          }
        } catch (empsErr) {
          logger.error('Error refreshing employees list after leave save:', empsErr);
        }
        
        if (autoSwitchTab) {
          setActiveTab('ARCHIVE');
        }
        setTimeout(() => setSuccessMsg(''), 5000);
        return true;
      } else {
        const errData = await res.json();
        let displayError = errData.message || errData.error || 'আর্কাইভে সংরক্ষণ করতে সমস্যা হয়েছে।';
        if (errData.details) {
          const detailMsgs = Object.entries(errData.details)
            .map(([field, msg]) => `${field}: ${msg}`)
            .join(', ');
          displayError = `ভ্যালিডেশন এরর (${detailMsgs})`;
        }
        setErrorMsg(displayError);
        setTimeout(() => setErrorMsg(''), 5000);
        return false;
      }
    } catch (err) {
      logger.error('Error saving leave application:', err);
      setErrorMsg('একটি নেটওয়ার্ক সমস্যা হয়েছে।');
      setTimeout(() => setErrorMsg(''), 4000);
      return false;
    }
  };

  const handleEditLeave = (leave: Leave) => {
    skipAutoDetermineRef.current = true;
    setEditingLeaveId(leave.id);
    setLeaveCategory(getLeaveCategoryFromType(leave.leaveType));
    setLeaveType(leave.leaveType);
    setStartDate(leave.startDate);
    setEndDate(leave.endDate);
    setDurationMode(leave.startDate === leave.endDate ? 'SINGLE' : 'MULTIPLE');
    setApplicationDate(leave.applicationDate);
    setApplicantName(leave.applicantName);
    setDesignation(cleanDesignationForLeave(leave.designation));
    setBankId(leave.bankId);
    setFileNo(leave.fileNo || '');
    setCellName(leave.cellName);
    setLeaveLocation(leave.leaveLocation);
    setMobileNo(leave.mobileNo);
    setSelectedDistrict(leave.selectedDistrict || '');
    setDelegateId(leave.delegateId || '');
    
    setCasualTotal(leave.casualTotal);
    setCasualUsed(leave.casualUsed);
    setOrdinaryTotal(leave.ordinaryTotal);
    setOrdinaryUsed(leave.ordinaryUsed);
    setSpecialTotal(leave.specialTotal);
    setSpecialUsed(leave.specialUsed);

    userEditedBalanceRef.current = { casual: true, ordinary: true, special: true };

    setActiveTab('NEW');
    setSuccessMsg('আর্কাইভের তথ্য এডিটর ফর্মে লোড করা হয়েছে। পরিবর্তন করে আপডেট করুন।');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleLoadLeavePreview = (leave: Leave) => {
    skipAutoDetermineRef.current = true;
    setLeaveCategory(getLeaveCategoryFromType(leave.leaveType));
    setLeaveType(leave.leaveType);
    setStartDate(leave.startDate);
    setEndDate(leave.endDate);
    setDurationMode(leave.startDate === leave.endDate ? 'SINGLE' : 'MULTIPLE');
    setApplicationDate(leave.applicationDate);
    setApplicantName(leave.applicantName);
    setDesignation(cleanDesignationForLeave(leave.designation));
    setBankId(leave.bankId);
    setFileNo(leave.fileNo || '');
    setCellName(leave.cellName);
    setLeaveLocation(leave.leaveLocation);
    setMobileNo(leave.mobileNo);
    setSelectedDistrict(leave.selectedDistrict || '');
    setDelegateId(leave.delegateId || '');
    
    setCasualTotal(leave.casualTotal);
    setCasualUsed(leave.casualUsed);
    setOrdinaryTotal(leave.ordinaryTotal);
    setOrdinaryUsed(leave.ordinaryUsed);
    setSpecialTotal(leave.specialTotal);
    setSpecialUsed(leave.specialUsed);
    
    userEditedBalanceRef.current = { casual: true, ordinary: true, special: true };

    setEditingLeaveId(null);
    setSuccessMsg('আবেদনের তথ্য প্রিন্ট প্রিভিউতে লোড করা হয়েছে।');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleDeleteLeave = (leaveId: number) => {
    setDeleteConfirmModal({
      isOpen: true,
      leaveId,
      isLoading: false
    });
  };

  const executeDeleteLeave = async () => {
    const leaveId = deleteConfirmModal.leaveId;
    if (!leaveId) return;

    try {
      setDeleteConfirmModal(prev => ({ ...prev, isLoading: true }));
      const res = await fetch(`/api/leaves/${leaveId}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        setSuccessMsg('আবেদনটি সফলভাবে ডিলিট করা হয়েছে।');
        setErrorMsg('');
        
        if (editingLeaveId === leaveId) {
          setEditingLeaveId(null);
        }

        const activeBankId = selectedApplicantEmp?.bankId || (currentUser?.role === 'ADMIN' ? '' : currentUser?.username);
        await fetchArchivedLeaves(activeBankId);

        setTimeout(() => setSuccessMsg(''), 4500);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.error || 'ডিলিট করতে সমস্যা হয়েছে।');
        setTimeout(() => setErrorMsg(''), 4000);
      }
    } catch (err) {
      logger.error('Error deleting leave application:', err);
      setErrorMsg('একটি নেটওয়ার্ক সমস্যা হয়েছে।');
      setTimeout(() => setErrorMsg(''), 4000);
    } finally {
      setDeleteConfirmModal({ isOpen: false, leaveId: null, isLoading: false });
    }
  };

  const handleCancelEdit = () => {
    setEditingLeaveId(null);
    setSuccessMsg('এডিটিং বাতিল করা হয়েছে।');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const eligibleCoveringOfficers = sortEmployeesBySeniority(
    employees.filter((emp: Employee) => {
      const activeEmp = selectedApplicantEmp || matchedEmp;
      if (!activeEmp) return true;
      return emp.cellId === activeEmp.cellId && emp.id !== activeEmp.id;
    })
  );

  return {
    matchedEmp,
    setMatchedEmp,
    selectedApplicantEmp,
    setSelectedApplicantEmp,
    isProfileUnresolved,
    employees,
    cells,
    dbHolidays,
    selectedCellId,
    setSelectedCellId,
    loading,
    showValidationErrors,
    setShowValidationErrors,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    durationMode,
    setDurationMode,
    applicationDate,
    setApplicationDate,
    applicantName,
    setApplicantName,
    designation,
    setDesignation,
    bankId,
    setBankId,
    fileNo,
    setFileNo,
    cellName,
    setCellName,
    leaveLocation,
    setLeaveLocation,
    mobileNo,
    setMobileNo,
    leaveCategory,
    setLeaveCategory,
    leaveType,
    setLeaveType,
    ordinaryWarningModal,
    handleLeaveCategoryChange,
    handleConfirmOrdinaryLeave,
    handleCancelOrdinaryLeave,
    handleLeaveTypeChange,
    casualTotalNum,
    casualUsedNum,
    casualRemainingNum,
    activeTab,
    setActiveTab,
    archivedLeaves,
    latestLeave,
    editingLeaveId,
    successMsg,
    setSuccessMsg,
    errorMsg,
    setErrorMsg,
    deleteConfirmModal,
    setDeleteConfirmModal,
    selectedDistrict,
    setSelectedDistrict,
    delegateId,
    setDelegateId,
    isAutoBalance,
    setIsAutoBalance,
    balanceLoading,
    casualTotal,
    setCasualTotal: setCasualTotalManual,
    casualUsed,
    setCasualUsed: setCasualUsedManual,
    ordinaryTotal,
    setOrdinaryTotal: setOrdinaryTotalManual,
    ordinaryUsed,
    setOrdinaryUsed: setOrdinaryUsedManual,
    specialTotal,
    setSpecialTotal: setSpecialTotalManual,
    specialUsed,
    setSpecialUsed: setSpecialUsedManual,
    eligibleCoveringOfficers,
    leaveDetails,
    isSingleDay,
    dateLimits,
    todayStr,
    fetchArchivedLeaves,
    isNonWorkingDay,
    getSucceedingContiguousHolidaysCount,
    handleSaveToArchive,
    handleEditLeave,
    handleLoadLeavePreview,
    handleDeleteLeave,
    executeDeleteLeave,
    handleCancelEdit,
    getDropdownValidation,
  };
}
