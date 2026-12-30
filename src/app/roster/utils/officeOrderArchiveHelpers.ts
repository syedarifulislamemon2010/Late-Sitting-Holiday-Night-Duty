import logger from '@/lib/logger';
import { sortEmployeesBySeniority } from '@/lib/seniority';
import { toBanglaDigits, getBanglaNumberWords } from '@/lib/bengali-converter';
import { Duty, Employee, Cell, OfficeOrder, OrderDuty, getShortDesignation, isNameMatchingRef } from '../types';

export interface InitialRosterSnapshot {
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
}

export function computeIsRosterDirty(
  isEditingArchive: boolean,
  initialRosterValues: InitialRosterSnapshot | null,
  current: InitialRosterSnapshot
): boolean {
  if (!isEditingArchive || !initialRosterValues) return false;

  if (current.printCategory !== initialRosterValues.printCategory) return true;
  if (current.payeeEmployeeId !== initialRosterValues.payeeEmployeeId) return true;
  if (current.selectedCell !== initialRosterValues.selectedCell) return true;

  const initialMonthsStr = [...initialRosterValues.selectedMonths].sort().join(',');
  const currentMonthsStr = [...current.selectedMonths].sort().join(',');
  if (initialMonthsStr !== currentMonthsStr) return true;

  if (current.orderRef !== initialRosterValues.orderRef) return true;
  if (current.orderDate !== initialRosterValues.orderDate) return true;
  if (current.orderText !== initialRosterValues.orderText) return true;
  if (current.signingOfficer !== initialRosterValues.signingOfficer) return true;
  if (current.signingDesignation !== initialRosterValues.signingDesignation) return true;

  const initialCopiesStr = [...initialRosterValues.copies].join('\n');
  const currentCopiesStr = [...current.copies].join('\n');
  if (initialCopiesStr !== currentCopiesStr) return true;

  const initialEmpIds = Object.keys(initialRosterValues.opt1Assignments).sort();
  const currentEmpIds = Object.keys(current.opt1Assignments).sort();
  if (initialEmpIds.join(',') !== currentEmpIds.join(',')) return true;

  for (const empIdStr of initialEmpIds) {
    const empId = Number(empIdStr);
    const initialDates = [...(initialRosterValues.opt1Assignments[empId] || [])].sort().join(',');
    const currentDates = [...(current.opt1Assignments[empId] || [])].sort().join(',');
    if (initialDates !== currentDates) return true;
  }

  return false;
}

export async function loadArchivedOrderEditBundle(editRef: string) {
  const [empRes, cellRes, orderRes, dutiesRes] = await Promise.all([
    fetch('/api/employees'),
    fetch('/api/cells'),
    fetch('/api/office-orders'),
    fetch(`/api/duties?orderRef=${encodeURIComponent(editRef)}&includeArchived=true`),
  ]);

  const localEmps = await empRes.json();
  const localCells = await cellRes.json();
  const orders = await orderRes.json();
  const dbDutiesList = dutiesRes.ok ? await dutiesRes.json() : [];
  const dbDuties: Duty[] = Array.isArray(dbDutiesList) ? dbDutiesList : [];
  const sortedLocalEmps: Employee[] = Array.isArray(localEmps) ? sortEmployeesBySeniority(localEmps) : [];
  const matchingOrder: OfficeOrder | undefined = orders.find((o: OfficeOrder) => o.orderRef === editRef);

  if (!matchingOrder) {
    return { sortedLocalEmps, localCells, matchingOrder: undefined };
  }

  const orderDuties = matchingOrder.duties || [];
  const cat = matchingOrder.category as 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT';
  const matchedRep = sortedLocalEmps.find(
    (e: Employee) =>
      cleanOfficerNameForMatch(e.name) === cleanOfficerNameForMatch(matchingOrder.employeeName) ||
      (e.bankId && matchingOrder.employeeName.includes(e.bankId))
  );

  const matchedCell = matchingOrder.cellName
    ? localCells.find((c: Cell) => c.name === matchingOrder.cellName)
    : undefined;

  const orderMonthsSet = new Set<string>();
  orderDuties.forEach((group: OrderDuty) => {
    if (Array.isArray(group.dates)) {
      group.dates.forEach((date: string) => {
        if (date && date.includes('-')) {
          orderMonthsSet.add(date.substring(0, 7));
        }
      });
    }
  });
  const sortedMonths = Array.from(orderMonthsSet).sort();

  const assignments: Record<number, string[]> = {};
  const initialViewedMonths: Record<number, string> = {};
  const fallbackMonth = sortedMonths.length > 0 ? sortedMonths[0] : new Date().toISOString().substring(0, 7);

  orderDuties.forEach((group: OrderDuty) => {
    const matchedEmp = sortedLocalEmps.find(
      (e: Employee) =>
        e.id.toString() === group.employeeId?.toString() ||
        (e.bankId && group.employeeId && e.bankId.toString() === group.employeeId.toString()) ||
        cleanOfficerNameForMatch(e.name) === cleanOfficerNameForMatch(group.employeeName || '')
    );
    if (matchedEmp) {
      const dList = group.dates || [];
      assignments[matchedEmp.id] = dList;
      initialViewedMonths[matchedEmp.id] = dList.length > 0 && dList[0].includes('-') ? dList[0].substring(0, 7) : fallbackMonth;
    }
  });

  const reconstructedDuties = reconstructDutiesFromOrder(
    matchingOrder,
    sortedLocalEmps,
    dbDuties,
    matchedRep ? matchedRep.cellId : undefined
  );

  const nameMatches = matchedRep ? isNameMatchingRef(matchedRep.name, editRef) : false;

  return {
    sortedLocalEmps,
    localCells,
    matchingOrder,
    cat,
    matchedRep,
    matchedCell,
    sortedMonths,
    assignments,
    initialViewedMonths,
    reconstructedDuties,
    nameMatches,
  };
}

export function buildSaveOrderPayload(params: {
  orderRef: string;
  originalOrderRef?: string;
  isEditingArchive: boolean;
  orderDate: string;
  printCategory: 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT';
  payeeEmployeeId: string;
  employees: Employee[];
  cells: Cell[];
  selectedCell: string;
  duties: Duty[];
  printTableDuties: { employee: Employee; dates: string[]; description: string }[];
  orderText: string;
  signingOfficer: string;
  signingDesignation: string;
  copies: string[];
}) {
  const emp = params.employees.find(e => e.id.toString() === params.payeeEmployeeId);
  const payeeName = emp ? emp.name : 'Unknown';
  const matchedCellObj = params.cells.find(c => c.id.toString() === params.selectedCell);
  const cellName = matchedCellObj ? matchedCellObj.name : params.selectedCell === 'all' ? 'All Cells' : 'IT Department';

  return {
    orderRef: params.orderRef,
    originalOrderRef: params.isEditingArchive ? params.originalOrderRef : undefined,
    orderDate: params.orderDate,
    category: params.printCategory,
    employeeName: payeeName,
    cellName,
    status: params.isEditingArchive ? 'Modified' : 'Generated',
    duties: params.printTableDuties.map(group => ({
      employeeId: group.employee.id,
      employeeName: group.employee.name,
      designation: group.employee.designation,
      dates: group.dates,
      description: group.description,
    })),
    dutyIds: params.printTableDuties.flatMap(group => {
      const ids: number[] = [];
      group.dates.forEach(dStr => {
        const matchedDuty = params.duties.find(
          d => d.employee.id === group.employee.id && d.date === dStr && d.type === params.printCategory
        );
        if (matchedDuty && Number.isInteger(matchedDuty.id)) ids.push(matchedDuty.id);
      });
      return ids;
    }),
    content: {
      orderText: params.orderText,
      signingOfficer: params.signingOfficer,
      signingDesignation: params.signingDesignation,
      copies: params.copies,
      cellName,
    },
  };
}

export function buildOfficeOrderPdfPayload(params: {
  orderRef: string;
  orderDate: string;
  orderText: string;
  printTableDuties: { employee: Employee; dates: string[]; description: string }[];
  getFormattedDateList: (dates: string[]) => string;
  signingOfficer: string;
  signingDesignation: string;
  copies: string[];
  headerMode: 'with_header' | 'without_header';
  actionType: 'GENERATE_OFFICE_ORDER' | 'DOWNLOAD_OFFICE_ORDER_PDF' | 'PRINT_OFFICE_ORDER';
}) {
  return {
    orderRef: params.orderRef,
    orderDate: params.orderDate,
    orderText: params.orderText,
    duties: params.printTableDuties.map(group => ({
      employee: {
        name: group.employee.name,
        designation: getShortDesignation(group.employee.designation),
        bankId: group.employee.bankId || '',
      },
      datesFormatted: params.getFormattedDateList(group.dates),
      description: group.description,
    })),
    signingOfficer: params.signingOfficer,
    signingDesignation: params.signingDesignation,
    copies: params.copies,
    headerMode: params.headerMode,
    actionType: params.actionType,
  };
}

export function reconstructPreviewDutiesFromOrder(
  order: OfficeOrder,
  employees: Employee[],
  matchedRepCellId?: number
): Duty[] {
  const category = order.category as 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT';
  const { allowance1, allowance2, totalBill } = getCategoryAllowanceRates(category);
  const reconstructed: Duty[] = [];

  (order.duties || []).forEach((group: OrderDuty) => {
    const finalEmpId = typeof group.employeeId === 'string' ? parseInt(group.employeeId, 10) : group.employeeId;
    const matchedEmp = employees.find(e => e.id === finalEmpId);
    const datesList = group.dates || [];

    datesList.forEach((date: string) => {
      reconstructed.push({
        id: Math.random(),
        employeeId: finalEmpId || 0,
        date,
        type: category,
        description: group.description || null,
        allowance1,
        allowance2,
        totalBill,
        orderRef: order.orderRef,
        employee: matchedEmp || {
          id: finalEmpId || 0,
          name: group.employeeName || '',
          designation: group.designation || '',
          cellId: matchedRepCellId ?? 7,
          bankId: null,
          fileNo: null,
          mobile: null,
          cell: { id: matchedRepCellId ?? 7, name: group.cellName || 'General', description: null },
        },
      });
    });
  });

  return reconstructed;
}

export function getCategoryAllowanceRates(category: 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT') {
  if (category === 'HOLIDAY') {
    return { allowance1: 250, allowance2: 250, totalBill: 500 };
  }
  if (category === 'NIGHT_SHIFT') {
    return { allowance1: 600, allowance2: 400, totalBill: 1000 };
  }
  return { allowance1: 100, allowance2: 200, totalBill: 300 };
}

export function cleanOfficerNameForMatch(name: string): string {
  return (name || '')
    .replace(/^(জনাব|জনাবা|ডাঃ|ড\.)\s*/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function reconstructDutiesFromOrder(
  matchingOrder: OfficeOrder,
  localEmps: Employee[],
  dbDuties: Duty[],
  matchedRepCellId?: number
): Duty[] {
  const orderDuties = matchingOrder.duties || [];
  const category = matchingOrder.category as 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT';
  const { allowance1, allowance2, totalBill } = getCategoryAllowanceRates(category);
  const reconstructedDuties: Duty[] = [];

  orderDuties.forEach((group: OrderDuty) => {
    const matchedEmp = localEmps.find((e: Employee) =>
      e.id.toString() === group.employeeId?.toString() ||
      (e.bankId && group.employeeId && e.bankId.toString() === group.employeeId.toString()) ||
      cleanOfficerNameForMatch(e.name) === cleanOfficerNameForMatch(group.employeeName || '')
    );
    const finalEmpId = matchedEmp ? matchedEmp.id : Number(group.employeeId) || 0;
    const finalDates = group.dates || [];

    finalDates.forEach((date: string) => {
      const dbDuty = dbDuties.find(
        (d: Duty) => d.employeeId === finalEmpId && d.date === date && d.type === category
      );
      reconstructedDuties.push({
        id: dbDuty ? dbDuty.id : Math.random(),
        employeeId: finalEmpId,
        date,
        type: category,
        description: group.description || null,
        allowance1,
        allowance2,
        totalBill,
        employee: matchedEmp || {
          id: finalEmpId,
          name: group.employeeName,
          designation: group.designation,
          bankId: null,
          fileNo: null,
          mobile: null,
          cellId: matchedRepCellId ?? 7,
          cell: {
            id: matchedRepCellId ?? 7,
            name: matchingOrder.cellName || '',
            description: null,
          },
        },
      });
    });
  });

  return reconstructedDuties;
}

export async function syncAssociatedBillForOrder(params: {
  baseOrderRef: string;
  oldOrderRef?: string;
  printCategory: 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT';
  duties: Duty[];
  employees: Employee[];
  payeeEmployeeId: string;
  cells: Cell[];
  selectedCell: string;
  orderDate: string;
  signingOfficer: string;
  signingDesignation: string;
  selectedMonths: string[];
}) {
  const {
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
  } = params;

  try {
    const billRef = baseOrderRef + '/বিল';
    const oldBillRef = oldOrderRef ? oldOrderRef + '/বিল' : billRef;
    const ordersRes = await fetch('/api/office-orders');
    if (!ordersRes.ok) return;
    const orders = await ordersRes.json();
    const existingBill = orders.find(
      (o: OfficeOrder) => o.orderRef === billRef || (oldBillRef && o.orderRef === oldBillRef)
    );
    if (!existingBill) {
      logger.info('No existing bill found for this office order. Skipping bill update.');
      return;
    }

    const { allowance1: apyaonRate, allowance2: transportRate } = getCategoryAllowanceRates(printCategory);

    const summaries: Record<
      number,
      { name: string; designation: string; bankId: string; days: number; dates: string[] }
    > = {};
    const activeDuties = duties.filter(d => d.type === printCategory);
    activeDuties.forEach(d => {
      const empId = d.employeeId;
      if (!summaries[empId]) {
        summaries[empId] = {
          name: d.employee.name,
          designation: d.employee.designation,
          bankId: d.employee.bankId || '',
          days: 0,
          dates: [],
        };
      }
      summaries[empId].days += 1;
      if (!summaries[empId].dates.includes(d.date)) {
        summaries[empId].dates.push(d.date);
      }
    });

    const summariesPayload = Object.values(summaries).map(s => {
      const totalTransport = s.days * transportRate;
      const totalApyaon = s.days * apyaonRate;
      const empTotal = totalTransport + totalApyaon;
      return {
        name: s.name,
        designation: s.designation,
        bankId: s.bankId,
        days: s.days,
        apyaonRate,
        totalApyaon,
        totalTransport,
        grandTotal: empTotal,
        datesFormatted: s.dates
          .slice()
          .sort((a, b) => a.localeCompare(b))
          .map(d => toBanglaDigits(d.split('-').reverse().join('-')))
          .join(', '),
      };
    });

    const totalDaysAll = summariesPayload.reduce((sum, s) => sum + s.days, 0);
    const totalApyaonAll = summariesPayload.reduce((sum, s) => sum + s.totalApyaon, 0);
    const totalTransportAll = summariesPayload.reduce((sum, s) => sum + s.totalTransport, 0);
    const grandTotalPrintAll = totalApyaonAll + totalTransportAll;

    const emp = employees.find(e => e.id.toString() === payeeEmployeeId);
    const payeeName = emp ? emp.name : 'Unknown';

    const matchedCellObj = cells.find(c => c.id.toString() === selectedCell);
    const cellName = matchedCellObj ? matchedCellObj.name : selectedCell === 'all' ? 'All Cells' : 'IT Department';

    const billPayload = {
      orderRef: billRef,
      originalOrderRef: oldBillRef !== billRef ? oldBillRef : undefined,
      orderDate,
      category: 'BILL_' + printCategory,
      employeeName: payeeName,
      cellName,
      duties: summariesPayload.map(s => ({
        employeeId: s.bankId,
        employeeName: s.name,
        designation: s.designation,
        days: s.days,
        apyaonRate: s.apyaonRate,
        totalApyaon: s.totalApyaon,
        totalTransport: s.totalTransport,
        grandTotal: s.grandTotal,
        datesFormatted: s.datesFormatted,
      })),
      dutyIds: activeDuties.map(d => d.id).filter(Number.isInteger),
      content: {
        openingParagraph: `T24 Online Banking Software Customization এবং Development সংক্রান্ত কার্যাদি সুচারুরূপে সম্পাদনের নিমিত্তে অত্র ডিপার্টমেন্টের কর্মকর্তাদের নামের পাশে বর্ণিত তারিখে অতিরিক্ত কাজ সম্পন্ন করায় বিধি মোতাবেক আপ্যায়ন ও যাতায়াত ভাতা প্রদানের বিল মঞ্জুর করা হলো।`,
        totalDays: totalDaysAll,
        totalApyaon: totalApyaonAll,
        totalTransport: totalTransportAll,
        grandTotal: grandTotalPrintAll,
        grandTotalInWords: getBanglaNumberWords(grandTotalPrintAll),
        signingOfficer,
        signingDesignation,
        subjectText: `অতিরিক্ত কাজের আপ্যায়ন ও যাতায়াত ভাতার মঞ্জুরীপত্র ও বিল প্রস্তুত প্রসঙ্গে।`,
        backingOrderRef: baseOrderRef,
      },
    };

    await fetch('/api/office-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(billPayload),
    });

    const formatMonthName = (monthStr: string) => {
      const [year, month] = monthStr.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1, 1);
      const monthName = date.toLocaleString('en-US', { month: 'long' });
      return `${monthName}-${year}`;
    };

    const billingMonthString =
      selectedMonths.length > 0
        ? selectedMonths.map(formatMonthName).join(', ')
        : formatMonthName(new Date().toISOString().substring(0, 7));

    const pdfPayload = {
      billingMonth: billingMonthString,
      openingParagraph: billPayload.content.openingParagraph,
      summaries: summariesPayload,
      totalDays: totalDaysAll,
      totalApyaon: totalApyaonAll,
      totalTransport: totalTransportAll,
      grandTotal: grandTotalPrintAll,
      grandTotalInWords: billPayload.content.grandTotalInWords,
      signingOfficer,
      signingDesignation,
      representativeName: payeeName,
      representativeDesignation: emp ? emp.designation : 'Unknown',
      subjectText: billPayload.content.subjectText,
      billDate: orderDate,
      transportRate,
      apyaonRate,
      totalTransportInWords: getBanglaNumberWords(totalTransportAll),
      totalApyaonInWords: getBanglaNumberWords(totalApyaonAll),
      billRef,
    };

    await fetch('/api/documents/generate-bill-memo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pdfPayload),
    });

    logger.info('Associated bill and PDF updated successfully!');
  } catch (err) {
    logger.error('Failed to update associated bill:', err);
  }
}
