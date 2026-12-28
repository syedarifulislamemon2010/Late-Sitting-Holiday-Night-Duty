'use client';

import { Printer, Edit2, Trash2, Calendar } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useLanguage } from '@/context/LanguageContext';
import { Leave } from '../types';
import { getLeaveTypeShortLabel } from '@/constants/leave';

interface LeaveHistoryTableProps {
  archivedLeaves: Leave[];
  toBanglaDigits: (num: number | string) => string;
  toDisplayDateStr: (dateStr: string) => string;
  handleLoadLeavePreview: (leave: Leave) => void;
  handleEditLeave: (leave: Leave) => void;
  handleDeleteLeave: (id: number) => void;
}

export default function LeaveHistoryTable({
  archivedLeaves,
  toBanglaDigits,
  toDisplayDateStr,
  handleLoadLeavePreview,
  handleEditLeave,
  handleDeleteLeave
}: LeaveHistoryTableProps) {
  const { lang, formatNumber } = useLanguage();
  const isEn = lang === 'en';

  const formatDateForUi = (dateStr: string) => {
    if (!isEn) return toDisplayDateStr(dateStr);
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[2].padStart(2, '0')}-${parts[1].padStart(2, '0')}-${parts[0]}`;
  };

  return (
    <Card
      title={isEn ? 'Past Applications' : 'বিগত আবেদনসমূহ'}
      actions={
        <span className="text-xs bg-slate-100 dark:bg-slate-900 text-slate-650 dark:text-slate-400 px-2 py-0.5 rounded-full font-bold">
          {isEn ? `Total: ${archivedLeaves.length}` : `মোট: ${toBanglaDigits(archivedLeaves.length)} টি`}
        </span>
      }
    >
      {archivedLeaves.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={isEn ? 'No Leave Applications' : 'কোনো ছুটির আবেদন নেই'}
          description={isEn ? 'No saved leave applications were found in the archive.' : 'আর্কাইভে বর্তমানে কোনো সংরক্ষিত ছুটির আবেদন পাওয়া যায়নি।'}
          className="py-6"
        />
      ) : (
        <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1 scrollbar-thin">
          {archivedLeaves.map((leave) => (
            <div key={leave.id} className="p-3.5 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2 hover:border-indigo-300 dark:hover:border-indigo-900 transition-all">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-extrabold text-slate-905 dark:text-slate-100 text-xs">
                    {getLeaveTypeShortLabel(leave.leaveType, lang)}
                  </p>
                  <p className="text-xs text-slate-500 font-bold mt-0.5">
                    {isEn ? 'Applied:' : 'আবেদনের তারিখ:'} {formatDateForUi(leave.applicationDate)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleLoadLeavePreview(leave)}
                    title={isEn ? 'Preview & Print' : 'প্রিভিউ ও প্রিন্ট'}
                    className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-lg transition-all hover:scale-110 active:scale-95 cursor-pointer"
                  >
                    <Printer size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditLeave(leave)}
                    title={isEn ? 'Edit' : 'এডিট'}
                    className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded-lg transition-all hover:scale-110 active:scale-95 cursor-pointer"
                  >
                    <Edit2 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteLeave(leave.id)}
                    title={isEn ? 'Delete' : 'ডিলিট'}
                    className="p-1.5 hover:bg-rose-100 hover:text-rose-600 text-slate-400 dark:text-slate-500 rounded-lg transition-all hover:scale-110 active:scale-95 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 font-semibold bg-white dark:bg-slate-950 p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                {isEn ? 'Duration:' : 'সময়কাল:'}{' '}
                <span className="font-bold text-slate-800 dark:text-slate-205">
                  {formatDateForUi(leave.startDate)} {isEn ? 'to' : 'হতে'} {formatDateForUi(leave.endDate)}
                </span>
                <span className="sr-only">{formatNumber(leave.id)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
