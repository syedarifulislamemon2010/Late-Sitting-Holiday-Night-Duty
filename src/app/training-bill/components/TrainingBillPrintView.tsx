'use client';

import { toBanglaDigits } from '@/lib/bengali-converter';
import { formatFileNoToBangla } from '@/lib/file-no-helper';
import {
  TrainingDurationMode,
  TrainingExpenseType,
  TrainingLocationType,
  TrainingMode,
  TrainingScope,
  buildTrainingDateSummaryText,
  buildTrainingOfficeLocationText,
  buildTrainingSubjectLine,
  calculateTrainingBillSummary,
  formatApplicantCleanDesignation,
  formatApplicantDisplayName,
  formatTrainingSlashDateBn,
  resolveExpenseDescriptionLabel,
  stripWrappingQuotes,
} from '@/lib/training-bill';

export interface TrainingBillPrintData {
  trainingMode: TrainingMode;
  trainingScope: TrainingScope;
  departmentName: string;
  locationType: TrainingLocationType;
  customLocation?: string | null;
  trainingTopic: string;
  refNo: string;
  refDate: string;
  durationMode: TrainingDurationMode;
  startDate: string;
  endDate: string;
  workingDays: number;
  expenseType: TrainingExpenseType;
  customExpenseLabel?: string | null;
  dailyRate: number;
  signatureDate: string;
  applicantName: string;
  applicantDesignation: string;
  applicantBankId: string;
  applicantFileNo?: string | null;
}

interface TrainingBillPrintViewProps {
  data: TrainingBillPrintData;
}

export default function TrainingBillPrintView({ data }: TrainingBillPrintViewProps) {
  const venueLabel = buildTrainingOfficeLocationText({
    trainingScope: data.trainingScope,
    departmentName: data.departmentName,
    locationType: data.locationType,
    customLocation: data.customLocation,
  });

  const subjectBody = buildTrainingSubjectLine({
    trainingMode: data.trainingMode,
    trainingScope: data.trainingScope,
    departmentName: data.departmentName,
    locationType: data.locationType,
    customLocation: data.customLocation,
    trainingTopic: data.trainingTopic,
  });

  const effectiveDays = data.durationMode === 'SINGLE' ? 1 : Math.max(1, data.workingDays || 1);

  const dateSummaryText = buildTrainingDateSummaryText({
    durationMode: data.durationMode,
    startDate: data.startDate,
    endDate: data.endDate,
    workingDays: effectiveDays,
  });

  const topicClean = stripWrappingQuotes(data.trainingTopic) || 'ট্রেইনিং বিষয়';
  const refNoClean = stripWrappingQuotes(data.refNo) || 'সূত্র নং';
  const refDateBn = formatTrainingSlashDateBn(data.refDate);
  const trainingTypeWord = data.trainingMode === 'ONLINE' ? 'অনলাইন ট্রেইনিং' : 'ট্রেইনিং';
  const expenseLabel = resolveExpenseDescriptionLabel(data.expenseType, data.customExpenseLabel);
  const calc = calculateTrainingBillSummary(data.dailyRate, effectiveDays);

  const displayName = formatApplicantDisplayName(data.applicantName);
  const displayDesig = formatApplicantCleanDesignation(data.applicantDesignation);
  const bankIdBn = toBanglaDigits(data.applicantBankId || '-');
  const fileNoBn = data.applicantFileNo ? formatFileNoToBangla(data.applicantFileNo) : '-';
  const sigDateBn = formatTrainingSlashDateBn(data.signatureDate);

  return (
    <>
      <div className="w-full flex justify-center pb-4">
        <div
          id="printable-training-bill-sheet"
          className="w-full max-w-[210mm] min-h-[297mm] bg-white text-black border border-slate-300 dark:border-slate-700 print:border-none shadow-[0_15px_50px_rgba(0,0,0,0.08)] print:shadow-none flex flex-col justify-start"
          style={{
            paddingTop: '0.75in',
            paddingBottom: '0.75in',
            paddingLeft: '0.85in',
            paddingRight: '0.75in',
            boxSizing: 'border-box',
          }}
        >
          <div contentEditable={true} suppressContentEditableWarning={true} className="flex flex-col justify-start">
            <div>
              {/* Fixed Department Header */}
              <div className="text-center space-y-0.5 mb-6">
                <h2 className="font-bold text-black m-0" style={{ fontSize: '18px', lineHeight: '1.3' }}>
                  অনলাইন ব্যাংকিং ডিপার্টমেন্ট
                </h2>
                <p className="text-black m-0" style={{ fontSize: '14px', lineHeight: '1.3' }}>
                  জনতা ব্যাংক পিএলসি.
                </p>
                <p className="text-black m-0" style={{ fontSize: '14px', lineHeight: '1.3' }}>
                  প্রধান কার্যালয়, ঢাকা-১০০০।
                </p>
              </div>

              {/* Dynamic Subject Line */}
              <div className="text-justify text-black mb-5" style={{ fontSize: '13.5px', lineHeight: '1.6' }}>
                <span className="font-bold">বিষয়ঃ </span>
                <span className="font-bold underline decoration-black underline-offset-4">{subjectBody}</span>
              </div>

              {/* Section Caption */}
              <p className="text-left text-black mb-1.5 font-medium" style={{ fontSize: '13px' }}>
                যাতায়াত বিলঃ
              </p>

              {/* 5-Column Conveyance Bill Table */}
              <table
                className="w-full border-collapse border border-black text-center text-black"
                style={{ fontSize: '12.5px', lineHeight: '1.4' }}
              >
                <thead>
                  <tr className="font-bold border-b border-black">
                    <th className="border border-black px-2 py-2 text-center align-middle w-[18%]">তারিখ</th>
                    <th className="border border-black px-2 py-2 text-center align-middle w-[22%]">
                      অফিস/কার্যালয়/শাখা/
                      <br />
                      স্থানের নাম
                    </th>
                    <th className="border border-black px-2 py-2 text-center align-middle w-[32%]">সম্পাদিত কাজের বিবরণ</th>
                    <th className="border border-black px-2 py-2 text-center align-middle w-[12%]">খরচের বিবরণ</th>
                    <th className="border border-black px-2 py-2 text-center align-middle w-[16%]">
                      খরচের পরিমান
                      <br />
                      (যাওয়া ও আসা)
                      <br />
                      (টাকা)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-2 py-3 text-center align-top">{dateSummaryText}</td>
                    <td className="border border-black px-2 py-3 text-center align-top">{venueLabel}</td>
                    <td className="border border-black px-2.5 py-3 text-center align-top">
                      <div className="font-bold">“{topicClean}”</div>
                      <div className="underline decoration-black underline-offset-2 mt-0.5">সূত্র নং-</div>
                      <div>“{refNoClean}”</div>
                      <div className="mt-0.5">
                        <span className="font-bold">তারিখঃ {refDateBn} ইং</span> শীর্ষক {trainingTypeWord} এ অংশগ্রহণের জন্য যাতায়াত বাবদ খরচ।
                      </div>
                    </td>
                    <td className="border border-black px-2 py-3 text-center align-top">{expenseLabel}</td>
                    <td className="border border-black px-2 py-3 text-center align-top whitespace-nowrap">
                      <div>
                        {calc.rateBn} x {calc.daysBn} = {calc.totalBn}/-
                      </div>
                      <div>({calc.totalWordsBn}) টাকা</div>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Right-aligned Officer Signature Block */}
              <div className="mt-10 flex justify-end">
                <div className="text-left min-w-[235px]" style={{ fontSize: '13px', lineHeight: '1.5' }}>
                  <p className="underline decoration-black underline-offset-4 font-medium mb-8">স্বাক্ষরঃ</p>
                  <p className="font-medium m-0">({displayName})</p>
                  <p className="m-0">{displayDesig},</p>
                  <p className="m-0">ব্যাংক আইডি-{bankIdBn}</p>
                  <p className="m-0">ব্যক্তিগত নথি নং-{fileNoBn}</p>
                  <p className="m-0">অনলাইন ব্যাংকিং ডিপার্টমেন্ট,</p>
                  <p className="m-0">জনতা ব্যাংক পিএলসি.</p>
                  <p className="m-0">তারিখঃ {sigDateBn} ইং</p>
                </div>
              </div>
            </div>

            {/* Bottom Recommendation Footer (natural ~0.55in gap below signature block) */}
            <div className="text-left text-black" style={{ marginTop: '0.55in', fontSize: '13.5px', lineHeight: '1.5' }}>
              <p className="m-0">
                {expenseLabel} মোট {calc.totalBn}/- ({calc.totalWordsBn}) টাকা পরিশোধের জন্য সুপারিশ করা হলো।
              </p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        #printable-training-bill-sheet,
        #printable-training-bill-sheet * {
          font-family: 'SolaimanLipi', 'Nikosh', 'Noto Sans Bengali', sans-serif !important;
          color: #000000;
          letter-spacing: normal !important;
        }

        .dark #printable-training-bill-sheet {
          background-color: #ffffff !important;
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 0 !important;
          }

          .no-print, footer, header, nav, aside, .sidebar-wrapper, .mobile-nav-top {
            display: none !important;
          }

          html, body {
            width: 210mm !important;
            height: 297mm !important;
            max-height: 297mm !important;
            overflow: hidden !important;
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
            box-sizing: border-box !important;
          }

          main, .flex-1, .p-4, .lg\\:p-8, .p-6, .grid, .xl\\:col-span-8 {
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: transparent !important;
            width: auto !important;
            height: auto !important;
            max-height: none !important;
            overflow: visible !important;
          }

          #printable-training-bill-sheet {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 210mm !important;
            height: 297mm !important;
            min-height: 297mm !important;
            max-height: 297mm !important;
            padding-top: 0.75in !important;
            padding-bottom: 0.75in !important;
            padding-left: 0.85in !important;
            padding-right: 0.75in !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            page-break-after: avoid !important;
            page-break-before: avoid !important;
            page-break-inside: avoid !important;
          }

          #printable-training-bill-sheet * {
            background-color: transparent !important;
            color: #000000 !important;
            border-color: #000000 !important;
          }
        }
      `}</style>
    </>
  );
}
