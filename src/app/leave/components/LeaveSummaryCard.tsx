'use client';

import { Info } from 'lucide-react';
import { getLeaveTypePhraseForRecommendation, getLeaveTypeShortLabel } from '@/constants/leave';
import { useLanguage } from '@/context/LanguageContext';

interface LeaveSummaryCardProps {
  leaveDetails: {
    totalDays: number;
    isSandwiched: boolean;
    sandwichedCount: number;
    actualDeducted: number;
  };
  leaveType: string;
  toBanglaDigits: (num: number | string) => string;
}

export default function LeaveSummaryCard({ leaveDetails, leaveType, toBanglaDigits }: LeaveSummaryCardProps) {
  const { lang, formatNumber } = useLanguage();
  const isEn = lang === 'en';

  if (leaveDetails.actualDeducted <= 0) return null;

  return (
    <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-250 dark:border-amber-900 rounded-2xl space-y-2 mt-4">
      <h4 className="font-extrabold text-amber-900 dark:text-amber-400 text-xs flex items-center gap-1">
        <Info size={14} />
        {isEn ? 'Leave Calculation Summary (Sandwich Rule):' : 'ছুটি হিসাব বিবরণী (স্যান্ডউইচ নিয়ম অনুসারে):'}
      </h4>
      <div className="text-xs text-amber-805 dark:text-amber-305 font-medium space-y-1">
        <p>
          • {isEn ? 'Total Calendar Days:' : 'মোট ক্যালেন্ডার দিন:'}{' '}
          <span className="font-bold">{formatNumber(leaveDetails.totalDays)} {isEn ? 'day(s)' : 'দিন'}</span>
        </p>
        <p>
          • {isEn ? 'Leave Category:' : 'অডিট টাইপ:'}{' '}
          <span className="font-bold">
            {isEn ? getLeaveTypeShortLabel(leaveType, 'en') : getLeaveTypePhraseForRecommendation(leaveType)}
          </span>
        </p>
        <p>
          • {isEn ? 'Sandwich Applied:' : 'স্যান্ডউইচ পরিস্থিতি:'}{' '}
          <span className="font-bold">
            {leaveDetails.isSandwiched
              ? (isEn ? 'Yes (Holidays included)' : 'হ্যাঁ (ছুটির মাঝখানে Sandwich হয়েছে)')
              : (isEn ? 'No' : 'না')}
          </span>
        </p>
        {leaveDetails.isSandwiched && (
          <p className="text-rose-650 dark:text-rose-400 font-bold">
            • {isEn
              ? `Adjacent holidays (+${leaveDetails.sandwichedCount} day(s)) included in total deduction.`
              : `ছুটি পরবর্তী বন্ধের দিন (+${toBanglaDigits(leaveDetails.sandwichedCount)} দিন) মূল ছুটির সাথে যুক্ত করা হয়েছে.`}
          </p>
        )}
        <div className="h-px bg-amber-200 dark:bg-amber-900 my-1.5" />
        <p className="text-xs font-bold text-slate-800 dark:text-slate-205">
          {isEn ? 'Total Calculated Leave Days:' : 'কাটা যাওয়ার জন্য মোট হিসাবকৃত দিন:'}{' '}
          <span className="text-indigo-600 dark:text-indigo-400 text-sm font-extrabold">
            {formatNumber(leaveDetails.actualDeducted)} {isEn ? 'day(s)' : 'দিন'}
          </span>
        </p>
      </div>
    </div>
  );
}
