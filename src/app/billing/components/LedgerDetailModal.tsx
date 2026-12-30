'use client';

import { useEffect } from 'react';
import { Receipt, X } from 'lucide-react';
import { toBanglaDigits } from '@/lib/bengali-converter';
import { EmptyState } from '@/components/ui/EmptyState';

export interface LedgerDetailItem {
  employeeName: string;
  designation: string;
  cellName: string;
  category: string;
  orderRef: string;
  orderDate: string;
  days: number;
  apyaon: number;
  transport: number;
  total: number;
}

interface LedgerDetailModalProps {
  selectedDetailCategory: 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT' | 'GRAND_TOTAL';
  selectedMonth: string;
  details: LedgerDetailItem[];
  isEn: boolean;
  formatNumber: (n: number | string) => string;
  onClose: () => void;
}

export default function LedgerDetailModal({
  selectedDetailCategory,
  selectedMonth,
  details,
  isEn,
  formatNumber,
  onClose,
}: LedgerDetailModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[999] flex items-center justify-center p-4 animate-in fade-in duration-200 font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ledger-detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-950 rounded-2xl p-4 sm:p-6 max-w-5xl w-full shadow-2xl border border-slate-100 dark:border-slate-800 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 id="ledger-detail-modal-title" className="text-base font-bold text-slate-850 dark:text-slate-100 flex items-center gap-2">
              {selectedDetailCategory === 'LATE_SITTING' &&
                (isEn ? 'Late Sitting Bill - Details' : 'লেট সিটিং বিল - বিস্তারিত বিবরণী')}
              {selectedDetailCategory === 'HOLIDAY' &&
                (isEn ? 'Holiday Duty Bill - Details' : 'হলিডে ডিউটি বিল - বিস্তারিত বিবরণী')}
              {selectedDetailCategory === 'NIGHT_SHIFT' &&
                (isEn ? 'Night Shift Bill - Details' : 'নাইট শিফট বিল - বিস্তারিত বিবরণী')}
              {selectedDetailCategory === 'GRAND_TOTAL' &&
                (isEn ? 'Grand Total Payable Bill - Details' : 'সর্বমোট প্রদেয় বিল - বিস্তারিত বিবরণী')}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {isEn ? 'Filtered Month:' : 'ফিল্টারকৃত মাস:'}{' '}
              {selectedMonth === 'all'
                ? isEn
                  ? 'All Months'
                  : 'সকল মাস'
                : isEn
                  ? selectedMonth
                  : toBanglaDigits(selectedMonth)}
            </p>
          </div>
          <button
            type="button"
            aria-label={isEn ? 'Close details' : 'বিস্তারিত বিবরণী বন্ধ করুন'}
            onClick={onClose}
            className="p-1.5 hover:bg-slate-105 hover:text-slate-600 text-slate-400 rounded-lg transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body / Table */}
        <div className="flex-1 overflow-y-auto my-4 pr-1">
          {/* Mobile Cards (< md) */}
          <div className="md:hidden space-y-2.5 mb-2">
            {details.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title={isEn ? 'No Detailed Records' : 'কোনো বিস্তারিত রেকর্ড নেই'}
                description={
                  isEn
                    ? 'No duty or bill records found for this category.'
                    : 'নির্বাচিত ক্যাটাগরির জন্য কোনো ডিউটি বা বিল রেকর্ড পাওয়া যায়নি।'
                }
                className="py-6"
              />
            ) : (
              details.map((item, idx) => (
                <div
                  key={`det-mob-${idx}`}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-xs text-slate-800 dark:text-slate-100">
                        {formatNumber(idx + 1)}. {item.employeeName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {item.designation} · {item.cellName}
                      </div>
                    </div>
                    <span className="font-black text-xs text-primary dark:text-blue-400 tabular-nums shrink-0">
                      ৳{formatNumber(item.total)}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400 break-all">
                    {item.orderRef}
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                    <span>
                      {isEn ? 'Days:' : 'দিন:'} <strong>{formatNumber(item.days)}</strong>
                    </span>
                    <span>
                      {isEn ? 'Ent.:' : 'আপ্যায়ন:'} ৳{formatNumber(item.apyaon)}
                    </span>
                    <span>
                      {isEn ? 'Travel:' : 'যাতায়াত:'} ৳{formatNumber(item.transport)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-150 dark:border-slate-800/80">
            <table className="w-full text-left text-xs leading-normal">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-150 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="px-4 py-3 text-center w-12">#</th>
                  <th className="px-4 py-3">{isEn ? 'Officer & Designation' : 'কর্মকর্তার নাম ও পদবী'}</th>
                  <th className="px-4 py-3">{isEn ? 'Cell' : 'সেল (Cell)'}</th>
                  {selectedDetailCategory === 'GRAND_TOTAL' && (
                    <th className="px-4 py-3 text-center">{isEn ? 'Category' : 'ক্যাটাগরি'}</th>
                  )}
                  <th className="px-4 py-3">{isEn ? 'Order Ref' : 'স্মারক নম্বর'}</th>
                  <th className="px-4 py-3 text-center">{isEn ? 'Duty Days' : 'ডিউটি দিন'}</th>
                  <th className="px-4 py-3 text-right">{isEn ? 'Entertainment' : 'আপ্যায়ন ভাতা'}</th>
                  <th className="px-4 py-3 text-right">{isEn ? 'Transport' : 'যাতায়াত ভাতা'}</th>
                  <th className="px-4 py-3 text-right">{isEn ? 'Total' : 'সর্বমোট'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium text-slate-650 dark:text-slate-300">
                {details.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20">
                    <td className="px-4 py-3 text-center font-sans font-bold text-slate-400">
                      {formatNumber(idx + 1)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800 dark:text-slate-200">{item.employeeName}</div>
                      <div className="text-xs text-slate-400">{item.designation}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-650 dark:text-slate-400">{item.cellName}</td>
                    {selectedDetailCategory === 'GRAND_TOTAL' && (
                      <td className="px-4 py-3 text-center font-sans">
                        <span
                          className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                            item.category === 'LATE_SITTING'
                              ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border-purple-200 dark:border-purple-900/50'
                              : item.category === 'HOLIDAY'
                                ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200 dark:border-sky-900/50'
                                : 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-900/50'
                          }`}
                        >
                          {item.category === 'LATE_SITTING'
                            ? isEn
                              ? 'Late Sitting'
                              : 'লেট সিটিং'
                            : item.category === 'HOLIDAY'
                              ? isEn
                                ? 'Holiday'
                                : 'সরকারি ছুটি'
                              : isEn
                                ? 'Night Shift'
                                : 'রাত্রীকালীন'}
                        </span>
                      </td>
                    )}
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400 break-all max-w-[200px]">
                      {item.orderRef}
                    </td>
                    <td className="px-4 py-3 text-center font-sans font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                      {formatNumber(item.days)}
                    </td>
                    <td className="px-4 py-3 text-right font-sans tabular-nums text-slate-700 dark:text-slate-300">
                      ৳{formatNumber(item.apyaon)}
                    </td>
                    <td className="px-4 py-3 text-right font-sans tabular-nums text-slate-700 dark:text-slate-300">
                      ৳{formatNumber(item.transport)}
                    </td>
                    <td className="px-4 py-3 text-right font-sans font-bold text-primary dark:text-blue-400 tabular-nums">
                      ৳{formatNumber(item.total)}
                    </td>
                  </tr>
                ))}
                {details.length === 0 && (
                  <tr>
                    <td colSpan={selectedDetailCategory === 'GRAND_TOTAL' ? 9 : 8} className="px-4 py-4">
                      <EmptyState
                        icon={Receipt}
                        title={isEn ? 'No Detailed Records' : 'কোনো বিস্তারিত রেকর্ড নেই'}
                        description={
                          isEn
                            ? 'No duty or bill records found for this category.'
                            : 'নির্বাচিত ক্যাটাগরির জন্য কোনো ডিউটি বা বিল রেকর্ড পাওয়া যায়নি।'
                        }
                        className="py-6"
                      />
                    </td>
                  </tr>
                )}
              </tbody>
              {details.length > 0 && (
                <tfoot className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-bold font-sans">
                  <tr>
                    <td
                      colSpan={selectedDetailCategory === 'GRAND_TOTAL' ? 5 : 4}
                      className="px-4 py-3.5 text-right font-extrabold text-xs"
                    >
                      {isEn ? 'Grand Total:' : 'সর্বমোট:'}
                    </td>
                    <td className="px-4 py-3.5 text-center font-sans font-extrabold text-xs text-slate-800 dark:text-slate-200 tabular-nums">
                      {formatNumber(details.reduce((sum, item) => sum + item.days, 0))} {isEn ? 'days' : 'দিন'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-sans text-xs tabular-nums">
                      ৳{formatNumber(details.reduce((sum, item) => sum + item.apyaon, 0))}
                    </td>
                    <td className="px-4 py-3.5 text-right font-sans text-xs tabular-nums">
                      ৳{formatNumber(details.reduce((sum, item) => sum + item.transport, 0))}
                    </td>
                    <td className="px-4 py-3.5 text-right font-sans font-black text-primary dark:text-blue-400 text-xs tabular-nums">
                      ৳{formatNumber(details.reduce((sum, item) => sum + item.total, 0))}/- {isEn ? 'BDT' : 'টাকা'}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-all cursor-pointer"
          >
            {isEn ? 'Close' : 'বন্ধ করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}
