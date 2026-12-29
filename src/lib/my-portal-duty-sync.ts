import { toEnglishDigits } from './bengali-converter';
import { parseDateToIsoKey } from './print-helpers';

export type DutyCategory = 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT';

export interface PortalEmployeeTarget {
  id: number;
  name: string;
  nameEn?: string | null;
  bankId?: string | null;
}

export interface PortalRawDutyRecord {
  id: number;
  employeeId?: number;
  type: string;
  date: string;
  description?: string | null;
  allowance1?: number;
  allowance2?: number;
  totalBill?: number;
  orderRef?: string | null;
  orderDate?: string | null;
  createdAt?: Date | string | null;
}

export interface PortalOfficeOrderEntry {
  employeeId?: string | number | null;
  bankId?: string | number | null;
  employeeName?: string | null;
  name?: string | null;
  dates?: unknown;
  datesFormatted?: string | null;
  date?: string | null;
  description?: string | null;
  days?: number;
  totalApyaon?: number;
  totalTransport?: number;
  grandTotal?: number;
}

export interface PortalOfficeOrderRecord {
  id: number;
  orderRef: string;
  orderDate: string;
  category: string;
  dutiesJson?: string | null;
  duties?: PortalOfficeOrderEntry[];
}

export interface PortalUnifiedDuty {
  id: number;
  employeeId: number;
  type: DutyCategory;
  date: string;
  description: string | null;
  allowance1: number;
  allowance2: number;
  totalBill: number;
  orderRef: string | null;
  orderDate: string | null;
  source?: 'DB' | 'OFFICE_ORDER' | 'BILL';
}

export interface PortalMonthlyLedgerItem {
  month: string;
  allowance1: number;
  allowance2: number;
  totalBill: number;
}

export function getBankIdVariantsPure(val: string | number | null | undefined): string[] {
  if (val === null || val === undefined) return [];
  const clean = toEnglishDigits(String(val)).trim();
  if (!clean) return [];

  const variants = new Set<string>();
  variants.add(clean.toLowerCase());

  if (/^\d+$/.test(clean) && clean.length <= 6) {
    variants.add(clean.padStart(6, '0').toLowerCase());
    const stripped = clean.replace(/^0+/, '');
    if (stripped) {
      variants.add(stripped.toLowerCase());
    }
  }
  return Array.from(variants);
}

export function cleanPersonNamePure(name: string | null | undefined): string {
  if (!name) return '';
  return name
    .replace(/^(জনাবা|জনাব|ডাঃ|ড\.|mr\.?|mrs\.?|ms\.?|md\.?)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function resolveDutyTypeFromCategory(category: string | null | undefined): DutyCategory | null {
  const upper = String(category || '').toUpperCase().trim();
  if (upper === 'LATE_SITTING' || upper === 'BILL_LATE_SITTING') return 'LATE_SITTING';
  if (upper === 'HOLIDAY' || upper === 'BILL_HOLIDAY') return 'HOLIDAY';
  if (upper === 'NIGHT_SHIFT' || upper === 'BILL_NIGHT_SHIFT') return 'NIGHT_SHIFT';
  return null;
}

export function getStandardDutyAllowances(type: DutyCategory): {
  allowance1: number;
  allowance2: number;
  totalBill: number;
} {
  switch (type) {
    case 'HOLIDAY':
      return { allowance1: 250, allowance2: 250, totalBill: 500 };
    case 'NIGHT_SHIFT':
      return { allowance1: 600, allowance2: 400, totalBill: 1000 };
    case 'LATE_SITTING':
    default:
      return { allowance1: 100, allowance2: 200, totalBill: 300 };
  }
}

export function normalizeSingleDateToIso(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const normalizedSlash = toEnglishDigits(String(raw)).replace(/\//g, '-').trim();
  if (!normalizedSlash) return null;
  const iso = parseDateToIsoKey(normalizedSlash);
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return iso;
  }
  return null;
}

export function extractIsoDatesFromOrderEntry(entry: PortalOfficeOrderEntry): string[] {
  const found = new Set<string>();

  if (Array.isArray(entry.dates)) {
    for (const d of entry.dates) {
      if (typeof d === 'string') {
        const iso = normalizeSingleDateToIso(d);
        if (iso) found.add(iso);
      }
    }
  }

  if (typeof entry.datesFormatted === 'string' && entry.datesFormatted.trim()) {
    const parts = entry.datesFormatted
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const part of parts) {
      const iso = normalizeSingleDateToIso(part);
      if (iso) found.add(iso);
    }
  }

  if (typeof entry.date === 'string' && entry.date.trim()) {
    const iso = normalizeSingleDateToIso(entry.date);
    if (iso) found.add(iso);
  }

  return Array.from(found).sort((a, b) => a.localeCompare(b));
}

export function parseOrderDutiesJson(order: PortalOfficeOrderRecord): PortalOfficeOrderEntry[] {
  if (Array.isArray(order.duties)) return order.duties;
  if (!order.dutiesJson) return [];
  try {
    const parsed = JSON.parse(order.dutiesJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function matchesPortalEmployeeEntry(
  entry: PortalOfficeOrderEntry,
  targets: PortalEmployeeTarget[]
): boolean {
  if (targets.length === 0) return false;

  const targetIds = new Set<string>();
  const targetBankIds = new Set<string>();
  const targetNames = new Set<string>();

  for (const t of targets) {
    targetIds.add(String(t.id));
    for (const v of getBankIdVariantsPure(t.bankId)) {
      targetBankIds.add(v);
    }
    const bnClean = cleanPersonNamePure(t.name);
    if (bnClean) targetNames.add(bnClean);
    const enClean = cleanPersonNamePure(t.nameEn);
    if (enClean) targetNames.add(enClean);
  }

  if (entry.employeeId !== null && entry.employeeId !== undefined && String(entry.employeeId).trim() !== '') {
    const rawEmpId = String(entry.employeeId).trim();
    if (targetIds.has(rawEmpId)) return true;
    for (const v of getBankIdVariantsPure(rawEmpId)) {
      if (targetBankIds.has(v)) return true;
    }
  }

  if (entry.bankId !== null && entry.bankId !== undefined && String(entry.bankId).trim() !== '') {
    for (const v of getBankIdVariantsPure(entry.bankId)) {
      if (targetBankIds.has(v)) return true;
    }
  }

  const entryName = cleanPersonNamePure(entry.employeeName || entry.name);
  if (entryName && targetNames.has(entryName)) {
    return true;
  }

  return false;
}

export function mergePortalDutiesWithOrdersAndBills(params: {
  primaryEmployeeId: number;
  targets: PortalEmployeeTarget[];
  dbDuties: PortalRawDutyRecord[];
  officeOrders: PortalOfficeOrderRecord[];
}): PortalUnifiedDuty[] {
  const { primaryEmployeeId, targets, dbDuties, officeOrders } = params;
  const dutyMap = new Map<string, PortalUnifiedDuty>();

  // 1. Seed with real DB duty rows
  for (const d of dbDuties) {
    const resolvedType = resolveDutyTypeFromCategory(d.type);
    const isoDate = normalizeSingleDateToIso(d.date);
    if (!resolvedType || !isoDate) continue;

    const rates = getStandardDutyAllowances(resolvedType);
    const key = `${isoDate}::${resolvedType}`;
    const existing = dutyMap.get(key);

    if (!existing) {
      dutyMap.set(key, {
        id: d.id,
        employeeId: d.employeeId || primaryEmployeeId,
        type: resolvedType,
        date: isoDate,
        description: d.description ?? null,
        allowance1: typeof d.allowance1 === 'number' ? d.allowance1 : rates.allowance1,
        allowance2: typeof d.allowance2 === 'number' ? d.allowance2 : rates.allowance2,
        totalBill: typeof d.totalBill === 'number' ? d.totalBill : rates.totalBill,
        orderRef: d.orderRef || null,
        orderDate: d.orderDate || null,
        source: 'DB',
      });
    } else if (!existing.orderRef && d.orderRef) {
      existing.orderRef = d.orderRef;
    }
  }

  // 2. Process Bills first (BILL_*), then standard Office Orders (LATE_SITTING, HOLIDAY, NIGHT_SHIFT)
  const billOrders = officeOrders
    .filter((o) => String(o.category || '').toUpperCase().startsWith('BILL_'))
    .sort((a, b) => (b.orderDate || '').localeCompare(a.orderDate || ''));

  const regularOrders = officeOrders
    .filter((o) => !String(o.category || '').toUpperCase().startsWith('BILL_'))
    .sort((a, b) => (b.orderDate || '').localeCompare(a.orderDate || ''));

  let syntheticIdCounter = -1;

  const applyOrderList = (orders: PortalOfficeOrderRecord[], isBill: boolean) => {
    for (const order of orders) {
      const dutyType = resolveDutyTypeFromCategory(order.category);
      if (!dutyType) continue;

      const entries = parseOrderDutiesJson(order);
      for (const entry of entries) {
        if (!matchesPortalEmployeeEntry(entry, targets)) continue;

        const isoDates = extractIsoDatesFromOrderEntry(entry);
        const rates = getStandardDutyAllowances(dutyType);

        for (const isoDate of isoDates) {
          const key = `${isoDate}::${dutyType}`;
          const existing = dutyMap.get(key);

          if (existing) {
            // Enrich existing record: Bills provide authoritative orderDate & finalized orderRef
            if (isBill) {
              existing.orderRef = order.orderRef || existing.orderRef;
              existing.orderDate = order.orderDate || existing.orderDate;
            } else if (!existing.orderRef) {
              existing.orderRef = order.orderRef || null;
            }
            if (!existing.description && entry.description) {
              existing.description = entry.description;
            }
          } else {
            dutyMap.set(key, {
              id: syntheticIdCounter--,
              employeeId: primaryEmployeeId,
              type: dutyType,
              date: isoDate,
              description: entry.description || null,
              allowance1: rates.allowance1,
              allowance2: rates.allowance2,
              totalBill: rates.totalBill,
              orderRef: order.orderRef || null,
              orderDate: isBill ? (order.orderDate || null) : null,
              source: isBill ? 'BILL' : 'OFFICE_ORDER',
            });
          }
        }
      }
    }
  };

  applyOrderList(billOrders, true);
  applyOrderList(regularOrders, false);

  const typePriority: Record<DutyCategory, number> = {
    LATE_SITTING: 1,
    HOLIDAY: 2,
    NIGHT_SHIFT: 3,
  };

  return Array.from(dutyMap.values()).sort((a, b) => {
    const cmp = b.date.localeCompare(a.date);
    if (cmp !== 0) return cmp;
    return (typePriority[a.type] || 99) - (typePriority[b.type] || 99);
  });
}

export function computeMonthlyLedgerFromDuties(
  dutiesList: Array<{ date: string; allowance1?: number; allowance2?: number; totalBill?: number }>
): PortalMonthlyLedgerItem[] {
  const byMonth = new Map<string, PortalMonthlyLedgerItem>();

  for (const d of dutiesList) {
    const iso = normalizeSingleDateToIso(d.date);
    if (!iso) continue;
    const month = iso.substring(0, 7);
    const existing = byMonth.get(month) || {
      month,
      allowance1: 0,
      allowance2: 0,
      totalBill: 0,
    };
    existing.allowance1 += Number(d.allowance1 || 0);
    existing.allowance2 += Number(d.allowance2 || 0);
    existing.totalBill += Number(d.totalBill || 0);
    byMonth.set(month, existing);
  }

  return Array.from(byMonth.values()).sort((a, b) => b.month.localeCompare(a.month));
}
