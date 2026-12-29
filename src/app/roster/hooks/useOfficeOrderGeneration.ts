'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import logger from '@/lib/logger';
import { sortEmployeesBySeniority } from '@/lib/seniority';
import { toBanglaDigits } from '@/lib/bengali-converter';
import {
  buildOfficeOrderPdfPayload,
  buildSaveOrderPayload,
  getCategoryAllowanceRates,
  loadArchivedOrderEditBundle,
  reconstructPreviewDutiesFromOrder,
  syncAssociatedBillForOrder,
} from '../utils/officeOrderArchiveHelpers';
import { 
  Duty, 
  Employee, 
  Cell, 
  Executive, 
  Holiday, 
  OfficeOrder, 
  getNormalizedRef, 
  isNameMatchingRef, 
  getDefaultDescription,
  LATE_SITTING_TEMPLATE,
  NIGHT_SHIFT_TEMPLATE,
  HOLIDAY_TEMPLATE,
  calculateOrderDate,
  getShortDesignation
} from '../types';

interface UseOfficeOrderGenerationProps {
  duties: Duty[];
  setDuties: React.Dispatch<React.SetStateAction<Duty[]>>;
  employees: Employee[];
  setEmployees: React.Dispatch<React.SetStateAction<Employee[]>>;
  cells: Cell[];
  setCells: React.Dispatch<React.SetStateAction<Cell[]>>;
  executives: Executive[];
  holidays: Holiday[];
  officeOrders: OfficeOrder[];
  loadDuties: () => Promise<void>;
  loadOfficeOrders: () => Promise<void>;
  selectedCell: string;
  setSelectedCell: (val: string) => void;
  selectedMonths: string[];
  setSelectedMonths: React.Dispatch<React.SetStateAction<string[]>>;
  setOpt1CellId: (val: string) => void;
  opt1Assignments: Record<number, string[]>;
  setOpt1Assignments: React.Dispatch<React.SetStateAction<Record<number, string[]>>>;
  assignmentForm: {
    selectedEmployeeIds: number[];
    type: 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT' | '';
    date: string;
    description: string;
  };
  setAssignmentForm?: React.Dispatch<React.SetStateAction<{
    selectedEmployeeIds: number[];
    type: 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT' | '';
    date: string;
    description: string;
  }>>;
  setOpt1ViewedMonths?: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  setSelectedCategory?: (cat: string) => void;
  entryMode: 'EMPLOYEE_WISE' | 'DATE_WISE';
  editingDuty: Duty | null;
  setBillSuggestion: (val: { ref: string; category: string } | null) => void;
  setMsgBanner: (val: { type: 'success' | 'cancel'; text: string } | null) => void;
}

export function useOfficeOrderGeneration({
  duties,
  setDuties,
  employees,
  setEmployees,
  cells,
  setCells,
  executives,
  holidays,
  officeOrders,
  loadDuties,
  loadOfficeOrders,
  selectedCell,
  setSelectedCell,
  selectedMonths,
  setSelectedMonths,
  setOpt1CellId,
  opt1Assignments,
  setOpt1Assignments,
  setOpt1ViewedMonths,
  setSelectedCategory,
  assignmentForm,
  setAssignmentForm,
  entryMode,
  editingDuty,
  setBillSuggestion,
  setMsgBanner
}: UseOfficeOrderGenerationProps) {
  const [isPrintMode, setIsPrintMode] = useState(false);
  const [isEditingArchive, setIsEditingArchive] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return !!params.get('edit_ref');
    }
    return false;
  });
  const [orderGenerated, setOrderGenerated] = useState(false);
  const [isArchived, setIsArchived] = useState(false);
  const [activePartIdx, setActivePartIdx] = useState(0);
  const [orderToDelete, setOrderToDelete] = useState<{ id: number; refNo: string } | null>(null);

  const [signingOfficer, setSigningOfficer] = useState('জনাব মোহাম্মদ সোহরাব হোসেন');
  const [signingDesignation, setSigningDesignation] = useState('উপ-মহাব্যবস্থাপক');
  const [copies, setCopies] = useState<string[]>([]);
  const [selectedExecutiveId, setSelectedExecutiveId] = useState<string>('');
  const [headerMode, setHeaderMode] = useState<'with_header' | 'without_header'>('with_header');

  const [userSelectedPrintCategory, setUserSelectedPrintCategory] = useState<'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT' | null>(null);
  const [userSelectedPayeeId, setUserSelectedPayeeId] = useState<string | null>(null);
  const [userCustomOrderDate, setUserCustomOrderDate] = useState<string | null>(null);
  const [userCustomOrderText, setUserCustomOrderText] = useState<string | null>(null);
  const [userCustomOrderRef, setUserCustomOrderRef] = useState<string | null>(null);
  const [originalOrderRef, setOriginalOrderRef] = useState('');

  const [suggestedRef, setSuggestedRef] = useState('');
  const [refDuplicate, setRefDuplicate] = useState(false);

  const isInitializingArchiveRef = useRef(false);
  const [initialRosterValues, setInitialRosterValues] = useState<{
    printCategory: 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT';
    payeeEmployeeId: string;
    selectedCell: string;
    selectedMonths: string[];
    orderRef: string;
    orderDate: string;
    orderText: string;
    signingOfficer: string;
    signingDesignation: string;
    copies: string[];
    opt1Assignments: Record<number, string[]>;
  } | null>(null);

  // Set default executive
  useEffect(() => {
    if (executives.length > 0 && !selectedExecutiveId) {
      const defaultExec = executives.find((ex: Executive) => ex.name.includes('মোহাম্মদ সোহরাব হোসেন') || ex.designation.includes('উপ-মহাব্যবস্থাপক')) || executives[0];
      if (defaultExec) {
        setSelectedExecutiveId(defaultExec.id.toString());
        setSigningOfficer(defaultExec.name);
        setSigningDesignation(defaultExec.designation);
      }
    }
  }, [executives, selectedExecutiveId]);

  // Read URL query params
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const msg = params.get('msg');
      if (msg === 'success') {
        setMsgBanner({ type: 'success', text: 'আপনার সম্পাদনা সফল হয়েছে।' });
        const newUrl = window.location.pathname + window.location.search.replace(/[?&]msg=success/, '').replace(/^&/, '?');
        window.history.replaceState({}, '', newUrl);
      } else if (msg === 'cancel') {
        setMsgBanner({ type: 'cancel', text: 'অপারেশন বা সম্পাদনা বাতিল করা হয়েছে।' });
        const newUrl = window.location.pathname + window.location.search.replace(/[?&]msg=cancel/, '').replace(/^&/, '?');
        window.history.replaceState({}, '', newUrl);
      }
    }
  }, [setMsgBanner]);

  // Reset custom fields
  const resetCustomOrderFields = useCallback(() => {
    setActivePartIdx(0);
    setUserSelectedPayeeId(null);
    setUserCustomOrderText(null);
    setUserCustomOrderRef(null);
    setOrderGenerated(false);
  }, []);

  const printCategory = useMemo(() => {
    if (assignmentForm.type) return assignmentForm.type;
    if (userSelectedPrintCategory !== null) return userSelectedPrintCategory;
    if (duties && duties.length > 0) {
      let latestDuty = duties[0];
      for (let i = 1; i < duties.length; i++) {
        if (duties[i].id > latestDuty.id) {
          latestDuty = duties[i];
        }
      }
      if (latestDuty && latestDuty.type) {
        return latestDuty.type as 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT';
      }
    }
    return 'LATE_SITTING';
  }, [assignmentForm.type, userSelectedPrintCategory, duties]);

  const changePrintCategory = (category: 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT') => {
    setUserSelectedPrintCategory(category);
    if (setAssignmentForm) {
      setAssignmentForm(prev => ({ ...prev, type: category }));
    }
    resetCustomOrderFields();
  };

  const getSplitParts = (flatDuties: Duty[], numParts: number): Duty[][] => {
    const parts: Duty[][] = Array.from({ length: numParts }, () => []);
    const sorted = [...flatDuties].sort((a, b) => {
      const dComp = a.date.localeCompare(b.date);
      if (dComp !== 0) return dComp;
      return a.employee.name.localeCompare(b.employee.name, 'bn-BD');
    });
    
    const totalItems = sorted.length;
    const baseSize = Math.floor(totalItems / numParts);
    const remainder = totalItems % numParts;
    
    let currentIdx = 0;
    for (let p = 0; p < numParts; p++) {
      const currentSize = baseSize + (p < remainder ? 1 : 0);
      parts[p] = sorted.slice(currentIdx, currentIdx + currentSize);
      currentIdx += currentSize;
    }
    
    return parts;
  };

  const getGroupedDuties = useCallback(() => {
    const filtered = duties.filter(d => {
      const matchesCategory = d.type === printCategory;
      if (isArchived && !isEditingArchive) {
        return matchesCategory && getNormalizedRef(d.orderRef) === getNormalizedRef(originalOrderRef);
      }
      if (isEditingArchive) {
        return matchesCategory && (
          !d.orderRef ||
          (originalOrderRef ? getNormalizedRef(d.orderRef) === getNormalizedRef(originalOrderRef) : false) ||
          (userCustomOrderRef ? getNormalizedRef(d.orderRef) === getNormalizedRef(userCustomOrderRef) : false)
        );
      }
      const matchesCell = selectedCell === 'all' || d.employee.cellId.toString() === selectedCell;
      return matchesCell && matchesCategory && !d.orderRef;
    });

    const apyaonRate = printCategory === 'HOLIDAY' ? 250 : printCategory === 'NIGHT_SHIFT' ? 600 : 100;
    const totalDays = filtered.length;
    const totalApyaon = totalDays * apyaonRate;

    let activeDuties = filtered;
    if (totalApyaon > 7500) {
      const numParts = Math.ceil(totalApyaon / 7500);
      const parts = getSplitParts(filtered, numParts);
      activeDuties = parts[activePartIdx] || [];
    }

    const groupedMap = new Map<number, { employee: Employee; dates: string[]; description: string }>();
    activeDuties.forEach(d => {
      const empId = d.employee.id;
      
      const cleanName = (d.employee.name || '').replace(/^(জনাব|জনাবা|ডাঃ|ড\.)\s*/, '').replace(/\s+/g, ' ').trim();
      const isSpecialEmployee = cleanName.includes('মোঃ বাহার উদ্দিন') || cleanName.includes('দেবাশীষ কুমার দে');
      const isSpecialCategory = d.type === 'HOLIDAY' || d.type === 'NIGHT_SHIFT';
      
      const targetDescription = (isSpecialEmployee && isSpecialCategory)
        ? 'Customization এবং Development (রিপোর্ট পোর্টালের জন্য ডাটা এক্সট্রাকশন) সংক্রান্ত কাজ (R09 Development & Customization Cell)'
        : (d.description || getDefaultDescription(d.employee.name, d.type, d.employee.cell?.name));

      if (!groupedMap.has(empId)) {
        groupedMap.set(empId, {
          employee: d.employee,
          dates: [],
          description: targetDescription
        });
      }
      const group = groupedMap.get(empId)!;
      if (!group.dates.includes(d.date)) {
        group.dates.push(d.date);
      }
      if (isSpecialEmployee && isSpecialCategory) {
        group.description = 'Customization এবং Development (রিপোর্ট পোর্টালের জন্য ডাটা এক্সট্রাকশন) সংক্রান্ত কাজ (R09 Development & Customization Cell)';
      } else if (d.description && d.description.trim() !== '') {
        group.description = d.description;
      }
    });

    const groupedList = Array.from(groupedMap.values());
    const sortedEmployees = sortEmployeesBySeniority(groupedList.map(g => g.employee));
    groupedList.sort((a, b) => {
      const idxA = sortedEmployees.findIndex(emp => emp.id === a.employee.id);
      const idxB = sortedEmployees.findIndex(emp => emp.id === b.employee.id);
      return idxA - idxB;
    });

    return groupedList;
  }, [duties, selectedCell, printCategory, isEditingArchive, isPrintMode, isArchived, originalOrderRef, userCustomOrderRef, activePartIdx]);

  const payeeEmployeeId = useMemo(() => {
    if (userSelectedPayeeId !== null) return userSelectedPayeeId;
    const tableEmps = getGroupedDuties();
    if (tableEmps.length > 0) {
      let maxDutiesGroup = tableEmps[0];
      for (let i = 1; i < tableEmps.length; i++) {
        if (tableEmps[i].dates.length > maxDutiesGroup.dates.length) {
          maxDutiesGroup = tableEmps[i];
        }
      }
      return maxDutiesGroup.employee.id.toString();
    }
    return '';
  }, [userSelectedPayeeId, getGroupedDuties]);

  const orderText = useMemo(() => {
    if (userCustomOrderText !== null) return userCustomOrderText;
    let template = LATE_SITTING_TEMPLATE;
    if (printCategory === 'NIGHT_SHIFT') template = NIGHT_SHIFT_TEMPLATE;
    if (printCategory === 'HOLIDAY') template = HOLIDAY_TEMPLATE;
    return template;
  }, [userCustomOrderText, printCategory]);

  const orderDate = useMemo(() => {
    if (userCustomOrderDate !== null) return userCustomOrderDate;
    
    let earliestDate: string | null = null;
    const tableGroups = getGroupedDuties();
    const tableDates = tableGroups.flatMap(g => g.dates);
    if (tableDates.length > 0) {
      tableDates.sort();
      earliestDate = tableDates[0];
    } else {
      if (entryMode === 'EMPLOYEE_WISE') {
        const activeEmployeeIds = Object.keys(opt1Assignments).map(Number);
        const allDates: string[] = [];
        activeEmployeeIds.forEach(empId => {
          if (opt1Assignments[empId] && opt1Assignments[empId].length > 0) {
            allDates.push(...opt1Assignments[empId]);
          }
        });
        if (allDates.length > 0) {
          allDates.sort();
          earliestDate = allDates[0];
        }
      } else {
        if (assignmentForm.date) {
          earliestDate = assignmentForm.date;
        }
      }
    }

    if (earliestDate) {
      return calculateOrderDate(earliestDate, holidays, 1);
    }
    return new Date().toISOString().split('T')[0];
  }, [userCustomOrderDate, getGroupedDuties, entryMode, opt1Assignments, assignmentForm.date, holidays]);

  const stableNumber = useMemo(() => {
    const filtered = duties.filter(d => {
      const matchesCell = selectedCell === 'all' || d.employee.cellId.toString() === selectedCell;
      const matchesCategory = d.type === printCategory;
      return matchesCell && matchesCategory;
    });

    const dutyIds = filtered.map(d => d.id).sort((a, b) => a - b);
    if (dutyIds.length === 0) {
      return 84;
    }

    const hashStr = `${dutyIds.join(',')}|${printCategory}|${payeeEmployeeId}`;
    let hash = 0;
    for (let i = 0; i < hashStr.length; i++) {
      hash = (hash * 31 + hashStr.charCodeAt(i)) & 0xffffff;
    }
    return 10 + (hash % 90);
  }, [duties, printCategory, payeeEmployeeId, selectedCell]);

  const orderRef = useMemo(() => {
    if (userCustomOrderRef !== null && userCustomOrderRef.trim() !== '') return userCustomOrderRef;
    if (isArchived && !isEditingArchive) return '';

    let empName = 'ইমন';
    if (payeeEmployeeId) {
      const grouped = getGroupedDuties();
      const matchedGroup = grouped.find(g => g.employee.id.toString() === payeeEmployeeId);
      if (matchedGroup) {
        empName = matchedGroup.employee.name.replace(/^(জনাব|জনাবা|ডাঃ|ড\.)\s*/, '').replace(/\s+/g, ' ').trim();
      } else {
        const emp = employees.find(e => e.id.toString() === payeeEmployeeId);
        if (emp) {
          empName = emp.name.replace(/^(জনাব|জনাবা|ডাঃ|ড\.)\s*/, '').replace(/\s+/g, ' ').trim();
        }
      }
    }
    const catBangla = printCategory === 'LATE_SITTING' ? 'লেট-সিটিং' : printCategory === 'HOLIDAY' ? 'অফ-ডে' : 'নাইট';

    if (isEditingArchive && originalOrderRef) {
      const parts = originalOrderRef.split('/');
      if (parts.length >= 7) {
        // [0: 9103, 1: dev, 2: empName, 3: catBangla, 4: office-order, 5: date, 6: rand]
        const preservedPrefix = parts[0] || '৯১০৩';
        const preservedDept = parts[1] || 'ডেভ';
        const preservedDocType = parts[4] || 'অফিস-নির্দেশ';
        
        let targetBnDate = parts[5];
        if (userCustomOrderDate !== null) {
          targetBnDate = toBanglaDigits(userCustomOrderDate.replace(/-/g, ''));
        }
        
        const preservedBnRand = parts.slice(6).join('/');
        return `${preservedPrefix}/${preservedDept}/${empName}/${catBangla}/${preservedDocType}/${targetBnDate}/${preservedBnRand}`;
      } else if (parts.length === 6) {
        // [0: 9103, 1: dev, 2: empName, 3: office-order, 4: date, 5: rand]
        const preservedPrefix = parts[0] || '৯১০৩';
        const preservedDept = parts[1] || 'ডেভ';
        const preservedDocType = parts[3] || 'অফিস-নির্দেশ';
        
        let targetBnDate = parts[4];
        if (userCustomOrderDate !== null) {
          targetBnDate = toBanglaDigits(userCustomOrderDate.replace(/-/g, ''));
        }
        
        const preservedBnRand = parts[5];
        return `${preservedPrefix}/${preservedDept}/${empName}/${catBangla}/${preservedDocType}/${targetBnDate}/${preservedBnRand}`;
      }
    }

    const cleanDate = orderDate.replace(/-/g, '');
    const bnDate = toBanglaDigits(cleanDate);
    const activeStableNumber = stableNumber + activePartIdx;
    const bnRand = toBanglaDigits(activeStableNumber);
    return `৯১০৩/ডেভ/${empName}/${catBangla}/অফিস-নির্দেশ/${bnDate}/${bnRand}`;
  }, [userCustomOrderRef, isArchived, duties, printCategory, payeeEmployeeId, employees, isEditingArchive, originalOrderRef, stableNumber, activePartIdx, getGroupedDuties, orderDate, initialRosterValues, userCustomOrderDate]);

  const isRosterDirty = useMemo(() => {
    if (!isEditingArchive || !initialRosterValues) return false;

    if (printCategory !== initialRosterValues.printCategory) return true;
    if (payeeEmployeeId !== initialRosterValues.payeeEmployeeId) return true;
    if (selectedCell !== initialRosterValues.selectedCell) return true;
    
    const initialMonthsStr = [...initialRosterValues.selectedMonths].sort().join(',');
    const currentMonthsStr = [...selectedMonths].sort().join(',');
    if (initialMonthsStr !== currentMonthsStr) return true;

    if (orderRef !== initialRosterValues.orderRef) return true;
    if (orderDate !== initialRosterValues.orderDate) return true;
    if (orderText !== initialRosterValues.orderText) return true;
    if (signingOfficer !== initialRosterValues.signingOfficer) return true;
    if (signingDesignation !== initialRosterValues.signingDesignation) return true;

    const initialCopiesStr = [...initialRosterValues.copies].join('\n');
    const currentCopiesStr = [...copies].join('\n');
    if (initialCopiesStr !== currentCopiesStr) return true;

    const initialEmpIds = Object.keys(initialRosterValues.opt1Assignments).sort();
    const currentEmpIds = Object.keys(opt1Assignments).sort();
    if (initialEmpIds.join(',') !== currentEmpIds.join(',')) return true;

    for (const empIdStr of initialEmpIds) {
      const empId = Number(empIdStr);
      const initialDates = [...(initialRosterValues.opt1Assignments[empId] || [])].sort().join(',');
      const currentDates = [...(opt1Assignments[empId] || [])].sort().join(',');
      if (initialDates !== currentDates) return true;
    }

    return false;
  }, [
    isEditingArchive,
    initialRosterValues,
    printCategory,
    payeeEmployeeId,
    selectedCell,
    selectedMonths,
    orderRef,
    orderDate,
    orderText,
    signingOfficer,
    signingDesignation,
    copies,
    opt1Assignments
  ]);

  // Unsaved Changes Tracking
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasUnsavedAssignments = (entryMode === 'EMPLOYEE_WISE' && Object.keys(opt1Assignments).length > 0) || (entryMode === 'DATE_WISE' && (assignmentForm.selectedEmployeeIds.length > 0 || assignmentForm.date));
      window.__unsavedChanges = isEditingArchive || !!editingDuty || !!hasUnsavedAssignments;
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.__unsavedChanges = false;
      }
    };
  }, [isEditingArchive, editingDuty, opt1Assignments, assignmentForm.selectedEmployeeIds, assignmentForm.date, entryMode]);

  useEffect(() => {
    if (isPrintMode && printCategory) {
      fetch(`/api/office-orders/next-ref?category=${printCategory}`)
        .then(res => res.json())
        .then(data => {
          if (data.nextRef) setSuggestedRef(data.nextRef);
        })
        .catch(err => logger.error('Failed to fetch next office order ref:', err));
    }
  }, [isPrintMode, printCategory]);

  useEffect(() => {
    if (orderRef) {
      const isDupe = officeOrders.some((o: OfficeOrder) => o.orderRef === orderRef && o.orderRef !== originalOrderRef);
      setRefDuplicate(isDupe);
    } else {
      setRefDuplicate(false);
    }
  }, [orderRef, officeOrders, originalOrderRef]);

  const getFormattedDateList = (dates: string[]) => {
    return [...dates]
      .sort((a, b) => a.localeCompare(b))
      .map(d => {
        const [year, month, day] = d.split('-');
        return toBanglaDigits(`${day}-${month}-${year}`);
      })
      .join(', ');
  };

  const updateAssociatedBill = async (baseOrderRef: string, oldOrderRef?: string) => {
    await syncAssociatedBillForOrder({
      baseOrderRef,
      oldOrderRef,
      printCategory,
      duties,
      employees,
      payeeEmployeeId,
      cells,
      selectedCell,
      orderDate,
      signingOfficer,
      signingDesignation,
      selectedMonths,
    });
  };

  const archiveOrder = async (action: 'generate' | 'print' | 'download') => {
    if (!payeeEmployeeId || !orderRef) return;
    
    try {
      const printTableDuties = getGroupedDuties();

      if (action === 'generate') {
        const pdfPayload = buildOfficeOrderPdfPayload({
          orderRef,
          orderDate,
          orderText,
          printTableDuties,
          getFormattedDateList,
          signingOfficer,
          signingDesignation,
          copies,
          headerMode,
          actionType: 'GENERATE_OFFICE_ORDER',
        });

        const res = await fetch('/api/documents/generate-office-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pdfPayload)
        });

        if (res.ok) {
          setOrderGenerated(true);
          setIsArchived(false);
          alert('অফিস আদেশ প্রস্তুত করা হয়েছে! এখন আপনি প্রিভিউ দেখতে পারেন। অনুগ্রহ করে এটি ডাটাবেইজে সংরক্ষণ করতে "আর্কাইভ করুন" বাটনে ক্লিক করুন।');
        } else {
          alert('অফিস আদেশ প্রস্তুত করতে ব্যর্থ হয়েছে।');
        }
      } else if (action === 'download') {
        // Open blank popup synchronously to prevent browser popup blockers, then redirect or close
        const printWindow = typeof window !== 'undefined' ? window.open('', '_blank') : null;

        const pdfPayload = buildOfficeOrderPdfPayload({
          orderRef,
          orderDate,
          orderText,
          printTableDuties,
          getFormattedDateList,
          signingOfficer,
          signingDesignation,
          copies,
          headerMode,
          actionType: 'DOWNLOAD_OFFICE_ORDER_PDF',
        });

        const pdfRes = await fetch('/api/documents/generate-office-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pdfPayload)
        });

        if (pdfRes.ok) {
          const pdfData = await pdfRes.json();
          if (pdfData.filePath) {
            if (printWindow) {
              printWindow.location.href = pdfData.filePath;
            } else {
              window.open(pdfData.filePath, '_blank');
            }
          } else if (printWindow) {
            printWindow.close();
          }
          setIsPrintMode(false);
          if (isEditingArchive) {
            setIsEditingArchive(false);
            window.history.pushState({}, '', '/roster');
          }
          loadDuties();
        } else {
          if (printWindow) printWindow.close();
          alert('পিডিএফ ডাউনলোড করতে ব্যর্থ হয়েছে।');
        }
      } else if (action === 'print') {
        const pdfPayload = buildOfficeOrderPdfPayload({
          orderRef,
          orderDate,
          orderText,
          printTableDuties,
          getFormattedDateList,
          signingOfficer,
          signingDesignation,
          copies,
          headerMode,
          actionType: 'PRINT_OFFICE_ORDER',
        });

        await fetch('/api/documents/generate-office-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pdfPayload)
        });

        setTimeout(() => {
          window.print();
          setIsPrintMode(false);
          if (isEditingArchive) {
            setIsEditingArchive(false);
            window.history.pushState({}, '', '/roster');
          }
          loadDuties();
        }, 300);
      }
    } catch (err) {
      logger.error('Error in archiveOrder:', err);
      alert('সার্ভারে যোগাযোগ করতে ব্যর্থ হয়েছে।');
    }
  };

  const saveOrderToArchive = async () => {
    if (!payeeEmployeeId || !orderRef) return;
    
    try {
      const printTableDuties = getGroupedDuties();
      const payload = buildSaveOrderPayload({
        orderRef,
        originalOrderRef,
        isEditingArchive,
        orderDate,
        printCategory,
        payeeEmployeeId,
        employees,
        cells,
        selectedCell,
        duties,
        printTableDuties,
        orderText,
        signingOfficer,
        signingDesignation,
        copies,
      });

      const res = await fetch('/api/office-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        logger.info('Office order saved to archive successfully!');
        setIsArchived(true);
        
        await updateAssociatedBill(orderRef, isEditingArchive ? originalOrderRef : undefined);
        
        alert(isEditingArchive ? 'আর্কাইভটি সফলভাবে আপডেট করা হয়েছে!' : 'অফিস আদেশটি সফলভাবে আর্কাইভে সংরক্ষণ করা হয়েছে!');
        
        loadDuties();
        setBillSuggestion({ ref: orderRef, category: printCategory || '' });
        setTimeout(() => setBillSuggestion(null), 15000);
        loadOfficeOrders();
        
        if (isEditingArchive) {
          setIsEditingArchive(false);
          const params = new URLSearchParams(window.location.search);
          const from = params.get('from') || '/documents';
          const redirectUrl = from.includes('?') ? `${from}&msg=success` : `${from}?msg=success`;
          window.location.assign(redirectUrl);
        } else {
          window.location.assign('/');
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`আর্কাইভে সংরক্ষণ করতে ব্যর্থ হয়েছে। সার্ভার মেসেজ: ${errData.message || errData.error || 'অজানা ত্রুটি'}`);
      }
    } catch (err) {
      logger.error('Error in saveOrderToArchive:', err);
      alert('সার্ভারে যোগাযোগ করতে ব্যর্থ হয়েছে।');
    }
  };

  const handlePreviewOfficeOrder = async (order: OfficeOrder) => {
    const localEmps = employees;
    const cleanName = (n: string) => (n || '').replace(/^(জনাব|জনাবা|ডাঃ|ড\.)\s*/, '').replace(/\s+/g, ' ').trim().toLowerCase();
    const matchedRep = localEmps.find((e: Employee) => 
      cleanName(e.name) === cleanName(order.employeeName) || 
      (e.bankId && order.employeeName.includes(e.bankId))
    );
    
    if (matchedRep) {
      setUserSelectedPayeeId(matchedRep.id.toString());
    }
    
    if (order.cellName) {
      const matchedCell = cells.find((c: Cell) => c.name === order.cellName);
      if (matchedCell) {
        setSelectedCell(matchedCell.id.toString());
      } else {
        setSelectedCell('all');
      }
    } else {
      setSelectedCell('all');
    }
    
    setUserSelectedPrintCategory(order.category as 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT');
    const nameMatches = matchedRep ? isNameMatchingRef(matchedRep.name, order.orderRef) : false;
    setUserCustomOrderRef(nameMatches ? order.orderRef : null);
    setOriginalOrderRef(order.orderRef);
    setUserCustomOrderDate(order.orderDate);
    
    if (order.content) {
      setUserCustomOrderText(order.content.orderText || '');
      setSigningOfficer(order.content.signingOfficer || '');
      setSigningDesignation(order.content.signingDesignation || '');
      if (Array.isArray(order.content.copies)) {
        setCopies(order.content.copies);
      }
    }
    
    let list: Duty[] = [];
    try {
      const res = await fetch(`/api/duties?orderRef=${encodeURIComponent(order.orderRef)}&includeArchived=true`);
      if (res.ok) {
        const data = await res.json();
        list = Array.isArray(data) ? data : [];
      }
    } catch (err) {
      logger.error('Error loading duties for preview:', err);
    }

    if (list.length === 0 && order.duties && order.duties.length > 0) {
      list = reconstructPreviewDutiesFromOrder(order, employees, matchedRep?.cellId);
    }

    setDuties(list);
    
    const assignments: Record<number, string[]> = {};
    list.forEach(d => {
      if (!assignments[d.employeeId]) {
        assignments[d.employeeId] = [];
      }
      if (!assignments[d.employeeId].includes(d.date)) {
        assignments[d.employeeId].push(d.date);
      }
    });
    setOpt1Assignments(assignments);
    
    setOrderGenerated(true);
    setIsArchived(true);
    setIsPrintMode(true);
  };

  const handleDeleteOfficeOrder = (orderId: number, refNo: string) => {
    setOrderToDelete({ id: orderId, refNo });
  };

  const confirmDeleteOfficeOrder = async () => {
    if (!orderToDelete) return;
    const { id: orderId } = orderToDelete;
    
    try {
      const res = await fetch(`/api/office-orders/${orderId}`, {
        method: 'DELETE'
      });
      
      if (res.ok) {
        alert('অফিস আদেশটি সফলভাবে মুছে ফেলা হয়েছে এবং ডিউটিগুলো আবার অপেক্ষমাণ তালিকায় ফিরে গেছে।');
        loadDuties();
        loadOfficeOrders();
      } else {
        const data = await res.json();
        alert(`মুছে ফেলতে ব্যর্থ হয়েছে: ${data.message || data.error || 'অজানা ত্রুটি'}`);
      }
    } catch (err) {
      logger.error('Error deleting office order:', err);
      alert('সার্ভারে যোগাযোগ করতে ব্যর্থ হয়েছে।');
    } finally {
      setOrderToDelete(null);
    }
  };

  const handleBackToRoster = () => {
    setIsPrintMode(false);
    if (isEditingArchive) {
      setIsEditingArchive(false);
      window.history.pushState({}, '', '/roster');
      setTimeout(() => {
        loadDuties();
      }, 50);
    }
  };

  // Load archived order for editing on mount if edit_ref is in query
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const editRef = params.get('edit_ref');
      if (editRef) {
        logger.info("Loading archived order for editing:", editRef);
        
        const loadArchivedDuties = async () => {
          try {
            const bundle = await loadArchivedOrderEditBundle(editRef);
            setEmployees(bundle.sortedLocalEmps);
            setCells(bundle.localCells);

            const matchingOrder = bundle.matchingOrder;
            if (matchingOrder && bundle.cat) {
              setUserSelectedPrintCategory(bundle.cat);
              if (setAssignmentForm) {
                setAssignmentForm(prev => ({ ...prev, type: bundle.cat! }));
              }
              if (setSelectedCategory) {
                setSelectedCategory(bundle.cat);
              }
              if (bundle.matchedRep) {
                setUserSelectedPayeeId(bundle.matchedRep.id.toString());
              }
              if (bundle.matchedCell) {
                setSelectedCell(bundle.matchedCell.id.toString());
                setOpt1CellId(bundle.matchedCell.id.toString());
              } else {
                setSelectedCell('all');
                setOpt1CellId('all');
              }
              if (bundle.sortedMonths && bundle.sortedMonths.length > 0) {
                setSelectedMonths(bundle.sortedMonths);
              }

              setUserCustomOrderRef(bundle.nameMatches ? editRef : null);
              setOriginalOrderRef(editRef);
              setUserCustomOrderDate(matchingOrder.orderDate);

              if (matchingOrder.content) {
                setUserCustomOrderText(matchingOrder.content.orderText || '');
                setSigningOfficer(matchingOrder.content.signingOfficer || '');
                setSigningDesignation(matchingOrder.content.signingDesignation || '');
                if (Array.isArray(matchingOrder.content.copies)) {
                  setCopies(matchingOrder.content.copies);
                }
              }

              setOpt1Assignments(bundle.assignments || {});
              if (setOpt1ViewedMonths && bundle.initialViewedMonths) {
                setOpt1ViewedMonths(bundle.initialViewedMonths);
              }

              setDuties(bundle.reconstructedDuties || []);
              setInitialRosterValues({
                printCategory: bundle.cat,
                payeeEmployeeId: bundle.matchedRep ? bundle.matchedRep.id.toString() : '',
                selectedCell: bundle.matchedCell ? bundle.matchedCell.id.toString() : 'all',
                selectedMonths: bundle.sortedMonths || [],
                orderRef: editRef,
                orderDate: matchingOrder.orderDate,
                orderText: matchingOrder.content?.orderText || '',
                signingOfficer: matchingOrder.content?.signingOfficer || '',
                signingDesignation: matchingOrder.content?.signingDesignation || '',
                copies: Array.isArray(matchingOrder.content?.copies) ? [...matchingOrder.content.copies] : [],
                opt1Assignments: JSON.parse(JSON.stringify(bundle.assignments || {})),
              });
              if (
                matchingOrder.status === 'Generated' ||
                matchingOrder.status === 'Modified' ||
                matchingOrder.status === 'Generated & Printed' ||
                matchingOrder.status === 'Printed'
              ) {
                setOrderGenerated(true);
                setIsArchived(true);
              } else {
                setOrderGenerated(false);
                setIsArchived(false);
              }
            }
          } catch (e) {
            logger.error("Failed to load archived duties for editing:", e);
          } finally {
            setTimeout(() => {
              isInitializingArchiveRef.current = false;
            }, 300);
          }
        };
        isInitializingArchiveRef.current = true;
        loadArchivedDuties();
      }
    }
  }, []);

  // Sync duties in edit mode when opt1Assignments change
  useEffect(() => {
    if (isEditingArchive && employees.length > 0) {
      const newDuties: Duty[] = [];
      Object.entries(opt1Assignments).forEach(([empIdStr, dates]) => {
        const empId = Number(empIdStr);
        const emp = employees.find(e => e.id === empId);
        if (!emp) return;
        
        const { allowance1, allowance2, totalBill } = getCategoryAllowanceRates(printCategory);

        dates.forEach(date => {
          const existingRealDuty = duties.find(
            d => d.employeeId === empId && d.date === date && d.type === printCategory && Number.isInteger(d.id) && d.id > 0
          );
          newDuties.push({
            id: existingRealDuty ? existingRealDuty.id : Math.random(),
            employeeId: empId,
            date: date,
            type: printCategory,
            description: existingRealDuty?.description || getDefaultDescription(emp.name, printCategory, emp.cell?.name),
            allowance1,
            allowance2,
            totalBill,
            orderRef: existingRealDuty?.orderRef,
            employee: emp
          });
        });
      });
      queueMicrotask(() => {
        setDuties(newDuties);
      });
    }
  }, [opt1Assignments, isEditingArchive, printCategory, employees, setDuties]);

  return {
    isPrintMode,
    setIsPrintMode,
    isEditingArchive,
    setIsEditingArchive,
    orderGenerated,
    setOrderGenerated,
    isArchived,
    setIsArchived,
    activePartIdx,
    setActivePartIdx,
    signingOfficer,
    setSigningOfficer,
    signingDesignation,
    setSigningDesignation,
    copies,
    setCopies,
    selectedExecutiveId,
    setSelectedExecutiveId,
    headerMode,
    setHeaderMode,
    printCategory,
    changePrintCategory,
    userSelectedPayeeId,
    setUserSelectedPayeeId,
    userCustomOrderDate,
    setUserCustomOrderDate,
    userCustomOrderText,
    setUserCustomOrderText,
    userCustomOrderRef,
    setUserCustomOrderRef,
    originalOrderRef,
    setOriginalOrderRef,
    suggestedRef,
    refDuplicate,
    isRosterDirty,
    resetCustomOrderFields,
    getSplitParts,
    getGroupedDuties,
    payeeEmployeeId,
    orderText,
    orderDate,
    stableNumber,
    orderRef,
    getShortDesignation,
    getFormattedDateList,
    updateAssociatedBill,
    archiveOrder,
    saveOrderToArchive,
    handlePreviewOfficeOrder,
    handleDeleteOfficeOrder,
    orderToDelete,
    setOrderToDelete,
    confirmDeleteOfficeOrder,
    handleBackToRoster
  };
}
