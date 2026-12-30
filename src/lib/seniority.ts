/**
 * Seniority Helper Utility for Janata Bank Employees
 */

export interface EmployeeSortable {
  bankId?: string | null;
  fileNo?: string | null;
  designation?: string | null;
  name?: string | null;
}

export const parseNumberStr = (str: string | null | undefined): number => {
  if (!str) return NaN;
  const banglaToEnglishMap: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
  };
  const engStr = String(str).replace(/[০-৯]/g, (d) => banglaToEnglishMap[d] || d);
  const cleanStr = engStr.replace(/[^0-9]/g, '');
  const num = parseInt(cleanStr, 10);
  return isNaN(num) ? NaN : num;
};

/**
 * Normalizes Bengali Unicode lookalikes (`য়` U+09DF vs `য়` U+09AF+U+09BC, etc.)
 * so designation string checks treat both spellings identically.
 */
function normalizeDesignationForRank(designation: string | null | undefined): string {
  return (designation || '')
    .normalize('NFC')
    .replace(/\u09AF\u09BC/g, '\u09DF')
    .replace(/\u09A1\u09BC/g, '\u09DC')
    .replace(/\u09A2\u09BC/g, '\u09DD')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

function includesNormalized(normalizedTarget: string, ...terms: string[]): boolean {
  return terms.some((term) => normalizedTarget.includes(normalizeDesignationForRank(term)));
}

export const getDesignationRank = (designation: string | null | undefined): number => {
  const d = normalizeDesignationForRank(designation);
  if (!d) return 99;

  // Rank 0: Executives (DGM / AGM)
  if (includesNormalized(d, 'ডিজিএম', 'DGM', 'উপ-মহাব্যবস্থাপক', 'এজিএম', 'AGM', 'সহকারী মহাব্যবস্থাপক')) {
    return 0;
  }

  // Rank 1: Senior Principal Officer (SPO / SSPO)
  if (includesNormalized(d, 'এসএসপিও', 'SSPO', 'এসপিও', 'SPO', 'SENIOR PRINCIPAL', 'সিনিয়র প্রিন্সিপাল')) {
    return 1;
  }

  // Rank 2: Principal Officer (PO / SNPO)
  if (includesNormalized(d, 'এসএনপিও', 'SNPO', 'পিও', 'PO', 'PRINCIPAL', 'প্রিন্সিপাল')) {
    return 2;
  }

  // Rank 3: Senior Officer / Senior Officer-IT (SO / SO-IT / SP)
  if (includesNormalized(d, 'এসো', 'এসও', 'SO', 'SENIOR OFFICER', 'সিনিয়র অফিসার', 'সিনিয়র প্রোগ্রামার', 'SENIOR PROGRAMMER')) {
    return 3;
  }

  // Rank 4: Officer / Officer-IT / Programmer
  if (
    includesNormalized(d, 'ও-আইটি', 'O-IT', 'অফিসার', 'OFFICER', 'প্রোগ্রামার', 'PROGRAMMER') ||
    /\bও\b/.test(d)
  ) {
    return 4;
  }

  return 99; // Fallback for other roles/designations
};

/**
 * Canonical comparator for employee seniority:
 * 1. Designation Rank (SPO > PO > SO-IT > O-IT).
 * 2. Within same rank: Bank ID (numeric ascending).
 * 3. Missing/equal Bank ID: File No (numeric ascending).
 * 4. Fallback: Name (localeCompare).
 */
export function compareEmployeesBySeniority(a: EmployeeSortable, b: EmployeeSortable): number {
  const rankA = getDesignationRank(a.designation);
  const rankB = getDesignationRank(b.designation);
  if (rankA !== rankB) return rankA - rankB;

  const bankA = parseNumberStr(a.bankId);
  const bankB = parseNumberStr(b.bankId);
  const hasBankA = !isNaN(bankA);
  const hasBankB = !isNaN(bankB);

  if (hasBankA && hasBankB) {
    if (bankA !== bankB) return bankA - bankB;
  } else if (hasBankA) {
    return -1;
  } else if (hasBankB) {
    return 1;
  }

  const fileA = parseNumberStr(a.fileNo);
  const fileB = parseNumberStr(b.fileNo);
  const hasFileA = !isNaN(fileA);
  const hasFileB = !isNaN(fileB);

  if (hasFileA && hasFileB) {
    if (fileA !== fileB) return fileA - fileB;
  } else if (hasFileA) {
    return -1;
  } else if (hasFileB) {
    return 1;
  }

  return (a.name || '').localeCompare(b.name || '');
}

/**
 * Custom seniority sorting logic for employees.
 */
export function sortEmployeesBySeniority<T extends EmployeeSortable>(list: T[]): T[] {
  if (!Array.isArray(list) || list.length <= 1) return list;
  return [...list].sort(compareEmployeesBySeniority);
}
