'use client';

import { Employee, RequisitionItem } from '../types';

interface HardwarePrintViewProps {
  previewReq: {
    requisitionDate: string;
    subjectLine: string;
    items: RequisitionItem[];
    requester?: {
      name: string;
    };
  };
  bodyParagraph: string;
  selectedApplicantEmp: Employee | null;
  getBnDateString: (dateStr: string) => string;
  cleanDesignation: (desig: string) => string;
}

export default function HardwarePrintView({
  previewReq,
  bodyParagraph,
  selectedApplicantEmp,
  getBnDateString,
  cleanDesignation,
}: HardwarePrintViewProps) {
  return (
    <>
      <div className="xl:col-span-8 w-full flex justify-center pb-4">
        <div
          id="printable-hardware-requisition-sheet"
          className="w-full max-w-[216mm] min-h-[355mm] bg-white text-black border border-slate-350 dark:border-slate-800 print:border-none shadow-[0_15px_50px_rgba(0,0,0,0.08)] print:shadow-none flex flex-col justify-start"
          style={{
            paddingTop: '0.8in',
            paddingBottom: '1in',
            paddingLeft: '1.3in',
            paddingRight: '0.6in',
            boxSizing: 'border-box',
          }}
        >
          {/* Upper block */}
          <div className="flex flex-col justify-start" contentEditable={true} suppressContentEditableWarning={true}>
            {/* Top Header */}
            <div className="text-right space-y-1 font-bold pr-1">
              <h2 className="text-black" style={{ letterSpacing: 'normal', fontSize: '20pt', lineHeight: 'normal' }}>
                অনলাইন ব্যাংকিং ডিপার্টমেন্ট
              </h2>
              <p className="text-xs text-black" style={{ letterSpacing: 'normal' }}>
                তারিখঃ {getBnDateString(previewReq.requisitionDate)} ইং
              </p>
            </div>

            {/* Subject line */}
            <div className="text-left text-[13px] leading-relaxed text-black mt-4">
              <span className="font-bold">বিষয়ঃ </span>
              <span className="font-bold inline-block border-b border-black pb-0.5">
                {previewReq.subjectLine.replace('বিষয়ঃ ', '').replace('विषয়ঃ ', '')}
              </span>
            </div>

            {/* Body Paragraph */}
            <p className="text-justify text-[13px] leading-relaxed text-black tracking-normal mt-4">{bodyParagraph}</p>

            {/* Table */}
            <table className="w-full text-center border-collapse border border-black mt-4 mb-4 text-[13px]">
              <thead>
                <tr className="bg-slate-50/20 font-bold border-b border-black">
                  <th className="border border-black px-2 py-1.5 text-center font-bold w-[12%]">ক্রমিক নং</th>
                  <th className="border border-black px-3 py-1.5 text-center font-bold w-[35%]">কর্মকর্তার নাম</th>
                  <th className="border border-black px-3 py-1.5 text-center font-bold w-[25%]">পদবী</th>
                  <th className="border border-black px-3 py-1.5 text-center font-bold w-[28%]">প্রয়োজনীয় হার্ডওয়্যার</th>
                </tr>
              </thead>
              <tbody>
                {previewReq.items.map((item, idx) => (
                  <tr key={idx} className="border-b border-black">
                    <td className="border border-black px-2 py-2 text-center">{item.serialNo}</td>
                    <td className="border border-black px-3 py-2 text-left">{item.officerNameSnapshot}</td>
                    <td className="border border-black px-3 py-2 text-center">{item.officerDesignationSnapshot}</td>
                    <td className="border border-black px-3 py-2 text-center">{item.hardwareLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Closing Paragraph */}
            <p className="text-justify text-[13px] leading-relaxed text-black mt-4">
              এমতাবস্থায়, উপরে উল্লেখিত সমস্যা সমাধানের জন্য প্রয়োজনীয় ব্যবস্থা গ্রহণের অনুরোধ জানিয়ে নথিটি অত্র ডিপার্টমেন্টের{' '}
              <strong>
                <em>হার্ডওয়্যার সেল</em>
              </strong>{' '}
              বরাবর প্রেরণ করা যেতে পারে।
            </p>
          </div>

          {/* Bottom Signature and Receivers block */}
          <div className="mt-10 space-y-12" contentEditable={true} suppressContentEditableWarning={true}>
            {/* Signature block */}
            <div className="flex justify-end">
              <div className="text-right space-y-1 pr-2">
                <p className="text-[13px]">
                  ({(previewReq.requester?.name || selectedApplicantEmp?.name || '[আবেদনকারীর নাম]').replace(/^জনাব\s+/, '')})
                </p>
                <p className="text-[13px]">
                  {selectedApplicantEmp ? cleanDesignation(selectedApplicantEmp.designation) : '[আবেদনকারীর পদবী]'}
                </p>
              </div>
            </div>

            {/* Receiver destinations list */}
            <div className="space-y-16 pt-2 text-left text-[13px] leading-relaxed text-black">
              <p className="underline">এসপিও, (অনলাইন ব্যাংকিং ডিপার্টমেন্ট) সমীপেঃ</p>
              <p className="underline">এজিএম, (অনলাইন ব্যাংকিং ডিপার্টমেন্ট) সমীপেঃ</p>
              <p className="underline">ডিজিএম, (অনলাইন ব্যাংকিং ডিপার্টমেন্ট) সমীপেঃ</p>
            </div>
          </div>
        </div>
      </div>

      {/* Print specific CSS wrapper */}
      <style>{`
        /* Universal font styling on screen preview sheet */
        #printable-hardware-requisition-sheet, 
        #printable-hardware-requisition-sheet * {
          font-family: 'SolaimanLipi', 'Nikosh', 'Noto Sans Bengali', sans-serif !important;
          font-size: 11px !important;
          color: #000000;
          line-height: 1.5 !important;
        }

        #printable-hardware-requisition-sheet h2 {
          font-size: 20px !important;
        }

        .dark #printable-hardware-requisition-sheet {
          background-color: #090d16 !important;
          border-color: #1e293b !important;
        }
        
        .dark #printable-hardware-requisition-sheet * {
          color: #f8fafc !important;
          border-color: #334155 !important;
        }

        .dark #printable-hardware-requisition-sheet table,
        .dark #printable-hardware-requisition-sheet tr,
        .dark #printable-hardware-requisition-sheet th,
        .dark #printable-hardware-requisition-sheet td {
          border-color: #334155 !important;
        }

        .dark #printable-hardware-requisition-sheet .border-black {
          border-color: #f8fafc !important;
        }

        #printable-hardware-requisition-sheet h2 {
          font-size: 20pt !important;
          line-height: normal !important;
        }

        @media print {
          @page {
            size: legal portrait;
            margin: 0 !important;
          }
          
          /* Hide web portal elements */
          .no-print, footer, header, nav, aside, .sidebar-wrapper, .mobile-nav-top {
            display: none !important;
          }

          html, body {
            width: 216mm !important;
            height: 355mm !important;
            max-height: 355mm !important;
            overflow: hidden !important;
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
            box-sizing: border-box !important;
          }

          /* Reset wrapping elements layouts */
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

          /* Format sheet layout absolute on legal sheet size */
          #printable-hardware-requisition-sheet {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 216mm !important;
            height: 355mm !important;
            min-height: 355mm !important;
            max-height: 355mm !important;
            padding-top: 0.8in !important;
            padding-bottom: 1in !important;
            padding-left: 1.3in !important;
            padding-right: 0.6in !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            overflow: hidden !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: flex-start !important;
            page-break-after: avoid !important;
            page-break-before: avoid !important;
            page-break-inside: avoid !important;
          }

          #printable-hardware-requisition-sheet * {
            background-color: transparent !important;
            color: #000000 !important;
            border-color: #000000 !important;
          }
        }
      `}</style>
    </>
  );
}
