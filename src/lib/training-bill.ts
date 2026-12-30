import { getBanglaNumberWords, toBanglaDigits } from './bengali-converter';
import { Holiday, isNonWorkingDay } from './leave-calculator';

export type TrainingMode = 'OFFLINE' | 'ONLINE';
export type TrainingScope = 'DEPARTMENTAL' | 'NON_DEPARTMENTAL';
export type TrainingLocationType = 'HEAD_OFFICE' | 'OTHER';
export type TrainingDurationMode = 'SINGLE' | 'MULTIPLE';
export type TrainingExpenseType = 'CONVEYANCE' | 'OTHER';

export const DEFAULT_TRAINING_DEPARTMENT =
  'আইটি প্রোকিউরমেন্ট, সিকিউরিটি, কমপ্লায়েন্স ও মেইনটেন্যান্স ডিপার্টমেন্ট';

export const DEPARTMENTAL_TRAINING_PRESETS = [
  'আইটি প্রোকিউরমেন্ট, সিকিউরিটি, কমপ্লায়েন্স ও মেইনটেন্যান্স ডিপার্টমেন্ট',
  'অনলাইন ব্যাংকিং ডিপার্টমেন্ট',
  'আইসিটি (সিস্টেমস) ডিপার্টমেন্ট',
  'আইসিটি (অপারেশনস) ডিপার্টমেন্ট',
];

export const HEAD_OFFICE_LOCATION_LABEL = 'জনতা ব্যাংক পিএলসি., প্রধান কার্যালয়, ঢাকা';
export const HEAD_OFFICE_LOCATION_LOCATIVE = 'জনতা ব্যাংক পিএলসি., প্রধান কার্যালয়, ঢাকাতে';

export function stripWrappingQuotes(value: string | null | undefined): string {
  if (!value) return '';
  return value.trim().replace(/^[“"'‘]+|[”"'’]+$/g, '').trim();
}

export function formatTrainingSlashDateBn(isoDate: string | null | undefined): string {
  if (!isoDate) return '';
  const match = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return toBanglaDigits(isoDate);
  const [, year, month, day] = match;
  return toBanglaDigits(`${day}/${month}/${year}`);
}

export function formatPaddedBanglaCount(num: number): string {
  const safe = Math.max(1, Math.round(num || 1));
  return toBanglaDigits(String(safe).padStart(2, '0'));
}

export function getBanglaCountWord(num: number): string {
  const safe = Math.max(0, Math.round(num || 0));
  return getBanglaNumberWords(safe)
    .replace(/\s*টাকা\s*মাত্র\s*$/, '')
    .replace(/\s+শত/g, 'শত')
    .trim();
}

export function formatBanglaCurrencyNumber(amount: number): string {
  const safe = Math.max(0, Math.round(Number(amount) || 0));
  const formatted = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(safe);
  return toBanglaDigits(formatted);
}

export function appendBengaliLocative(venue: string): string {
  const trimmed = venue.trim();
  if (!trimmed) return '';
  if (/(তে|য়ে|য়|এ)$/.test(trimmed)) return trimmed;
  if (trimmed.endsWith('ঢাকা')) return `${trimmed}তে`;
  if (/[ািীুূেৈোৌ]$/.test(trimmed)) return `${trimmed}তে`;
  return `${trimmed}-এ`;
}

export interface VenueParams {
  trainingScope: TrainingScope;
  departmentName: string;
  locationType: TrainingLocationType;
  customLocation?: string | null;
}

/**
 * Pure office/branch/venue name for Table Column 2 (`অফিস/কার্যালয়/শাখা/স্থানের নাম`),
 * without locative suffixes (`তে`/`-এ`).
 */
export function buildTrainingOfficeLocationText(params: VenueParams): string {
  const dept = params.departmentName.trim();
  if (params.locationType === 'HEAD_OFFICE') {
    return dept ? `${dept}, ${HEAD_OFFICE_LOCATION_LABEL}` : HEAD_OFFICE_LOCATION_LABEL;
  }
  const custom = (params.customLocation || '').trim();
  if (dept && custom) return `${dept}, ${custom}`;
  return dept || custom || HEAD_OFFICE_LOCATION_LABEL;
}

/**
 * Subject phrase ending before `নিম্ন তালিকায় বর্ণিত কর্মকর্তার ...`
 */
export function buildTrainingSubjectLocationLocative(params: VenueParams): string {
  const dept = params.departmentName.trim();
  if (params.locationType === 'HEAD_OFFICE') {
    return dept ? `${dept}, ${HEAD_OFFICE_LOCATION_LOCATIVE}` : HEAD_OFFICE_LOCATION_LOCATIVE;
  }
  const baseVenue = buildTrainingOfficeLocationText(params);
  return appendBengaliLocative(baseVenue);
}

export interface SubjectLineParams extends VenueParams {
  trainingMode: TrainingMode;
  trainingTopic: string;
}

export function buildTrainingSubjectLine(params: SubjectLineParams): string {
  const locationPhrase = buildTrainingSubjectLocationLocative(params);
  const topic = stripWrappingQuotes(params.trainingTopic) || 'ট্রেইনিং বিষয়';
  const suffix =
    params.trainingMode === 'ONLINE'
      ? 'শীর্ষক অনলাইন ট্রেইনিং এ অংশগ্রহণের যাতায়াত বিল পরিশোধের জন্য আবেদন।'
      : 'শীর্ষক ট্রেইনিং এ অংশগ্রহণের যাতায়াত বিল পরিশোধের জন্য আবেদন।';

  return `${locationPhrase} নিম্ন তালিকায় বর্ণিত কর্মকর্তার “${topic}” ${suffix}`;
}

export function buildTrainingDateSummaryText(params: {
  durationMode: TrainingDurationMode;
  startDate: string;
  endDate: string;
  workingDays: number;
}): string {
  const days = Math.max(1, Math.round(params.workingDays || 1));
  const paddedBn = formatPaddedBanglaCount(days);
  const wordBn = getBanglaCountWord(days);
  const startBn = formatTrainingSlashDateBn(params.startDate);

  if (params.durationMode === 'SINGLE' || days === 1) {
    return `${startBn} ইং তারিখ মোট ${paddedBn} (${wordBn}) কর্মদিবস`;
  }

  const endBn = formatTrainingSlashDateBn(params.endDate || params.startDate);
  return `${startBn} ইং তারিখ হতে ${endBn} ইং তারিখ পর্যন্ত মোট ${paddedBn} (${wordBn}) কর্মদিবস`;
}

export function resolveExpenseDescriptionLabel(
  expenseType: TrainingExpenseType,
  customExpenseLabel?: string | null
): string {
  if (expenseType === 'OTHER') {
    return (customExpenseLabel || '').trim() || 'অন্যান্য খরচ';
  }
  return 'যাতায়াত বাবদ';
}

export function calculateTrainingBillSummary(dailyRate: number, workingDays: number) {
  const safeRate = Math.max(0, Math.round(Number(dailyRate) || 0));
  const safeDays = Math.max(1, Math.round(Number(workingDays) || 1));
  const totalAmount = safeRate * safeDays;

  return {
    dailyRate: safeRate,
    workingDays: safeDays,
    totalAmount,
    rateBn: formatBanglaCurrencyNumber(safeRate),
    daysBn: toBanglaDigits(safeDays),
    totalBn: formatBanglaCurrencyNumber(totalAmount),
    totalWordsBn: getBanglaCountWord(totalAmount),
  };
}

export function countWorkingDaysInRange(
  startDate: string,
  endDate: string,
  dbHolidays: Holiday[] = []
): number {
  if (!startDate || !endDate) return 1;
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 1;
  }

  let workingCount = 0;
  let calendarCount = 0;
  const cursor = new Date(start);
  while (cursor <= end && calendarCount < 366) {
    const iso = cursor.toISOString().split('T')[0];
    calendarCount += 1;
    if (!isNonWorkingDay(iso, dbHolidays)) {
      workingCount += 1;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return workingCount > 0 ? workingCount : Math.max(1, calendarCount);
}

export function formatApplicantDisplayName(rawName: string | null | undefined): string {
  if (!rawName) return '[আবেদনকারীর নাম]';
  return rawName
    .replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/^(জনাব|জনাবা)\s+/, '')
    .trim();
}

export function formatApplicantCleanDesignation(designation: string | null | undefined): string {
  if (!designation) return '[আবেদনকারীর পদবী]';
  return designation.replace(/\s*\([^)]*\)/g, '').trim() || designation.trim();
}
