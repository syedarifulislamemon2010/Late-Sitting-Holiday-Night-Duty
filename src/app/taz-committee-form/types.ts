export interface Implementer {
  name: string;
  designation: string;
  organization: string;
}

export interface TazForm {
  id: number;
  formDate: string;
  ref: string;
  pacsId: string;
  title: string;
  purpose: string;
  applicationName: string;
  routineDetails: string;
  subroutineDetails: string;
  versionInfo: string;
  needBackendAccess: string;
  needCoreFtpAccess: string;
  needBrowserAccess: string;
  browserPortChange: string;
  duringTxHour: string;
  numTeamMembers: number;
  approxScheduleStart: string;
  approxScheduleEnd: string;
  execScheduleStart: string;
  execScheduleEnd: string;
  impact: string;
  requesterName: string;
  requesterDesignation: string;
  requesterOrganization: string;
  implementersJson: string;
  createdAt: string;
}

export interface Holiday {
  date: string;
  name: string;
  isWorkingDay: boolean;
}

export interface Employee {
  id: number;
  name: string;
  designation: string;
  cellId: number;
  cell?: {
    id: number;
    name: string;
  };
}

export interface Cell {
  id: number;
  name: string;
}

export const cleanDesignation = (desig: string): string => {
  if (!desig) return '';
  return desig.replace(/\s*\([^)]*\)/g, '').trim();
};

export const formatDateToDMY = (dateStr: string) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
};

export const formatDateTimeForPrint = (dateTimeStr: string): string => {
  if (!dateTimeStr) return '';
  const date = new Date(dateTimeStr);
  if (isNaN(date.getTime())) return dateTimeStr;
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = String(date.getFullYear()).slice(-2);

  let hours = date.getHours();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${d}.${m}.${y} (${hours}:${minutes} ${ampm})`;
};
