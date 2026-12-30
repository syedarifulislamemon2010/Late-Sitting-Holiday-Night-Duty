'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Printer, Save } from 'lucide-react';
import { Implementer, formatDateToDMY, formatDateTimeForPrint } from '../types';

interface TazPrintViewProps {
  formDate: string;
  refValue: string;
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
  implementers: Implementer[];
  saving: boolean;
  editingFormId: number | null;
  onSave: () => void;
}

export default function TazPrintView({
  formDate,
  refValue,
  title,
  purpose,
  applicationName,
  routineDetails,
  subroutineDetails,
  versionInfo,
  needBackendAccess,
  needCoreFtpAccess,
  needBrowserAccess,
  browserPortChange,
  duringTxHour,
  numTeamMembers,
  approxScheduleStart,
  approxScheduleEnd,
  execScheduleStart,
  execScheduleEnd,
  impact,
  requesterName,
  requesterDesignation,
  requesterOrganization,
  implementers,
  saving,
  editingFormId,
  onSave,
}: TazPrintViewProps) {
  const router = useRouter();
  return (
    <>
      <div className="xl:col-span-7 flex flex-col items-center pb-8">
        {/* Live Preview actions toolbar matching 4th picture style */}
        <div className="no-print w-full max-w-[210mm] flex items-center justify-between mb-4 gap-3 bg-transparent p-0">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Live Previewing Area
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => router.push('/dashboard')}
              variant="secondary"
              className="flex items-center gap-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 shadow-sm rounded-xl px-4 py-2 font-bold text-xs cursor-pointer"
            >
              ← Dashboard
            </Button>
            <Button
              onClick={() => window.print()}
              variant="secondary"
              className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-850 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-sm rounded-xl px-4 py-2 font-bold text-xs cursor-pointer"
            >
              <Printer size={13} /> Print Preview
            </Button>
            <Button
              onClick={onSave}
              disabled={saving}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white shadow-md rounded-xl px-4 py-2 font-bold text-xs cursor-pointer"
            >
              <Save size={13} /> {editingFormId ? 'Update Request' : 'Save Request'}
            </Button>
          </div>
        </div>

        {/* Preview Sheet Container */}
        <div className="w-full flex justify-center pb-4">
          <div
            id="taz-print-area"
            className="w-full max-w-[210mm] min-h-[297mm] bg-white dark:bg-slate-950 text-black dark:text-slate-200 p-4 sm:p-[15mm] border-2 border-slate-350 dark:border-slate-800 rounded-3xl print:border-none print:rounded-none print:shadow-none shadow-[0_15px_50px_rgba(0,0,0,0.06)] relative flex flex-col justify-start font-serif text-[11px] leading-relaxed space-y-4"
          >
            {/* Header */}
            <div className="text-center space-y-1">
              <h1 className="text-[20px] font-bold text-black dark:text-white tracking-wide">Janata Bank PLC.</h1>
              <h2 className="text-[12px] font-bold text-black dark:text-slate-300 uppercase tracking-wider">
                Central Data Center (CDC)
              </h2>
              <div className="inline-block border-b border-black dark:border-slate-750 pb-0.5">
                <h3 className="text-[11px] font-bold text-black dark:text-slate-300 italic">
                  Data Extraction/Change/Update Request Form for{' '}
                  <span className="bg-black dark:bg-slate-800 text-white dark:text-slate-100 px-1.5 py-0.5 not-italic font-mono font-bold">
                    T24 Live
                  </span>{' '}
                  Area
                </h3>
              </div>
            </div>

            {/* Form Date */}
            <div className="text-right font-bold text-black dark:text-slate-300 mt-2">
              Date: {formatDateToDMY(formDate)}
            </div>

            {/* Ref & PACS Table (Table 1) */}
            <table className="w-full border-collapse border border-black dark:border-slate-700 border-b-0 text-left">
              <tbody>
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold w-[65%]">
                    Ref: <span className="font-normal font-mono">{refValue}</span>
                  </td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold w-[15%]">PACS ID :</td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 w-[20%]"></td>
                </tr>
              </tbody>
            </table>

            {/* Main Parameters Table Grid (Table 2) */}
            <table className="w-full border-collapse border border-black dark:border-slate-700 text-left mt-0">
              <colgroup>
                <col style={{ width: '30%' }} />
                <col style={{ width: '20%' }} />
                <col style={{ width: '30%' }} />
                <col style={{ width: '20%' }} />
              </colgroup>
              <tbody>
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold">Title</td>
                  <td colSpan={3} className="border border-black dark:border-slate-700 px-2 py-1 break-words">
                    {title}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold">Purpose</td>
                  <td colSpan={3} className="border border-black dark:border-slate-700 px-2 py-1 break-words">
                    {purpose}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold">Application Name</td>
                  <td colSpan={3} className="border border-black dark:border-slate-700 px-2 py-1 break-words">
                    {applicationName}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold">Routine Details</td>
                  <td colSpan={3} className="border border-black dark:border-slate-700 px-2 py-1 whitespace-pre-wrap break-words">
                    {routineDetails}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold">Subroutine Details</td>
                  <td colSpan={3} className="border border-black dark:border-slate-700 px-2 py-1 whitespace-pre-wrap break-words">
                    {subroutineDetails}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold">
                    Version (Routine, Subroutine)
                  </td>
                  <td colSpan={3} className="border border-black dark:border-slate-700 px-2 py-1 break-words">
                    {versionInfo}
                  </td>
                </tr>

                {/* Access Flags Checklist Grid */}
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold text-[10px]">
                    Need Backend Access? (Yes/No)
                  </td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 text-center font-mono font-bold">
                    {needBackendAccess}
                  </td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold text-[10px]">
                    Need Core FTP Access? (Yes/No)
                  </td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 text-center font-mono font-bold">
                    {needCoreFtpAccess}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold text-[10px]">
                    Need Browser access? (Yes/No)
                  </td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 text-center font-mono font-bold">
                    {needBrowserAccess}
                  </td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold text-[10px]">
                    Browser Port Change? (Yes/No)
                  </td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 text-center font-mono font-bold">
                    {browserPortChange}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold text-[10px]">
                    During Transaction hour? (Yes/No)
                  </td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 text-center font-mono font-bold">
                    {duringTxHour}
                  </td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold text-[10px]">
                    Number of Team Member
                  </td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 text-center font-mono font-bold">
                    {String(numTeamMembers).padStart(2, '0')}
                  </td>
                </tr>

                {/* Schedule Ranges */}
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold">Approximated Schedule</td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 text-center font-bold font-mono">Date</td>
                  <td colSpan={2} className="border border-black dark:border-slate-700 px-2 py-1 font-mono text-center font-bold text-[10px] break-words">
                    {formatDateTimeForPrint(approxScheduleStart)}{' '}
                    {approxScheduleEnd ? ` – ${formatDateTimeForPrint(approxScheduleEnd)}` : ''}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold">Execution Schedule</td>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 text-center font-bold font-mono">Date</td>
                  <td colSpan={2} className="border border-black dark:border-slate-700 px-2 py-1 font-mono text-center font-bold text-[10px] break-words">
                    {formatDateTimeForPrint(execScheduleStart)}{' '}
                    {execScheduleEnd ? ` – ${formatDateTimeForPrint(execScheduleEnd)}` : ''}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold">Impact *</td>
                  <td colSpan={3} className="border border-black dark:border-slate-700 px-2 py-1 break-words">
                    {impact}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Requester Info Section */}
            <div className="space-y-1">
              <h4 className="font-bold underline text-black dark:text-white">Requester Details:</h4>
              <table className="w-full border-collapse border border-black dark:border-slate-700 text-center">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 font-bold">
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[30%]">Requester Name</th>
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[25%]">Designation</th>
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[25%]">Organization</th>
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[20%]">Sign</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="h-10">
                    <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold">{requesterName}</td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1">{requesterDesignation}</td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1">{requesterOrganization}</td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1"></td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* TAAJ Committee Opinion Sign Block */}
            <div className="space-y-1">
              <h4 className="font-bold underline text-black dark:text-white">TAAJ Committee Opinion:</h4>
              <table className="w-full border-collapse border border-black dark:border-slate-700 text-center">
                <tbody>
                  <tr className="h-12">
                    <td className="border border-black dark:border-slate-700 px-2 py-1 w-[20%]"></td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1 w-[20%]"></td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1 w-[20%]"></td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1 w-[20%]"></td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1 w-[20%]"></td>
                  </tr>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 font-bold text-[9px] h-6">
                    <td className="border border-black dark:border-slate-700 px-1 py-0.5">Core Cell</td>
                    <td className="border border-black dark:border-slate-700 px-1 py-0.5">Migration Cell</td>
                    <td className="border border-black dark:border-slate-700 px-1 py-0.5">User Cell</td>
                    <td className="border border-black dark:border-slate-700 px-1 py-0.5">
                      Development &amp; Customization Cell
                    </td>
                    <td className="border border-black dark:border-slate-700 px-1 py-0.5">DGM</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Approval Details Sign Block */}
            <div className="space-y-1">
              <h4 className="font-bold underline text-black dark:text-white">Approval Details (CDC &amp; Network):</h4>
              <table className="w-full border-collapse border border-black dark:border-slate-700 text-center">
                <tbody>
                  <tr className="h-12">
                    <td className="border border-black dark:border-slate-700 px-2 py-1 w-[25%]"></td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1 w-[25%]"></td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1 w-[25%]"></td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1 w-[25%]"></td>
                  </tr>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 font-bold text-[9px] h-6">
                    <td className="border border-black dark:border-slate-700 px-1 py-0.5">CDC</td>
                    <td className="border border-black dark:border-slate-700 px-1 py-0.5">Cell In-charge</td>
                    <td className="border border-black dark:border-slate-700 px-1 py-0.5">AGM</td>
                    <td className="border border-black dark:border-slate-700 px-1 py-0.5">DGM</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Implementers Section */}
            <div className="space-y-1">
              <h4 className="font-bold underline text-black dark:text-white">Implementer Details:</h4>
              <table className="w-full border-collapse border border-black dark:border-slate-700 text-center">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 font-bold">
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[10%]">SL</th>
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[35%]">Name</th>
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[20%]">Designation</th>
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[20%]">Organization</th>
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[15%]">Signature</th>
                  </tr>
                </thead>
                <tbody>
                  {implementers.map((impl, idx) => (
                    <tr key={idx} className="h-8">
                      <td className="border border-black dark:border-slate-700 px-2 py-1 font-mono">{idx + 1}.</td>
                      <td className="border border-black dark:border-slate-700 px-2 py-1 font-bold text-left">
                        {impl.name}
                      </td>
                      <td className="border border-black dark:border-slate-700 px-2 py-1">{impl.designation}</td>
                      <td className="border border-black dark:border-slate-700 px-2 py-1">{impl.organization}</td>
                      <td className="border border-black dark:border-slate-700 px-2 py-1"></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Attended by Section */}
            <div className="space-y-1 pt-1">
              <h4 className="font-bold text-black dark:text-white">Attended by: N/A</h4>
              <table className="w-full border-collapse border border-black dark:border-slate-700 text-center">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 font-bold">
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[10%]">SL#</th>
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[40%]">Name</th>
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[20%]">Designation</th>
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[15%]">Cell</th>
                    <th className="border border-black dark:border-slate-700 px-2 py-1 w-[15%]">Signature</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="h-8">
                    <td className="border border-black dark:border-slate-700 px-2 py-1 font-mono">1.</td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1"></td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1"></td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1">CDC</td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1"></td>
                  </tr>
                  <tr className="h-8">
                    <td className="border border-black dark:border-slate-700 px-2 py-1 font-mono">2.</td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1"></td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1"></td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1">CDC</td>
                    <td className="border border-black dark:border-slate-700 px-2 py-1"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          body {
            background: white !important;
            color: black !important;
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
          }
          main,
          .flex-1,
          .p-4,
          .sm\:p-6,
          .lg\:p-8,
          .grid,
          .grid-cols-1,
          .xl\:grid-cols-12,
          .xl\:col-span-7,
          .overflow-x-auto,
          .no-print-scrollbar {
            position: static !important;
            width: auto !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            box-shadow: none !important;
            border: none !important;
            background: transparent !important;
            display: block !important;
            float: none !important;
            overflow: visible !important;
          }
          #taz-print-area {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            min-height: auto !important;
            padding-top: 15mm !important;
            padding-bottom: 15mm !important;
            padding-left: 15mm !important;
            padding-right: 15mm !important;
            margin: 0 auto !important;
            border: none !important;
            box-shadow: none !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            overflow: visible !important;
          }
          #taz-print-area,
          #taz-print-area *:not(.bg-black):not(.bg-slate-100) {
            background-color: transparent !important;
            color: #000000 !important;
            border-color: #000000 !important;
          }
          #taz-print-area .bg-black,
          #taz-print-area .bg-black * {
            background-color: #000000 !important;
            color: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #taz-print-area .bg-slate-100,
          #taz-print-area .bg-slate-100 * {
            background-color: #f1f5f9 !important;
            color: #000000 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print,
          .no-print * {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
}
