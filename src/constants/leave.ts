export type LeaveCategory = 'CL' | 'OL';

export const LEAVE_TYPE_VALUES = [
  'CASUAL',
  'POST_FACTO',
  'STATION_LEAVE',
  'ORDINARY',
  'ORDINARY_POST_FACTO',
  'ORDINARY_STATION_LEAVE',
] as const;

export type LeaveTypeValue = (typeof LEAVE_TYPE_VALUES)[number];

export interface LeaveSubtypeOption {
  value: LeaveTypeValue;
  label: string;
}

export const CASUAL_LEAVE_SUBTYPES: LeaveSubtypeOption[] = [
  { value: 'CASUAL', label: 'নৈমিত্তিক ছুটি (Casual Leave)' },
  { value: 'POST_FACTO', label: 'ঘটনাত্তোর ছুটি (Post-facto Casual Leave)' },
  { value: 'STATION_LEAVE', label: 'কর্মস্থল ত্যাগের অনুমতিসহ নৈমিত্তিক ছুটি (Station Leave)' },
];

export const ORDINARY_LEAVE_SUBTYPES: LeaveSubtypeOption[] = [
  { value: 'ORDINARY', label: 'সাধারণ ছুটি (Ordinary Leave)' },
  { value: 'ORDINARY_POST_FACTO', label: 'ঘটনাত্তোর সাধারণ ছুটি (Post-facto Ordinary Leave)' },
  { value: 'ORDINARY_STATION_LEAVE', label: 'কর্মস্থল ত্যাগের অনুমতিসহ সাধারণ ছুটি (Station Leave)' },
];

export function isOrdinaryLeaveType(type?: string | null): boolean {
  return (
    type === 'ORDINARY' ||
    type === 'ORDINARY_POST_FACTO' ||
    type === 'ORDINARY_STATION_LEAVE'
  );
}

export function isPostFactoLeaveType(type?: string | null): boolean {
  return type === 'POST_FACTO' || type === 'ORDINARY_POST_FACTO';
}

export function isStationLeaveType(type?: string | null): boolean {
  return type === 'STATION_LEAVE' || type === 'ORDINARY_STATION_LEAVE';
}

export function getLeaveCategoryFromType(type?: string | null): LeaveCategory | '' {
  if (!type) return '';
  if (isOrdinaryLeaveType(type)) return 'OL';
  if (type === 'CASUAL' || type === 'POST_FACTO' || type === 'STATION_LEAVE') return 'CL';
  return '';
}

export function mapLeaveTypeToCategory(
  type: LeaveTypeValue | '',
  targetCategory: LeaveCategory | ''
): LeaveTypeValue | '' {
  if (!type || !targetCategory) return '';
  if (targetCategory === 'OL') {
    if (type === 'POST_FACTO' || type === 'ORDINARY_POST_FACTO') return 'ORDINARY_POST_FACTO';
    if (type === 'STATION_LEAVE' || type === 'ORDINARY_STATION_LEAVE') return 'ORDINARY_STATION_LEAVE';
    return 'ORDINARY';
  } else {
    if (type === 'ORDINARY_POST_FACTO' || type === 'POST_FACTO') return 'POST_FACTO';
    if (type === 'ORDINARY_STATION_LEAVE' || type === 'STATION_LEAVE') return 'STATION_LEAVE';
    return 'CASUAL';
  }
}

export function getLeaveTypeShortLabel(type?: string | null, lang: 'bn' | 'en' = 'bn'): string {
  const isEn = lang === 'en';
  switch (type) {
    case 'CASUAL':
      return isEn ? 'Casual Leave (C/L)' : 'নৈমিত্তিক ছুটি';
    case 'POST_FACTO':
      return isEn ? 'Post-facto C/L' : 'ঘটনাত্তোর নৈমিত্তিক ছুটি';
    case 'STATION_LEAVE':
      return isEn ? 'Station Leave (C/L)' : 'কর্মস্থল ত্যাগের অনুমতিসহ নৈমিত্তিক ছুটি';
    case 'ORDINARY':
      return isEn ? 'Ordinary Leave (O/L)' : 'সাধারণ ছুটি';
    case 'ORDINARY_POST_FACTO':
      return isEn ? 'Post-facto O/L' : 'ঘটনাত্তোর সাধারণ ছুটি';
    case 'ORDINARY_STATION_LEAVE':
      return isEn ? 'Station Leave (O/L)' : 'কর্মস্থল ত্যাগের অনুমতিসহ সাধারণ ছুটি';
    default:
      return type || (isEn ? 'Casual Leave' : 'নৈমিত্তিক ছুটি');
  }
}

export function getLeaveTypePhraseForRecommendation(
  type?: string | null,
  category?: LeaveCategory | ''
): string {
  switch (type) {
    case 'CASUAL':
      return 'নৈমিত্তিক';
    case 'POST_FACTO':
      return 'ঘটনাত্তোর নৈমিত্তিক';
    case 'STATION_LEAVE':
      return 'কর্মস্থল ত্যাগের অনুমতিসহ নৈমিত্তিক';
    case 'ORDINARY':
      return 'সাধারণ';
    case 'ORDINARY_POST_FACTO':
      return 'ঘটনাত্তোর সাধারণ';
    case 'ORDINARY_STATION_LEAVE':
      return 'কর্মস্থল ত্যাগের অনুমতিসহ সাধারণ';
    default:
      return category === 'OL' ? 'সাধারণ' : 'নৈমিত্তিক';
  }
}

export function getLeaveSubjectText(
  type: string,
  daysWord: string,
  hasDays: boolean,
  category?: LeaveCategory | ''
): string {
  const isOrdinary = isOrdinaryLeaveType(type) || (!type && category === 'OL');
  const leaveWord = isOrdinary ? 'সাধারণ' : 'নৈমিত্তিক';

  if (!hasDays) {
    return `বিষয়ঃ ${leaveWord} ছুটি মঞ্জুরির আবেদন।`;
  }

  if (isPostFactoLeaveType(type)) {
    return `বিষয়ঃ ${daysWord} দিনের ঘটনাত্তোর ${leaveWord} ছুটির জন্য আবেদন।`;
  }
  if (isStationLeaveType(type)) {
    return `বিষয়ঃ ${daysWord} দিনের কর্মস্থল ত্যাগের অনুমতিসহ ${leaveWord} ছুটির জন্য আবেদন।`;
  }
  return `বিষয়ঃ ${daysWord} দিনের ${leaveWord} ছুটি মঞ্জুরির আবেদন।`;
}
