import { OfficeOrder, OrderDuty, ReportData, Employee, compareBillingEntriesBySeniority } from '../types';

export interface EmployeeBreakdownRecord {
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

export interface PayeeSummaryRecord {
  payeeName: string;
  designation: string;
  billCount: number;
  transportAllowance: number;
  apyaonAllowance: number;
  grandTotal: number;
}

export function computeReportData(
  archivedOrders: OfficeOrder[],
  reportDate: string,
  employees: Employee[] = []
): ReportData {
  const targetBills = archivedOrders.filter(
    o => o.category?.startsWith('BILL_') && o.orderDate === reportDate && o.status !== 'Deleted'
  );

  const totalBillsCount = targetBills.length;
  const cleanName = (n: string) =>
    (n || '')
      .normalize('NFC')
      .replace(/\u09DF/g, '\u09AF\u09BC')
      .replace(/^(জনাব|জনাবা|ডাঃ|ড\.)\s*/, '')
      .replace(/\s*\([^)]*\)\s*$/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

  const findMatchedEmployee = (duty: OrderDuty): Employee | undefined => {
    if (!employees || employees.length === 0) return undefined;
    const rawEmpId = duty.employeeId != null ? String(duty.employeeId).trim() : '';
    const dutyNameNorm = cleanName(duty.employeeName || duty.name || '');

    return employees.find(e => {
      if (rawEmpId) {
        if (e.bankId && e.bankId.trim().toLowerCase() === rawEmpId.toLowerCase()) return true;
        if (String(e.id) === rawEmpId) return true;
      }
      return dutyNameNorm.length > 0 && cleanName(e.name) === dutyNameNorm;
    });
  };

  const empMap = new Map<string, EmployeeBreakdownRecord>();

  targetBills.forEach(bill => {
    let dutiesList: OrderDuty[] = (bill.duties as OrderDuty[]) || [];
    if (dutiesList.length === 0 && bill.dutiesJson) {
      try {
        dutiesList = JSON.parse(bill.dutiesJson);
      } catch (e) {
        console.error('Failed to parse bill dutiesJson in report:', e);
      }
    }

    const isLateSitting = bill.category === 'BILL_LATE_SITTING';
    const isHoliday = bill.category === 'BILL_HOLIDAY';
    const isNight = bill.category === 'BILL_NIGHT_SHIFT';

    dutiesList.forEach(duty => {
      const name = duty.employeeName || duty.name || '';
      const matchedEmp = findMatchedEmployee(duty);
      const designation = matchedEmp?.designation || duty.designation || '';
      const resolvedBankId =
        matchedEmp?.bankId ||
        duty.bankId ||
        (duty.employeeId != null ? String(duty.employeeId) : null);
      const resolvedFileNo = matchedEmp?.fileNo || duty.fileNo || null;

      const days = Number(duty.days || (duty.dates && duty.dates.length) || 0);
      const transport = Number(duty.totalTransport || 0);
      const apyaon = Number(duty.totalApyaon || 0);
      const total = Number(duty.grandTotal || transport + apyaon || 0);

      const empKey = cleanName(name);

      if (!empMap.has(empKey)) {
        empMap.set(empKey, {
          employeeName: name,
          designation,
          bankId: resolvedBankId,
          fileNo: resolvedFileNo,
          lateSittingDays: 0,
          lateSittingAmount: 0,
          holidayDays: 0,
          holidayAmount: 0,
          nightShiftDays: 0,
          nightShiftAmount: 0,
          totalDays: 0,
          grandTotal: 0,
        });
      } else {
        const existing = empMap.get(empKey)!;
        if (!existing.bankId && resolvedBankId) existing.bankId = resolvedBankId;
        if (!existing.fileNo && resolvedFileNo) existing.fileNo = resolvedFileNo;
        if (!existing.designation && designation) existing.designation = designation;
      }

      const record = empMap.get(empKey)!;
      record.totalDays += days;
      record.grandTotal += total;

      if (isLateSitting) {
        record.lateSittingDays += days;
        record.lateSittingAmount += total;
      } else if (isHoliday) {
        record.holidayDays += days;
        record.holidayAmount += total;
      } else if (isNight) {
        record.nightShiftDays += days;
        record.nightShiftAmount += total;
      }
    });
  });

  const employeesBreakdown = Array.from(empMap.values()).sort(compareBillingEntriesBySeniority);

  const totalLateDays = employeesBreakdown.reduce((sum, r) => sum + r.lateSittingDays, 0);
  const totalLateAmount = employeesBreakdown.reduce((sum, r) => sum + r.lateSittingAmount, 0);
  const totalHolidayDays = employeesBreakdown.reduce((sum, r) => sum + r.holidayDays, 0);
  const totalHolidayAmount = employeesBreakdown.reduce((sum, r) => sum + r.holidayAmount, 0);
  const totalNightDays = employeesBreakdown.reduce((sum, r) => sum + r.nightShiftDays, 0);
  const totalNightAmount = employeesBreakdown.reduce((sum, r) => sum + r.nightShiftAmount, 0);
  const totalDaysSum = employeesBreakdown.reduce((sum, r) => sum + r.totalDays, 0);
  const grandTotalSum = employeesBreakdown.reduce((sum, r) => sum + r.grandTotal, 0);

  const calculatedApyaon = totalLateDays * 100 + totalHolidayDays * 250 + totalNightDays * 600;
  const calculatedTransport = totalLateDays * 200 + totalHolidayDays * 250 + totalNightDays * 400;

  const payeeMap = new Map<string, PayeeSummaryRecord>();

  targetBills.forEach(bill => {
    const payeeName = bill.employeeName || 'অজ্ঞাত কর্মকর্তা';
    const designation = bill.content?.representativeDesignation || '';

    let dutiesList: OrderDuty[] = (bill.duties as OrderDuty[]) || [];
    if (dutiesList.length === 0 && bill.dutiesJson) {
      try {
        dutiesList = JSON.parse(bill.dutiesJson);
      } catch (e) {
        console.error('Failed to parse bill dutiesJson in reportData:', e);
      }
    }

    const isLateSitting = bill.category === 'BILL_LATE_SITTING';
    const isHoliday = bill.category === 'BILL_HOLIDAY';
    const isNight = bill.category === 'BILL_NIGHT_SHIFT';

    let billTransport = 0;
    let billApyaon = 0;
    let billGrandTotal = 0;

    dutiesList.forEach(duty => {
      const days = Number(duty.days || (duty.dates && duty.dates.length) || 0);
      let transport = Number(duty.totalTransport || 0);
      let apyaon = Number(duty.totalApyaon || 0);
      let total = Number(duty.grandTotal || transport + apyaon || 0);

      if (!transport || !apyaon || total === 0) {
        if (isLateSitting) {
          apyaon = days * 100;
          transport = days * 200;
          total = days * 300;
        } else if (isHoliday) {
          apyaon = days * 250;
          transport = days * 250;
          total = days * 500;
        } else if (isNight) {
          apyaon = days * 600;
          transport = days * 400;
          total = days * 1000;
        }
      }

      billTransport += transport;
      billApyaon += apyaon;
      billGrandTotal += total;
    });

    if (billGrandTotal === 0 && bill.content?.grandTotal) {
      billGrandTotal = bill.content.grandTotal;
      if (isLateSitting) {
        billApyaon = Math.round(billGrandTotal / 3);
        billTransport = billGrandTotal - billApyaon;
      } else if (isHoliday) {
        billApyaon = Math.round(billGrandTotal / 2);
        billTransport = billGrandTotal - billApyaon;
      } else if (isNight) {
        billApyaon = Math.round(billGrandTotal * 0.6);
        billTransport = billGrandTotal - billApyaon;
      }
    }

    const key = payeeName.trim().toLowerCase();
    if (!payeeMap.has(key)) {
      payeeMap.set(key, {
        payeeName,
        designation,
        billCount: 0,
        transportAllowance: 0,
        apyaonAllowance: 0,
        grandTotal: 0,
      });
    }

    const record = payeeMap.get(key)!;
    record.billCount += 1;
    record.transportAllowance += billTransport;
    record.apyaonAllowance += billApyaon;
    record.grandTotal += billGrandTotal;

    if (!record.designation && designation) {
      record.designation = designation;
    }
  });

  const payeesSummary = Array.from(payeeMap.values()).sort((a, b) => b.grandTotal - a.grandTotal);

  return {
    totalBillsCount,
    totalDays: totalDaysSum,
    grandTotal: grandTotalSum,
    grandTotalSum,
    totalDaysSum,
    totalTransport: calculatedTransport,
    totalApyaon: calculatedApyaon,
    lateSittingAmount: totalLateAmount,
    holidayAmount: totalHolidayAmount,
    nightShiftAmount: totalNightAmount,
    totalLateDays,
    totalLateAmount,
    totalHolidayDays,
    totalHolidayAmount,
    totalNightDays,
    totalNightAmount,
    employeesBreakdown,
    payeesSummary,
  };
}

export function computeLedgerMetrics(ledgerActiveOfficeOrders: OfficeOrder[], selectedCategory: string) {
  let totalLateSittingBill = 0;
  let totalLateAllowance1 = 0;
  let totalLateAllowance2 = 0;
  let totalHolidayBill = 0;
  let totalHolidayAllowance1 = 0;
  let totalHolidayAllowance2 = 0;
  let totalNightBill = 0;
  let totalNightAllowance1 = 0;
  let totalNightAllowance2 = 0;
  let grandTotal = 0;

  ledgerActiveOfficeOrders.forEach(order => {
    if (selectedCategory !== 'all' && order.category !== selectedCategory) return;
    let dutiesList: OrderDuty[] = order.duties || [];
    if (dutiesList.length === 0 && order.dutiesJson) {
      try {
        dutiesList = JSON.parse(order.dutiesJson);
      } catch (e) {
        console.error(e);
      }
    }

    dutiesList.forEach((d: OrderDuty) => {
      const days = Array.isArray(d.dates) ? d.dates.length : d.days || 0;
      let tRate = 200;
      let aRate = 100;
      if (order.category === 'HOLIDAY') {
        tRate = 250;
        aRate = 250;
      } else if (order.category === 'NIGHT_SHIFT') {
        tRate = 400;
        aRate = 600;
      }

      const totalApyaon = d.totalApyaon !== undefined && d.totalApyaon > 0 ? d.totalApyaon : days * aRate;
      const totalTransport = d.totalTransport !== undefined && d.totalTransport > 0 ? d.totalTransport : days * tRate;
      const itemGrandTotal =
        d.grandTotal !== undefined && d.grandTotal > 0 ? d.grandTotal : totalApyaon + totalTransport;

      grandTotal += itemGrandTotal;
      if (order.category === 'LATE_SITTING') {
        totalLateSittingBill += itemGrandTotal;
        totalLateAllowance1 += totalApyaon;
        totalLateAllowance2 += totalTransport;
      } else if (order.category === 'HOLIDAY') {
        totalHolidayBill += itemGrandTotal;
        totalHolidayAllowance1 += totalApyaon;
        totalHolidayAllowance2 += totalTransport;
      } else if (order.category === 'NIGHT_SHIFT') {
        totalNightBill += itemGrandTotal;
        totalNightAllowance1 += totalApyaon;
        totalNightAllowance2 += totalTransport;
      }
    });
  });

  return {
    totalLateSittingBill,
    totalLateAllowance1,
    totalLateAllowance2,
    totalHolidayBill,
    totalHolidayAllowance1,
    totalHolidayAllowance2,
    totalNightBill,
    totalNightAllowance1,
    totalNightAllowance2,
    grandTotal,
  };
}
