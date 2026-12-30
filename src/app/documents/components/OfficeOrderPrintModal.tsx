'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import logger from '@/lib/logger';
import { toBanglaDigits } from '@/lib/bengali-converter';
import { getShortDesignation, renderDatesInPairs, cleanBracketName } from '@/lib/print-helpers';
import OfficeOrderSheet from '@/components/print/OfficeOrderSheet';
import { Printer, X, FileText, Receipt } from 'lucide-react';
import { OfficeOrder, OrderDuty } from '../types';

interface OfficeOrderPrintModalProps {
  viewingOrder: OfficeOrder | null;
  onClose: () => void;
}

export default function OfficeOrderPrintModal({
  viewingOrder,
  onClose,
}: OfficeOrderPrintModalProps) {
  const router = useRouter();
  if (!viewingOrder) return null;

  const isBill = viewingOrder.category?.startsWith('BILL_');

  const repDesig = (() => {
    if (!viewingOrder) return 'ও-আইটি';
    if (viewingOrder.content?.representativeDesignation) {
      const d = getShortDesignation(viewingOrder.content.representativeDesignation);
      if (d) return d;
    }
    const bracketMatch = viewingOrder.employeeName.match(/\(([^)]+)\)/);
    if (bracketMatch) {
      const d = getShortDesignation(bracketMatch[1]);
      if (d) return d;
    }
    const clean = (n: string) => (n || '').replace(/^(জনাব|জনাবা|ডাঃ|ড\.)\s*/, '').replace(/\s+/g, ' ').trim().toLowerCase();
    let dutiesList: OrderDuty[] = [];
    try {
      dutiesList = viewingOrder.duties || JSON.parse(viewingOrder.dutiesJson || '[]');
    } catch {
      dutiesList = [];
    }
    const empDuty = dutiesList.find(d => clean(d.employeeName) === clean(viewingOrder.employeeName) || (d.employeeName && viewingOrder.employeeName && (d.employeeName.includes(viewingOrder.employeeName) || viewingOrder.employeeName.includes(d.employeeName))));
    if (empDuty?.designation) {
      const d = getShortDesignation(empDuty.designation);
      if (d) return d;
    }
    return 'ও-আইটি';
  })() || 'ও-আইটি';

  const getFormattedNumberWords = (num: number) => {
    if (!num) return '';
    const singleWords = ['', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়'];
    const teenWords = ['দশ', 'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোলো', 'সতেরো', 'আঠারো', 'উনিশ'];
    const doubleWords = ['', '', 'বিশ', 'ত্রিশ', 'চল্লিশ', 'পঞ্চাশ', 'ষাট', 'সত্তর', 'আশি', 'নব্বই'];

    const convertTens = (n: number): string => {
      if (n < 10) return singleWords[n];
      if (n >= 10 && n < 20) return teenWords[n - 10];
      const ten = Math.floor(n / 10);
      const unit = n % 10;
      return doubleWords[ten] + (unit > 0 ? ' ' + singleWords[unit] : '');
    };

    let temp = num;
    let wordStr = '';
    
    if (temp >= 100000) {
      const lac = Math.floor(temp / 100000);
      wordStr += convertTens(lac) + ' লক্ষ ';
      temp %= 100000;
    }

    if (temp >= 1000) {
      const thousand = Math.floor(temp / 1000);
      wordStr += convertTens(thousand) + ' হাজার ';
      temp %= 1000;
    }
    
    if (temp >= 100) {
      const hundred = Math.floor(temp / 100);
      wordStr += singleWords[hundred] + ' শত ';
      temp %= 100;
    }
    
    if (temp > 0) {
      wordStr += convertTens(temp);
    }
    
    return wordStr.trim() + ' টাকা';
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 lg:p-6 animate-fadeIn font-sans">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
        
        {/* Print Styles */}
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            .no-print { display: none !important; }
            body { 
              margin: 0 !important; 
              padding: 0 !important; 
              background: #fff !important; 
            }
            .fixed {
              position: static !important;
              background: transparent !important;
              padding: 0 !important;
            }
            .max-w-5xl, .h-\\[90vh\\] {
              max-width: 100% !important;
              height: auto !important;
              border: none !important;
              box-shadow: none !important;
            }
            #printable-order-sheet {
              border: none !important;
              box-shadow: none !important;
              margin: 0 !important;
            }
          }
        `}} />

        {/* Modal Top Bar */}
        <div className="no-print px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50 shrink-0">
          <div className="flex items-center gap-3">
            {isBill ? (
              <Receipt className="text-emerald-600 dark:text-emerald-400" size={22} />
            ) : (
              <FileText className="text-indigo-600 dark:text-indigo-400" size={22} />
            )}
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <span>{isBill ? 'বিল মেমো প্রিভিউ' : 'অফিস আদেশ প্রিভিউ'}</span>
                <span className="text-xs font-mono font-normal text-slate-400">({viewingOrder.orderRef})</span>
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold">
                প্রিন্ট করার জন্য নিচের প্রিভিউটি যাচাই করুন। প্রয়োজনে সরাসরি এডিট করা যাবে।
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isBill ? (
              <button
                onClick={() => {
                  router.push(`/billing?edit_ref=${encodeURIComponent(viewingOrder.orderRef)}&from=${encodeURIComponent(window.location.pathname + window.location.search)}`);
                }}
                className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                title="বিল এডিটর ওপেন করুন"
              >
                <Receipt size={14} />
                <span>বিল সম্পাদন</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  router.push(`/billing?orderRef=${encodeURIComponent(viewingOrder.orderRef)}&from=${encodeURIComponent(window.location.pathname + window.location.search)}`);
                }}
                className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                title="এই অফিস আদেশের উপর ভিত্তি করে বিল প্রস্তুত করুন"
              >
                <Receipt size={14} />
                <span>বিল প্রস্তুত করুন</span>
              </button>
            )}
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Printer size={15} />
              <span>প্রিন্ট করুন</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 transition-all cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Wrapper */}
        <div className="flex-1 overflow-auto p-8 bg-slate-100/50 dark:bg-slate-950/20 flex justify-center">
          
          {isBill ? (
            /* Simulated Legal-sized Bill Memo sheet */
            <div 
              id="printable-order-sheet"
              className="w-[8.5in] min-h-[14.0in] bg-white border border-slate-200 text-black shadow-lg flex flex-col justify-between relative text-left font-sans leading-none text-[12px] shrink-0"
              style={{ color: '#000000', backgroundColor: '#ffffff', fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '12px', boxSizing: 'border-box', paddingTop: '0.5in', paddingBottom: '0.5in', paddingLeft: '1.4in', paddingRight: '0.5in' }}
            >
              <div className="flex flex-col h-full justify-between" contentEditable={true} suppressContentEditableWarning={true}>
                <div>
                  {/* Official Header */}
                  <div className="w-full flex justify-end text-right mb-4">
                    <div className="text-right leading-none" style={{ lineHeight: '0.85' }}>
                      <h2 className="text-[18px] font-bold text-black uppercase" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '18px', lineHeight: '0.85', margin: 0, padding: 0 }}>অনলাইন ব্যাংকিং ডিপার্টমেন্ট</h2>
                      <p className="text-[12px] font-bold text-black" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '12px', lineHeight: '0.85', margin: 0, padding: 0, marginTop: '2px' }}>তারিখঃ {toBanglaDigits(new Date(viewingOrder.orderDate).toLocaleDateString('bn-BD', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-'))} ইং</p>
                    </div>
                  </div>

                  {/* Title and Main Body */}
                  <div className="flex-1 flex flex-col justify-between mt-2">
                    <div>
                      <h2 className="text-left text-[12px] font-bold underline decoration-black underline-offset-2 leading-none" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '12px', lineHeight: '1.0' }}>
                        বিষয়: {viewingOrder.content?.subjectText || 'যাতায়াত ও আপ্যায়ন ভাতা প্রদান প্রসঙ্গে।'}
                      </h2>
                      
                      <div className="mt-2.5">
                        <p className="text-justify leading-normal text-black text-[12px]" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '12px', lineHeight: '1.1', textAlign: 'justify' }}>
                          {viewingOrder.content?.openingParagraph}
                        </p>
                      </div>

                      {/* Table */}
                      {(() => {
                        let dutiesList: OrderDuty[] = [];
                        try {
                          dutiesList = viewingOrder.duties || JSON.parse(viewingOrder.dutiesJson || '[]');
                        } catch (e) {
                          logger.error(e);
                        }
                        if (!dutiesList || dutiesList.length === 0) return null;

                        const cat = viewingOrder.category || '';
                        const isHoliday = cat.includes('HOLIDAY');
                        const isNight = cat.includes('NIGHT_SHIFT');
                        const isLate = cat.includes('LATE_SITTING');
                        const apyaonRate = isHoliday ? 250 : isNight ? 600 : 100;
                        const transportRate = isHoliday ? 250 : isNight ? 400 : isLate ? 200 : 0;
                        return (
                          <table className="w-full border-collapse border border-black text-center mt-3 text-[10px]" style={{ fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10px', lineHeight: '1.0', borderCollapse: 'collapse', border: '1px solid #000', width: '100%' }}>
                            <thead>
                              <tr className="bg-slate-50 font-bold border-b border-black text-[10px]" style={{ fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10px', lineHeight: '1.0' }}>
                                <th className="border border-black p-1.5 w-[6%] text-center" style={{ border: '1px solid #000', padding: '3px', width: '6%' }}>ক্রমিক</th>
                                <th className="border border-black p-1.5 text-left pl-3 w-[32%]" style={{ border: '1px solid #000', padding: '3px', textAlign: 'left', paddingLeft: '12px', width: '32%' }}>নাম ও পদবী</th>
                                <th className="border border-black p-1.5 text-center w-[26%]" style={{ border: '1px solid #000', padding: '3px', width: '26%' }}>তারিখ</th>
                                <th className="border border-black p-1.5 text-center w-[13%]" style={{ border: '1px solid #000', padding: '3px', width: '13%' }}>যাতায়াত</th>
                                <th className="border border-black p-1.5 text-center w-[13%]" style={{ border: '1px solid #000', padding: '3px', width: '13%' }}>আপ্যায়ন</th>
                                <th className="border border-black p-1.5 text-center w-[10%]" style={{ border: '1px solid #000', padding: '3px', width: '10%' }}>মোট</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dutiesList.map((s: OrderDuty, index: number) => (
                                <tr key={index} className="text-black text-[10px]" style={{ fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10px', lineHeight: '1.0' }}>
                                  <td className="border border-black p-1.5 text-center" style={{ border: '1px solid #000', padding: '3.5px' }}>{toBanglaDigits(index + 1)}</td>
                                  <td className="border border-black p-1.5 text-left pl-3 font-normal whitespace-nowrap" style={{ border: '1px solid #000', padding: '3.5px', textAlign: 'left', paddingLeft: '12px', lineHeight: '1.05', whiteSpace: 'nowrap' }}>
                                    {(() => {
                                      const displayName = s.employeeName.replace(/\s*\([^)]*\)\s*$/, '').trim();
                                      return (
                                        <>
                                          <p className="font-normal whitespace-nowrap" style={{ whiteSpace: 'nowrap' }}>{displayName.startsWith('জনাব') ? displayName : `জনাব ${displayName}`}</p>
                                          <p className="text-[9px] text-slate-800 font-normal mt-0.5">({getShortDesignation(s.designation)})</p>
                                        </>
                                      );
                                    })()}
                                  </td>
                                  <td className="border border-black p-1.5 text-center leading-snug font-normal" style={{ border: '1px solid #000', padding: '3.5px', fontSize: '9px', lineHeight: '1.0' }}>
                                    {renderDatesInPairs(s.datesFormatted || s.dates || '').map((pair, pIdx) => (
                                      <span key={pIdx} className="block leading-snug" style={{ display: 'block', whiteSpace: 'nowrap' }}>
                                        {pair}
                                      </span>
                                    ))}
                                    <p className="text-[9px] text-slate-700 mt-0.5 font-semibold">মোট: {toBanglaDigits(s.days)} দিন</p>
                                  </td>
                                  <td className="border border-black p-1.5 text-center font-normal" style={{ border: '1px solid #000', padding: '3.5px', verticalAlign: 'middle' }}>
                                    <span style={{ display: 'block', whiteSpace: 'nowrap' }}>({toBanglaDigits(transportRate)}x{toBanglaDigits(s.days)}) =</span>
                                    <span style={{ display: 'block', whiteSpace: 'nowrap', marginTop: '2px' }}>{toBanglaDigits(s.totalTransport)}/-</span>
                                  </td>
                                  <td className="border border-black p-1.5 text-center font-normal" style={{ border: '1px solid #000', padding: '3.5px', verticalAlign: 'middle' }}>
                                    <span style={{ display: 'block', whiteSpace: 'nowrap' }}>({toBanglaDigits(apyaonRate)}x{toBanglaDigits(s.days)}) =</span>
                                    <span style={{ display: 'block', whiteSpace: 'nowrap', marginTop: '2px' }}>{toBanglaDigits(s.totalApyaon)}/-</span>
                                  </td>
                                  <td className="border border-black p-1.5 font-extrabold text-center" style={{ border: '1px solid #000', padding: '3.5px', fontWeight: 'bold' }}>
                                    {toBanglaDigits(s.grandTotal)}/-
                                  </td>
                                </tr>
                              ))}
                              <tr className="font-bold bg-slate-50/50" style={{ border: '1px solid #000', fontWeight: 'bold' }}>
                                <td colSpan={2} className="border border-black p-1.5 text-right pr-3" style={{ border: '1px solid #000', padding: '3.5px', textAlign: 'right', paddingRight: '12px' }}>সর্বমোট:</td>
                                <td className="border border-black p-1.5 text-center" style={{ border: '1px solid #000', padding: '3.5px' }}>{toBanglaDigits(viewingOrder.content?.totalDays ?? 0)} দিন</td>
                                <td className="border border-black p-1.5 text-center" style={{ border: '1px solid #000', padding: '3.5px' }}>
                                  <div>{toBanglaDigits(viewingOrder.content?.totalTransport ?? 0)}/-</div>
                                  <div style={{ fontSize: '9.5px', fontWeight: 'normal', color: '#374151', lineHeight: '1.2', marginTop: '2px' }}>({viewingOrder.content && viewingOrder.content.totalTransport ? getFormattedNumberWords(viewingOrder.content.totalTransport) : ''})</div>
                                </td>
                                <td className="border border-black p-1.5 text-center" style={{ border: '1px solid #000', padding: '3.5px' }}>
                                  <div>{toBanglaDigits(viewingOrder.content?.totalApyaon ?? 0)}/-</div>
                                  <div style={{ fontSize: '9.5px', fontWeight: 'normal', color: '#374151', lineHeight: '1.2', marginTop: '2px' }}>({viewingOrder.content && viewingOrder.content.totalApyaon ? getFormattedNumberWords(viewingOrder.content.totalApyaon) : ''})</div>
                                </td>
                                <td className="border border-black p-1.5 text-center font-extrabold" style={{ border: '1px solid #000', padding: '3.5px', fontWeight: 'bold' }}>
                                  <div>{toBanglaDigits(viewingOrder.content?.grandTotal ?? 0)}/-</div>
                                  <div style={{ fontSize: '9.5px', fontWeight: 'bold', color: '#000000', lineHeight: '1.2', marginTop: '2px' }}>({viewingOrder.content && viewingOrder.content.grandTotal ? getFormattedNumberWords(viewingOrder.content.grandTotal) : ''})</div>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        );
                      })()}

                      {/* Words and paragraphs */}
                      <div className="text-left pt-3 mt-3 space-y-1.5" style={{ fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10px', lineHeight: '1.15' }}>
                        <p className="text-justify leading-normal text-black" style={{ fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10px', lineHeight: '1.15', textAlign: 'justify' }}>
                          ০১। যাতায়াত বিলটি সঠিক এবং পূর্বে পরিশোধ করা হয়নি।
                        </p>
                        <p className="text-justify leading-normal text-black" style={{ fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10px', lineHeight: '1.15', textAlign: 'justify' }}>
                          ০২। ২০১৭ সালের আর্থিক ক্ষমতা অর্পণ এর পৃষ্ঠা ১৫ এর অনুচ্ছেদ-২৬.০২ মোতাবেক যাতায়াত খাত (কোড-১৩৫২১২০২০০০-০০৫) অনুযায়ী প্রকৃত খরচ = <strong>{toBanglaDigits(viewingOrder.content?.totalTransport ?? 0)}/- ({viewingOrder.content && viewingOrder.content.totalTransport ? getFormattedNumberWords(viewingOrder.content.totalTransport) : ''})</strong> এবং পৃষ্ঠা ১৪ এর অনুচ্ছেদ-২২.০২ মোতাবেক আপ্যায়ন খাত (কোড-১৩৫২১২০১০০০০০০২) অনুযায়ী প্রকৃত খরচ = <strong>{toBanglaDigits(viewingOrder.content?.totalApyaon ?? 0)}/- ({viewingOrder.content && viewingOrder.content.totalApyaon ? getFormattedNumberWords(viewingOrder.content.totalApyaon) : ''})</strong> অনুমোদন ক্ষমতা উপ-মহাব্যবস্থাপক মহোদয়ের এখতিয়ারাধীন।
                        </p>
                        <p className="text-justify leading-normal text-black" style={{ fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10px', lineHeight: '1.15', textAlign: 'justify' }}>
                          ০৩। এমতাবস্থায়, বর্ণিত খরচ অনুমোদনপূর্বক যাতায়াত ও আপ্যায়ন খাত (প্রযোজ্য ক্ষেত্রে) বিকলন করতঃ মোট = <strong>{toBanglaDigits(viewingOrder.content?.grandTotal ?? 0)}/- ({viewingOrder.content && viewingOrder.content.grandTotal ? getFormattedNumberWords(viewingOrder.content.grandTotal) : ''})</strong> <strong>{viewingOrder.employeeName.replace(/\s*\([^)]*\)\s*$/, '')}, {repDesig}</strong> এর নামে প্রদানের নিমিত্ত নিরীক্ষার অনুরোধ জানিয়ে বাজেট এন্ড এক্সপেন্ডিচার কন্ট্রোল ডিপার্টমেন্ট বরাবর এবং নিরীক্ষান্তে নথি একাউন্টস ডিপার্টমেন্ট বরাবর প্রেরণ করা যেতে পারে।
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Right-aligned payee signature block */}
                  <div className="w-full flex justify-end text-right" style={{ marginTop: '0.25in', marginBottom: '0.1in' }}>
                    <div className="text-right leading-none" style={{ fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10px', paddingRight: '0.1in', lineHeight: '1.15' }}>
                      <p className="font-extrabold text-[10px]" style={{ margin: 0, padding: 0, lineHeight: '1.15' }}>({cleanBracketName(viewingOrder.employeeName.replace(/\s*\([^)]*\)\s*$/, ''))})</p>
                      <p className="text-[10px] font-bold text-slate-800" style={{ margin: 0, padding: 0, marginTop: '3px', lineHeight: '1.15' }}>
                        {repDesig}
                      </p>
                    </div>
                  </div>

                  {/* Left-aligned Routing List */}
                  <div className="w-full text-left mt-4 pl-1" style={{ fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10.5px', lineHeight: '1.4' }}>
                    <div style={{ marginBottom: '0.5in' }}>
                      <p style={{ display: 'inline-block', borderBottom: '1px solid #000', paddingBottom: '5px', fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10.5px', lineHeight: '1.4', margin: 0 }}>
                        এসপিও, (অনলাইন ব্যাংকিং ডিপার্টমেন্ট) সমীপেঃ
                      </p>
                    </div>
                    <div style={{ marginBottom: '0.5in' }}>
                      <p style={{ display: 'inline-block', borderBottom: '1px solid #000', paddingBottom: '5px', fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10.5px', lineHeight: '1.4', margin: 0 }}>
                        এজিএম, (অনলাইন ব্যাংকিং ডিপার্টমেন্ট) সমীপেঃ
                      </p>
                    </div>
                    <div style={{ marginBottom: '0.5in' }}>
                      <p style={{ display: 'inline-block', borderBottom: '1px solid #000', paddingBottom: '5px', fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10.5px', lineHeight: '1.4', margin: 0 }}>
                        ডিজিএম, (অনলাইন ব্যাংকিং ডিপার্টমেন্ট) সমীপেঃ
                      </p>
                    </div>
                    <div style={{ marginBottom: '0.5in' }}>
                      <p style={{ display: 'inline-block', borderBottom: '1px solid #000', paddingBottom: '5px', fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '10.5px', lineHeight: '1.4', margin: 0 }}>
                        ডিজিএম, (বাজেট অ্যান্ড এক্সপেন্ডিচার কন্ট্রোল ডিপার্টমেন্ট) সমীপেঃ
                      </p>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          ) : (
            <OfficeOrderSheet order={viewingOrder} sheetId="printable-order-sheet" />
          )}

        </div>

      </div>
    </div>
  );
}
