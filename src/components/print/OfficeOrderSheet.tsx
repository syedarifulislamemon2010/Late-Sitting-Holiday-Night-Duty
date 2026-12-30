import React from 'react';
import { toBanglaDigits } from '@/lib/bengali-converter';
import { getShortDesignation, renderDatesInPairs, cleanBracketName } from '@/lib/print-helpers';
import { sanitizeOrderHtml } from '@/lib/sanitize';

export const JANATA_BANK_LOGO_SVG_INNER = `<g>
  <path fill="currentColor" d="M175.7,351.4c-53.1,0-96.4-43.3-96.4-96.4c0-24.9,9.5-48.6,26.6-66.5l8.2,7.9c-15.1,15.8-23.5,36.7-23.5,58.7c0,46.9,38.1,85.1,85,85.1c46.9,0,85.1-38.2,85.1-85.1v-97.7h11.4v97.7C272.1,308.1,228.9,351.4,175.7,351.4z"/>
  <path fill="currentColor" d="M175.7,329.1c-41.3,0-74.9-33.6-74.9-74.9c0-19.4,7.3-37.7,20.7-51.7l8.2,7.9c-11.3,11.8-17.5,27.4-17.5,43.9c0,35.1,28.5,63.6,63.5,63.6c35.1,0,63.6-28.5,63.6-63.6v-96.9h11.4v96.9C250.7,295.4,217,329.1,175.7,329.1z"/>
  <path fill="currentColor" d="M175.7,306.8c-29.5,0-53.4-24-53.4-53.5c0-13.8,5.2-26.9,14.8-36.9l8.2,7.9c-7.5,7.8-11.6,18.2-11.6,29c0,23.2,18.9,42.1,42.1,42.1c23.2,0,42.1-18.9,42.1-42.1v-96.1h11.4v96.1C229.2,282.8,205.2,306.8,175.7,306.8z"/>
  <path fill="currentColor" d="M175.7,284.4c-17.6,0-32-14.3-32-32c0-8.3,3.1-16.1,8.8-22.1l8.2,7.9c-3.7,3.8-5.7,8.9-5.7,14.2c0,11.4,9.2,20.6,20.6,20.6c11.4,0,20.6-9.2,20.6-20.6v-95.2h11.4v95.2C207.7,270.1,193.3,284.4,175.7,284.4z"/>
  <path fill="currentColor" d="M400.1,255.1c9.9-7.8,15.9-19.8,15.9-32.7c0-23-18.7-41.6-41.6-41.6h-85.1v11.7h85.1c16.5,0,29.9,13.4,29.9,29.9c0,11.8-7,22.5-17.8,27.3l-12.1,5.4l12.1,5.4c10.8,4.8,17.8,15.5,17.8,27.3c0,16.5-13.4,30-29.9,30H270.2c-2.7,4.1-5.8,8-9,11.7h113.1c23,0,41.6-18.7,41.6-41.7C416,274.8,410,262.8,400.1,255.1z"/>
  <path fill="currentColor" d="M442.1,218.5c0-33.9-27.6-61.5-61.5-61.5h-91.4v11.4h91.4c27.7,0,50.2,22.5,50.2,50.2c0,12.1-4.4,23.8-12.3,32.8l-3.3,3.7l3.3,3.7c7.9,9.1,12.3,20.8,12.3,32.9c0,27.7-22.5,50.2-50.2,50.2h-132c-5,4.2-10.5,8-16.2,11.4h148.2c33.9,0,61.5-27.6,61.5-61.5c0-13.2-4.3-26-12.1-36.6C437.9,244.6,442.1,231.8,442.1,218.5z"/>
  <path fill="currentColor" d="M362.7,204.7h-73.5v11.4h73.5c5.4,0,9.7,4.3,9.7,9.7c0,2.6-1,5-2.9,6.9c-1.8,1.8-4.2,2.8-6.8,2.8h-73.5v11.4h73.5c5.7,0,11-2.2,14.9-6.2c4-4,6.2-9.3,6.2-14.9C383.8,214.2,374.3,204.7,362.7,204.7z"/>
  <path fill="currentColor" d="M362.7,263.3h-73.8c-0.3,3.8-0.8,7.6-1.4,11.4h75.2c5.4,0,9.7,4.4,9.7,9.7c0,2.6-1,5.1-2.9,6.9c-1.8,1.8-4.3,2.8-6.8,2.8h-80.4c-1.4,3.9-3.1,7.7-4.9,11.4h85.4c5.6,0,10.9-2.2,14.8-6.1c4-3.9,6.3-9.3,6.3-15C383.8,272.7,374.3,263.3,362.7,263.3z"/>
  <path fill="currentColor" d="M255.8,420.3c-64.5,0-129-12.9-192.9-38.6l-2.7-1.1l-0.7-2.8c-24.7-97.3-24.7-177.2,0.2-244.3l0.9-2.4l2.3-0.9c128.4-51.4,258.3-51.4,386.2,0l2.7,1.1l0.7,2.8c24.7,97.3,24.7,177.2-0.2,244.3l-0.9,2.4-2.3,0.9C384.9,407.4,320.3,420.3,255.8,420.3z M69.8,372.2c123.4,48.9,248.8,48.9,372.7-0.1c22.9-63.7,22.8-139.8-0.3-232.3c-123.4-48.9-248.8-48.9-372.7,0.1C46.6,203.6,46.7,279.7,69.8,372.2z"/>
</g>`;

export function formatOfficeOrderDateBn(orderDate: string | undefined | null): string {
  if (!orderDate) return '';
  const isoMatch = orderDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return toBanglaDigits(`${day}-${month}-${year}`);
  }
  const parsed = new Date(orderDate);
  if (Number.isNaN(parsed.getTime())) return toBanglaDigits(orderDate);
  return toBanglaDigits(
    parsed.toLocaleDateString('bn-BD', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-')
  );
}

export interface PrintableOrderDuty {
  employeeName?: string;
  name?: string;
  designation?: string | null;
  dates?: string | string[];
  datesFormatted?: string;
  date?: string;
  description?: string | null;
}

export interface PrintableOfficeOrder {
  orderRef: string;
  orderDate: string;
  category?: string;
  dutiesJson?: string | null;
  duties?: PrintableOrderDuty[];
  content?: {
    openingParagraph?: string;
    signingOfficer?: string;
    signingDesignation?: string;
    orderText?: string;
    headerMode?: 'with_header' | 'without_header';
  } | null;
}

export function resolveOfficeOrderDuties(order: Pick<PrintableOfficeOrder, 'duties' | 'dutiesJson'>): PrintableOrderDuty[] {
  if (Array.isArray(order.duties) && order.duties.length > 0) {
    return order.duties;
  }
  if (order.dutiesJson) {
    try {
      const parsed = JSON.parse(order.dutiesJson);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function formatOfficerDisplayName(group: Pick<PrintableOrderDuty, 'employeeName' | 'name'>): string {
  const rawName = (group.employeeName || group.name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (!rawName) return '';
  return rawName.startsWith('জনাব') ? rawName : `জনাব ${rawName}`;
}

export function formatDutyShortDesignation(designation: string | undefined | null): string {
  if (!designation) return '';
  return getShortDesignation(designation) || (designation.match(/\(([^)]+)\)/)?.[1] ?? designation);
}

interface OfficeOrderSheetProps {
  order: PrintableOfficeOrder;
  sheetId?: string;
  showShadow?: boolean;
}

/**
 * Canonical A4 Office Order sheet matching `/roster` & `/documents` print preview.
 */
export default function OfficeOrderSheet({
  order,
  sheetId,
  showShadow = true,
}: OfficeOrderSheetProps) {
  const headerMode = order.content?.headerMode || 'with_header';
  const dutiesList = resolveOfficeOrderDuties(order);
  const bodyHtml = sanitizeOrderHtml(order.content?.orderText || order.content?.openingParagraph || '');

  return (
    <div
      id={sheetId}
      className={`w-[210mm] min-h-[297mm] bg-white border border-slate-200 text-black ${showShadow ? 'shadow-lg ' : ''}flex flex-col justify-between relative text-left font-sans leading-relaxed text-[12px] shrink-0`}
      style={{
        color: '#000000',
        backgroundColor: '#ffffff',
        fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif',
        fontSize: '12px',
        lineHeight: '1.6',
        padding: '1.0in',
        boxSizing: 'border-box',
      }}
    >
      <div>
        {/* Janata Bank PLC Header */}
        <div
          className={`w-full flex justify-between items-start pb-1.5 ${
            headerMode === 'with_header' ? 'border-b-2 border-[#0b5e9e]' : 'border-b-2 border-transparent'
          }`}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            paddingBottom: '6px',
            borderBottom: headerMode === 'with_header' ? '2px solid #0b5e9e' : '2px solid transparent',
            width: '100%',
          }}
        >
          {headerMode === 'with_header' ? (
            <div className="flex items-start gap-2 text-left" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', textAlign: 'left' }}>
              <svg
                viewBox="0 0 512 512"
                style={{ width: '44px', height: '44px', color: '#0b5e9e', flexShrink: 0 }}
                className="text-[#0b5e9e] shrink-0"
                fill="none"
                dangerouslySetInnerHTML={{ __html: JANATA_BANK_LOGO_SVG_INNER }}
              />
              <div className="font-serif leading-none mt-0.5">
                <h2
                  className="bank-title"
                  style={{
                    fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif',
                    fontSize: '20px',
                    fontWeight: 'bold',
                    color: '#0b5e9e',
                    lineHeight: '1.15',
                    margin: 0,
                  }}
                >
                  জনতা ব্যাংক পিএলসি.
                </h2>
                <p
                  style={{
                    fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    color: '#555555',
                    marginTop: '2px',
                    lineHeight: '1.0',
                    margin: 0,
                  }}
                >
                  উন্নয়নে আপনার বিশ্বস্ত অংশীদার
                </p>
              </div>
            </div>
          ) : (
            <div className="invisible select-none" style={{ width: '44px', height: '44px', visibility: 'hidden' }} aria-hidden="true" />
          )}

          <div className="text-right mt-1" style={{ textAlign: 'right', marginTop: '4px' }}>
            <h3
              className="dept-title"
              style={{
                fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif',
                fontSize: '20px',
                fontWeight: 'bold',
                color: '#000000',
                lineHeight: '1.0',
                marginTop: '5px',
                letterSpacing: 'normal',
                marginBottom: 0,
              }}
            >
              অনলাইন ব্যাংকিং ডিপার্টমেন্ট
            </h3>
          </div>
        </div>

        {/* Reference and Date */}
        <div
          className="w-full flex justify-between items-center text-[11px] pt-1 pb-1 border-b border-black/10 mt-1 memo-line"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif',
            fontSize: '11px',
            lineHeight: '1.0',
            paddingTop: '4px',
            paddingBottom: '4px',
            borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
            marginTop: '4px',
            marginBottom: '0.25in',
            width: '100%',
          }}
        >
          <span className="font-bold" style={{ fontWeight: 'bold' }}>সূত্রঃ {order.orderRef}</span>
          <span className="font-bold" style={{ fontWeight: 'bold' }}>
            তারিখঃ {formatOfficeOrderDateBn(order.orderDate)} ইং
          </span>
        </div>

        {/* Title and Main Body */}
        <div
          className="flex-1 flex flex-col justify-start pt-1 text-[11px]"
          style={{
            fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif',
            fontSize: '11px',
            lineHeight: '1.0',
          }}
        >
          <div className="space-y-2">
            <h2
              className="text-center text-[14px] font-extrabold underline decoration-black underline-offset-4 mt-4 leading-none office-order-title"
              style={{
                fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif',
                fontSize: '14px',
                fontWeight: 800,
                textAlign: 'center',
                textDecoration: 'underline',
                textUnderlineOffset: '4px',
                marginTop: '16px',
                lineHeight: '1.0',
              }}
            >
              অফিস নির্দেশ
            </h2>

            <p
              className="text-justify leading-normal mt-2 text-[11px] text-slate-950 text-indent-8 body-paragraph"
              style={{
                fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif',
                fontSize: '11px',
                lineHeight: '1.5',
                textIndent: '0.5in',
                textAlign: 'justify',
                color: '#020617',
                marginTop: '8px',
              }}
              dangerouslySetInnerHTML={{ __html: bodyHtml }}
            />

            {/* Table Grouped by Employee */}
            {dutiesList.length > 0 && (
              <table
                className="w-full border-collapse border border-black text-center mt-2.5 text-[9pt]"
                style={{
                  fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif',
                  fontSize: '9pt',
                  lineHeight: '1.0',
                  borderCollapse: 'collapse',
                  border: '1px solid #000',
                  width: '100%',
                  marginTop: '10px',
                }}
              >
                <thead>
                  <tr
                    className="bg-slate-50 font-bold border-b border-black text-[9.5pt]"
                    style={{
                      fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif',
                      fontSize: '9.5pt',
                      lineHeight: '1.0',
                      backgroundColor: '#f8fafc',
                      fontWeight: 'bold',
                    }}
                  >
                    <th className="border border-black p-1 w-[8%] text-center" style={{ border: '1px solid #000', padding: '3px', verticalAlign: 'middle', width: '8%', textAlign: 'center' }}>ক্রমিক নং</th>
                    <th className="border border-black p-1 text-left pl-2 w-[25%]" style={{ border: '1px solid #000', padding: '3px', textAlign: 'left', paddingLeft: '6px', verticalAlign: 'middle', width: '25%' }}>নির্বাহী/ কর্মকর্তার নাম</th>
                    <th className="border border-black p-1 text-center w-[10%]" style={{ border: '1px solid #000', padding: '3px', textAlign: 'center', verticalAlign: 'middle', fontSize: '11px', width: '10%' }}>পদবী</th>
                    <th className="border border-black p-1 text-left pl-2 w-[35%]" style={{ border: '1px solid #000', padding: '3px', textAlign: 'left', paddingLeft: '6px', verticalAlign: 'middle', width: '35%' }}>কাজের বিবরণ</th>
                    <th className="border border-black p-1 text-center w-[22%]" style={{ border: '1px solid #000', padding: '3px', textAlign: 'center', verticalAlign: 'middle', fontSize: '11px', width: '22%' }}>তারিখ</th>
                  </tr>
                </thead>
                <tbody>
                  {dutiesList.map((group: PrintableOrderDuty, index: number) => (
                    <tr key={index} className="text-black text-[9pt]" style={{ fontFamily: '"Kalpurush", "SolaimanLipi", "Nikosh", sans-serif', fontSize: '9pt', lineHeight: '1.0', color: '#000000' }}>
                      <td className="border border-black p-1 text-center font-normal" style={{ border: '1px solid #000', padding: '3px', textAlign: 'center', verticalAlign: 'middle', fontSize: '11px', fontWeight: 400 }}>
                        {toBanglaDigits(index + 1)}
                      </td>
                      <td className="border border-black p-1 text-left pl-2 leading-tight font-normal text-[11px] whitespace-nowrap" style={{ border: '1px solid #000', padding: '3px', textAlign: 'left', paddingLeft: '6px', verticalAlign: 'middle', whiteSpace: 'nowrap', fontSize: '11px', fontWeight: 400 }}>
                        {formatOfficerDisplayName(group)}
                      </td>
                      <td className="border border-black p-1 text-center font-normal" style={{ border: '1px solid #000', padding: '3px', textAlign: 'center', verticalAlign: 'middle', fontSize: '11px', fontWeight: 400 }}>
                        {formatDutyShortDesignation(group.designation)}
                      </td>
                      <td className="border border-black p-1 text-left pl-2 leading-normal font-normal text-black" style={{ border: '1px solid #000', padding: '3px', textAlign: 'left', paddingLeft: '6px', verticalAlign: 'middle', lineHeight: '1.25', fontSize: '11px', fontWeight: 400 }}>
                        {group.description || ''}
                      </td>
                      <td className="border border-black p-1 text-center font-normal font-serif leading-snug tracking-tight" style={{ border: '1px solid #000', padding: '3px', textAlign: 'center', verticalAlign: 'middle', lineHeight: '1.25', fontWeight: 400 }}>
                        {renderDatesInPairs(group.dates ?? group.datesFormatted ?? group.date ?? '').map((pair, pIdx) => (
                          <span key={pIdx} className="block" style={{ display: 'block', whiteSpace: 'nowrap' }}>
                            {pair}
                          </span>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Sign-off Officer block */}
            <div
              className="flex justify-between items-start text-[12px]"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif',
                fontSize: '12px',
                lineHeight: '1.0',
                marginTop: '1.0in',
              }}
            >
              <div className="w-[50%] text-left space-y-0.5 pl-2 leading-none" style={{ width: '50%', textAlign: 'left', paddingLeft: '8px', lineHeight: '1.2' }}>
                <p className="font-extrabold text-[12px] text-black" style={{ fontWeight: 800, fontSize: '12px', color: '#000000', margin: 0 }}>
                  ({cleanBracketName(order.content?.signingOfficer || 'স্বাক্ষরিত')})
                </p>
                <p className="font-semibold text-slate-800 text-[12px]" style={{ fontWeight: 600, fontSize: '12px', color: '#1e293b', marginTop: '2px', marginBottom: 0 }}>
                  {order.content?.signingDesignation || 'উপ-মহাব্যবস্থাপক'}
                </p>
              </div>
              <div className="w-[50%]" style={{ width: '50%' }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
