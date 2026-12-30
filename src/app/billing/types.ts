import { toBanglaDigits } from '@/lib/bengali-converter';
import { compareEmployeesBySeniority, getDesignationRank } from '@/lib/seniority';

export interface Cell {
  id: number;
  name: string;
  description: string | null;
}

export interface Employee {
  id: number;
  name: string;
  designation: string;
  bankId: string | null;
  fileNo: string | null;
  cellId: number;
  cell: Cell;
}

export interface User {
  id: number;
  name: string;
  username: string;
  role: 'ADMIN' | 'USER' | 'EMPLOYEE';
  cells?: Cell[];
}

export interface Executive {
  id: number;
  name: string;
  designation: string;
}

export interface OrderDuty {
  employeeId?: string | number | null;
  employeeName: string;
  designation: string;
  name?: string;
  cellName?: string;
  bankId?: string | null;
  fileNo?: string | null;
  days?: number;
  apyaonRate?: number;
  totalApyaon?: number;
  totalTransport?: number;
  grandTotal?: number;
  datesFormatted?: string;
  dates?: string | string[];
  date?: string;
  description?: string | null;
}

export interface DutyListEntry {
  employeeName?: string;
  name?: string;
  designation?: string;
  bankId?: string;
  datesFormatted?: string;
  dates?: string[];
  date?: string;
  description?: string;
}

export type DutySummary = EmployeeBillingSummary;

export interface OfficeOrder {
  id: number;
  orderRef: string;
  originalOrderRef?: string;
  orderDate: string;
  category: string;
  employeeName: string;
  cellName: string | null;
  status: string;
  dutiesJson?: string | null;
  duties?: OrderDuty[];
  content?: {
    subjectText?: string;
    openingParagraph?: string;
    signingOfficer?: string;
    signingDesignation?: string;
    representativeDesignation?: string;
    totalDays?: number;
    totalApyaon?: number;
    totalTransport?: number;
    grandTotal?: number;
    grandTotalInWords?: string;
    backingOrderId?: number | null;
    backingOrderRef?: string | null;
    backingOrderDate?: string | null;
    orderText?: string;
    copies?: string[];
    headerMode?: 'with_header' | 'without_header';
  } | null;
}

export interface Duty {
  id: number;
  employeeId: number;
  employee: Employee;
  type: 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT';
  date: string;
  description: string | null;
  allowance1: number;
  allowance2: number;
  totalBill: number;
  orderRef?: string | null;
}

export interface EmployeeBillingSummary {
  employeeId: number;
  name: string;
  designation: string;
  cellName: string;
  bankId: string | null;
  fileNo: string | null;
  lateDays: number;
  lateAllowance1: number;
  lateAllowance2: number;
  holidayDays: number;
  holidayAllowance1: number;
  holidayAllowance2: number;
  nightDays: number;
  nightAllowance1: number;
  nightAllowance2: number;
  grandTotal: number;
  datesFormatted?: string;
}

export interface BillGroup {
  date: string;
  name: string;
  bills: OfficeOrder[];
}

export interface EmployeeBreakdown {
  employeeName: string;
  designation: string;
  bankId?: string | null;
  fileNo?: string | null;
  lateSittingDays: number;
  lateSittingAmount: number;
  holidayDays: number;
  holidayAmount: number;
  nightShiftDays: number;
  nightShiftAmount: number;
  totalDays: number;
  grandTotal: number;
}

export interface PayeeSummary {
  payeeName: string;
  designation: string;
  billCount: number;
  transportAllowance: number;
  apyaonAllowance: number;
  grandTotal: number;
}

export interface ReportData {
  totalBillsCount: number;
  totalDays: number;
  grandTotal: number;
  grandTotalSum: number;
  totalDaysSum: number;
  totalTransport: number;
  totalApyaon: number;
  lateSittingAmount: number;
  holidayAmount: number;
  nightShiftAmount: number;
  totalLateDays: number;
  totalLateAmount: number;
  totalHolidayDays: number;
  totalHolidayAmount: number;
  totalNightDays: number;
  totalNightAmount: number;
  employeesBreakdown: EmployeeBreakdown[];
  payeesSummary: PayeeSummary[];
}

export const getSlotName = (dateStr: string): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length < 3) return dateStr;
  const year = parts[0];
  const monthNum = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  
  const banglaMonths = [
    'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
  ];
  const monthName = banglaMonths[monthNum - 1] || '';
  
  let dayStr = '';
  if (day === 1) dayStr = '১লা';
  else if (day === 2) dayStr = '২রা';
  else if (day === 3) dayStr = '৩রা';
  else if (day === 4) dayStr = '৪ঠা';
  else if (day >= 5 && day <= 18) dayStr = `${toBanglaDigits(day)}ই`;
  else dayStr = `${toBanglaDigits(day)}শে`;
  
  return `${dayStr} ${monthName}, ${toBanglaDigits(year)}`;
};

export const getNormalizedRef = (ref: string): string => {
  if (!ref) return '';
  let clean = ref;
  if (clean.endsWith('/বিল')) {
    clean = clean.replace(/\/বিল$/, '');
  }
  const parts = clean.split('/');
  if (parts.length >= 3) {
    parts.splice(2, 1); // remove name component
  }
  return parts.join('/');
};

export const getSeniorityRank = (designation: string): number => {
  return getDesignationRank(designation);
};

export const compareBillingEntriesBySeniority = (
  a: { designation?: string | null; bankId?: string | null; employeeId?: string | number | null; fileNo?: string | null; name?: string | null; employeeName?: string | null; grandTotal?: number },
  b: { designation?: string | null; bankId?: string | null; employeeId?: string | number | null; fileNo?: string | null; name?: string | null; employeeName?: string | null; grandTotal?: number }
): number => {
  const bankIdA = a.bankId ?? (a.employeeId != null ? String(a.employeeId) : null);
  const bankIdB = b.bankId ?? (b.employeeId != null ? String(b.employeeId) : null);
  const cmp = compareEmployeesBySeniority(
    { designation: a.designation, bankId: bankIdA, fileNo: a.fileNo, name: a.name || a.employeeName },
    { designation: b.designation, bankId: bankIdB, fileNo: b.fileNo, name: b.name || b.employeeName }
  );
  if (cmp !== 0) return cmp;
  return (b.grandTotal || 0) - (a.grandTotal || 0);
};

export const getPrintCategoryRates = (printCategory: 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT') => {
  let transportRate = 200;
  let apyaonRate = 100;
  if (printCategory === 'HOLIDAY') {
    transportRate = 250;
    apyaonRate = 250;
  } else if (printCategory === 'NIGHT_SHIFT') {
    transportRate = 400;
    apyaonRate = 600;
  }
  return { transportRate, apyaonRate };
};

import { UserProfile, UserCell } from '@/context/ProfileContext';

export const userHasAccessToOrder = (o: OfficeOrder, currentUser: UserProfile | null | undefined, employees: Employee[]): boolean => {
  if (!currentUser) return false;
  if (currentUser.role === 'ADMIN') return true;

  let userCellNames = currentUser.cells?.map((c: UserCell) => c.name) || [];
  if (userCellNames.includes('CBS Integrated Development Cell')) {
    return true;
  } else {
    userCellNames = Array.from(new Set([...userCellNames, 'CBS Integrated Development Cell']));
  }

  // 1. Direct cell name match
  if (o.cellName && userCellNames.includes(o.cellName)) {
    return true;
  }

  // 2. Fallback: Check involved employees
  let dutiesList: OrderDuty[] = o.duties || [];
  if (dutiesList.length === 0 && o.dutiesJson) {
    try {
      dutiesList = JSON.parse(o.dutiesJson);
    } catch (e) {
      console.error(e);
    }
  }

  if (dutiesList.length === 0) {
    if (o.employeeName) {
      const matched = employees.find(e => e.name === o.employeeName);
      if (matched && matched.cell?.name && userCellNames.includes(matched.cell.name)) {
        return true;
      }
    }
    return false;
  }

  return dutiesList.some((d: OrderDuty) => {
    const empIdStr = d.employeeId ? d.employeeId.toString() : '';
    const empName = d.employeeName || '';
    
    const matched = employees.find(e => 
      (e.id && e.id.toString() === empIdStr) || 
      (e.bankId && e.bankId.toString() === empIdStr) || 
      (e.name && e.name === empName)
    );

    return matched && matched.cell?.name && userCellNames.includes(matched.cell.name);
  });
};
