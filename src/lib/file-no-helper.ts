import { toBanglaDigits } from './bengali-converter';

const FILE_NO_TOKEN_MAP: Array<[RegExp, string]> = [
  [/\bSSPO\b/gi, 'এসএসপিও'],
  [/\bSNPO\b/gi, 'এসএনপিও'],
  [/\bSPO\b/gi, 'এসপিও'],
  [/\bPO\b/gi, 'পিও'],
  [/\bSEO\b/gi, 'এসইও'],
  [/\bDGM\b/gi, 'ডিজিএম'],
  [/\bAGM\b/gi, 'এজিএম'],
  [/\bGM\b/gi, 'জিএম'],
  [/\bSO\b/gi, 'এসও'],
  [/\bEO\b/gi, 'ইও'],
  [/\bO(?=\s*[-(])/gi, 'ও'],
  [/\bCom\b/gi, 'কম'],
  [/\bGen\b/gi, 'জেন'],
  [/\bTech\b/gi, 'টেক'],
  [/\bIT\b/gi, 'আইটি'],
];

/**
 * Converts mixed/English Janata Bank personal file numbers
 * (e.g. `SO(Com)-14519`, `SPO(Com)-4555`, `PO(Com)-5979`) into clean Bangla
 * (`এসও(কম)-১৪৫১৯`, `এসপিও(কম)-৪৫৫৫`, `পিও(কম)-৫৯৭৯`).
 */
export function formatFileNoToBangla(fileNo: string | null | undefined): string {
  if (!fileNo || !fileNo.trim()) return '';
  let result = fileNo.trim();
  for (const [pattern, replacement] of FILE_NO_TOKEN_MAP) {
    result = result.replace(pattern, replacement);
  }
  return toBanglaDigits(result);
}

export function resolveEmployeeFileNoBn(emp: {
  fileNo?: string | null;
  fileNoBn?: string | null;
} | null | undefined): string {
  if (!emp) return '';
  if (emp.fileNoBn && emp.fileNoBn.trim()) {
    return formatFileNoToBangla(emp.fileNoBn);
  }
  return formatFileNoToBangla(emp.fileNo);
}
