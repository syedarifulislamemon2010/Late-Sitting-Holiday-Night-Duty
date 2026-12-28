export interface DesignationMeta {
  bn: string;
  en: string;
  short: string;
}

export const STRICT_DESIGNATIONS = [
  'সিনিয়র প্রিন্সিপাল অফিসার (এসপিও)',
  'প্রিন্সিপাল অফিসার (পিও)',
  'সিনিয়র অফিসার-আইটি (এসও-আইটি)',
  'অফিসার-আইটি (ও-আইটি)',
] as const;

export const DESIGNATION_DETAILS: Record<string, DesignationMeta> = {
  'সিনিয়র প্রিন্সিপাল অফিসার (এসপিও)': {
    bn: 'সিনিয়র প্রিন্সিপাল অফিসার (এসপিও)',
    en: 'Senior Principal Officer',
    short: 'SPO',
  },
  'প্রিন্সিপাল অফিসার (পিও)': {
    bn: 'প্রিন্সিপাল অফিসার (পিও)',
    en: 'Principal Officer',
    short: 'PO',
  },
  'সিনিয়র অফিসার-আইটি (এসও-আইটি)': {
    bn: 'সিনিয়র অফিসার-আইটি (এসও-আইটি)',
    en: 'Senior Officer-IT',
    short: 'SO-IT',
  },
  'অফিসার-আইটি (ও-আইটি)': {
    bn: 'অফিসার-আইটি (ও-আইটি)',
    en: 'Officer-IT',
    short: 'O-IT',
  },
};

export function getDesignationDetails(bnDesignation: string): { en: string; short: string } {
  const exact = DESIGNATION_DETAILS[bnDesignation];
  if (exact) {
    return { en: exact.en, short: exact.short };
  }

  const normalized = bnDesignation.trim();
  if (normalized.includes('এসপিও') || normalized.includes('সিনিয়র প্রিন্সিপাল')) {
    return { en: 'Senior Principal Officer', short: 'SPO' };
  }
  if (normalized.includes('পিও') || normalized.includes('প্রিন্সিপাল অফিসার')) {
    return { en: 'Principal Officer', short: 'PO' };
  }
  if (normalized.includes('এসও-আইটি') || normalized.includes('সিনিয়র অফিসার-আইটি')) {
    return { en: 'Senior Officer-IT', short: 'SO-IT' };
  }
  if (normalized.includes('ও-আইটি') || normalized.includes('অফিসার-আইটি')) {
    return { en: 'Officer-IT', short: 'O-IT' };
  }

  return { en: '', short: '' };
}
