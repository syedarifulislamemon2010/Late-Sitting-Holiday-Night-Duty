import logger from '@/lib/logger';
import React from 'react';
import { FileText, Printer, X } from 'lucide-react';
import { toBanglaDigits, getBanglaNumberWords } from '@/lib/bengali-converter';
import { getShortDesignation, renderDatesInPairs, cleanBracketName } from '@/lib/print-helpers';
import { sanitizeOrderHtml } from '@/lib/sanitize';
import OfficeOrderSheet, {
  JANATA_BANK_LOGO_SVG_INNER,
  formatOfficeOrderDateBn,
  formatOfficerDisplayName,
  formatDutyShortDesignation,
} from '@/components/print/OfficeOrderSheet';
import { compareBillingEntriesBySeniority } from '../types';
import type { Employee, OfficeOrder, OrderDuty } from '../types';

interface BulkBillPrintLayoutProps {
  viewingOrders: OfficeOrder[];
  onClose: () => void;
  fetchDutiesForBilling: () => void;
  employees?: Employee[];
}

export default function BulkBillPrintLayout({
  viewingOrders,
  onClose,
  fetchDutiesForBilling,
  employees = []
}: BulkBillPrintLayoutProps) {
  
  const handlePrintAll = async () => {
    // Attempt to update all generated bills to Printed status
    for (const order of viewingOrders) {
      const isBill = order.category?.startsWith('BILL_');
      if (isBill && order.status === 'Generated') {
        try {
          await fetch(`/api/office-orders/${order.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderRef: order.orderRef,
              orderDate: order.orderDate,
              employeeName: order.employeeName,
              cellName: order.cellName,
              status: 'Printed'
            })
          });
        } catch (e) {
          logger.error(`Failed to update status for order: ${order.orderRef}`, e);
        }
      }
    }
    fetchDutiesForBilling();

    const isBill = viewingOrders[0]?.category?.startsWith('BILL_') || false;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    let htmlContent = `
      <html>
        <head>
          <title>অনলাইন ব্যাংকিং ডিপার্টমেন্ট বিল প্রিন্ট</title>
          <link rel="stylesheet" href="https://fonts.maateen.me/solaiman-lipi/font.css" />
          <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@300;400;500;600;700;800&family=Hind+Siliguri:wght@400;500;600;700&display=swap" />
          <style>
            @page {
              size: ${isBill ? 'legal portrait' : 'A4'};
              margin: 0;
            }
            body {
              margin: 0;
              padding: 0;
              font-family: 'SolaimanLipi', 'Noto Sans Bengali', sans-serif !important;
              font-size: 11px;
              color: #000;
              background-color: #fff;
              line-height: 1.05;
              -webkit-font-smoothing: antialiased;
            }
            .whitespace-nowrap {
              white-space: nowrap !important;
            }
            .page-container {
              box-sizing: border-box !important;
              display: block !important;
              background-color: #fff !important;
              page-break-after: always;
              break-after: page;
            }
            .bill-page {
              width: 8.5in !important;
              height: auto !important;
              min-height: 14.0in !important;
              padding-top: 0.5in !important;
              padding-bottom: 0.5in !important;
              padding-left: 1.4in !important;
              padding-right: 0.5in !important;
            }
            .order-page {
              width: 210mm !important;
              height: auto !important;
              min-height: 297mm !important;
              padding: 1.0in !important;
            }
            @media print {
              body {
                margin: 0 !important;
                padding: 0 !important;
              }
              .page-container {
                width: 100% !important;
                max-width: 100% !important;
                min-width: 100% !important;
                height: auto !important;
                min-height: auto !important;
                margin: 0 !important;
                box-sizing: border-box !important;
              }
              .bill-page {
                width: 100% !important;
                max-width: 100% !important;
                min-width: 100% !important;
                height: auto !important;
                min-height: auto !important;
                margin: 0 !important;
                padding-top: 0.5in !important;
                padding-bottom: 0.5in !important;
                padding-left: 1.4in !important;
                padding-right: 0.5in !important;
                box-sizing: border-box !important;
              }
              .order-page {
                width: 100% !important;
                max-width: 100% !important;
                min-width: 100% !important;
                height: auto !important;
                min-height: auto !important;
                margin: 0 !important;
                padding: 1.0in !important;
                box-sizing: border-box !important;
              }
            }
            .print-block {
              display: block !important;
              height: auto !important;
            }
            .w-full { width: 100%; }
            .flex { display: flex; }
            .justify-between { justify-content: space-between; }
            .justify-end { justify-content: flex-end; }
            .items-start { align-items: flex-start; }
            .border-b-2 { border-bottom: 2px solid #0b5e9e; }
            .border-b { border-bottom: 1px solid #e2e8f0; }
            .pb-2 { padding-bottom: 8px; }
            .pt-1 { padding-top: 4px; }
            .pb-1 { padding-bottom: 4px; }
            .pt-2 { padding-top: 8px; }
            .pt-4 { padding-top: 16px; }
            .text-left { text-align: left; }
            .text-right { text-align: right; }
            .font-bold { font-weight: bold; }
            .font-extrabold { font-weight: 800; }
            .text-center { text-align: center; }
            .leading-tight { line-height: 1.05; }
            .leading-relaxed { line-height: 1.1; }
            .leading-normal { line-height: 1.15; }
            .mt-0.5 { margin-top: 2px; }
            .mt-1 { margin-top: 4px; }
            .mt-2 { margin-top: 8px; }
            .mt-2.5 { margin-top: 10px; }
            .mt-3 { margin-top: 12px; }
            .mt-4 { margin-top: 16px; }
            .mt-6 { margin-top: 24px; }
            .mt-8 { margin-top: 32px; }
            .mb-1.5 { margin-bottom: 6px; }
            .pl-5 { padding-left: 20px; }
            .block { display: block; }
          </style>
        </head>
        <body>
    `;

    viewingOrders.forEach((order) => {
      const isBill = order.category?.startsWith('BILL_');
      let dutiesList: OrderDuty[] = [];
      try {
        dutiesList = order.duties || JSON.parse(order.dutiesJson || '[]');
      } catch (e) {
        logger.error(e);
      }

      if (isBill) {
        const cat = order.category || '';
        const isHoliday = cat.includes('HOLIDAY');
        const isNight = cat.includes('NIGHT_SHIFT');
        const isLate = cat.includes('LATE_SITTING');
        const apyaonRate = isHoliday ? 250 : isNight ? 600 : 100;
        const transportRate = isHoliday ? 250 : isNight ? 400 : isLate ? 200 : 0;

        const cleanNm = (s: string) => s.normalize('NFC').replace(/\u09DF/g, '\u09AF\u09BC').replace(/^(জনাব|জনাবা|ডাঃ|ড\.)\s*/, '').replace(/\s+/g, ' ').trim().toLowerCase();
        const enriched = dutiesList.map(d => {
          const rawId = d.employeeId != null ? String(d.employeeId).trim() : '';
          const matched = employees.find(e =>
            (rawId && ((e.bankId && e.bankId.trim().toLowerCase() === rawId.toLowerCase()) || String(e.id) === rawId)) ||
            (d.employeeName && cleanNm(e.name) === cleanNm(d.employeeName))
          );
          return matched ? { ...d, bankId: matched.bankId || d.bankId, fileNo: matched.fileNo || d.fileNo } : d;
        });
        const sortedDuties = [...enriched].sort(compareBillingEntriesBySeniority);

        htmlContent += `
          <div class="page-container bill-page">
            <div class="print-block w-full">
              <!-- Official Header -->
              <div class="w-full flex justify-end text-right mb-4">
                <div class="text-right leading-none" style="line-height: 0.85;">
                  <h2 style="font-size: 20px; font-weight: bold; color: #000; text-transform: uppercase; margin: 0; padding: 0;">অনলাইন ব্যাংকিং ডিপার্টমেন্ট</h2>
                  <p style="font-size: 11px; font-weight: bold; color: #000; margin: 0; padding: 0; margin-top: 4px;">তারিখঃ ${toBanglaDigits(new Date(order.orderDate).toLocaleDateString('bn-BD', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-'))} ইং</p>
                </div>
              </div>

              <!-- Content Subject and Opening -->
              <div class="mt-2" style="display: flex; flex-direction: column;">
                <h2 style="font-size: 11px; font-weight: bold; text-decoration: underline; text-underline-offset: 2px; margin: 8px 0 0 0; text-align: left;">
                  বিষয়: ${order.content?.subjectText || 'যাতায়াত ও আপ্যায়ন ভাতা প্রদান প্রসঙ্গে।'}
                </h2>
                <div class="mt-2.5">
                  <p style="font-size: 11px; line-height: 1.15; text-align: justify; margin: 0;">
                    ${order.content?.openingParagraph || ''}
                  </p>
                </div>

                <!-- Table -->
                <table class="w-full text-center mt-3" style="font-size: 14px; border-collapse: collapse; border: 1px solid #000; width: 100%;">
                  <thead>
                    <tr style="background-color: #f8fafc; font-weight: bold; border-bottom: 1px solid #000;">
                      <th style="border: 1px solid #000; padding: 4px; width: 6%;">ক্রমিক</th>
                      <th style="border: 1px solid #000; padding: 4px; text-align: left; padding-left: 12px; width: 32%;">নাম ও পদবী</th>
                      <th style="border: 1px solid #000; padding: 4px; width: 26%;">তারিখ</th>
                      <th style="border: 1px solid #000; padding: 4px; width: 13%;">যাতায়াত</th>
                      <th style="border: 1px solid #000; padding: 4px; width: 13%;">আপ্যায়ন</th>
                      <th style="border: 1px solid #000; padding: 4px; width: 10%;">মোট</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${sortedDuties.map((s: OrderDuty, idx: number) => {
                      const displayName = (s.employeeName || s.name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
                      const nameStr = displayName.startsWith('জনাব') ? displayName : `জনাব ${displayName}`;
                      const datesArr = renderDatesInPairs(s.datesFormatted || s.dates || '');
                      return `
                        <tr style="border-bottom: 1px solid #000;">
                          <td style="border: 1px solid #000; padding: 4px;">${toBanglaDigits(idx + 1)}</td>
                          <td style="border: 1px solid #000; padding: 4px; text-align: left; padding-left: 12px; line-height: 1.1; white-space: nowrap;">
                            <span style="display: block; white-space: nowrap;">${nameStr}</span>
                            <span style="display: block; font-size: 11px; color: #374151; margin-top: 2px;">(${getShortDesignation(s.designation)})</span>
                          </td>
                          <td style="border: 1px solid #000; padding: 4px; font-size: 11px;">
                            ${datesArr.map(pair => `<span style="display: block; white-space: nowrap;">${pair}</span>`).join('')}
                            <p style="font-size: 11px; color: #374151; margin: 2px 0 0 0; font-weight: 600;">মোট: ${toBanglaDigits(s.days)} দিন</p>
                          </td>
                          <td style="border: 1px solid #000; padding: 4px; vertical-align: middle; text-align: center;">
                            <span style="display: block; white-space: nowrap;">(${toBanglaDigits(transportRate)}x${toBanglaDigits(s.days)}) =</span>
                            <span style="display: block; white-space: nowrap; margin-top: 2px;">${toBanglaDigits(s.totalTransport)}/-</span>
                          </td>
                          <td style="border: 1px solid #000; padding: 4px; vertical-align: middle; text-align: center;">
                            <span style="display: block; white-space: nowrap;">(${toBanglaDigits(apyaonRate)}x${toBanglaDigits(s.days)}) =</span>
                            <span style="display: block; white-space: nowrap; margin-top: 2px;">${toBanglaDigits(s.totalApyaon)}/-</span>
                          </td>
                          <td style="border: 1px solid #000; padding: 4px; font-weight: bold;">
                            ${toBanglaDigits(s.grandTotal)}/-
                          </td>
                        </tr>
                      `;
                    }).join('')}
                    <tr style="font-weight: bold; background-color: #f8fafc;">
                      <td colSpan="2" style="border: 1px solid #000; padding: 4px; text-align: right; padding-right: 12px;">সর্বমোট:</td>
                      <td style="border: 1px solid #000; padding: 4px;">${toBanglaDigits(order.content?.totalDays || 0)} দিন</td>
                      <td style="border: 1px solid #000; padding: 4px;">
                        <div>${toBanglaDigits(order.content?.totalTransport || 0)}/-</div>
                        <div style="font-size: 9.5px; font-weight: normal; color: #374151; line-height: 1.2; margin-top: 2px;">(${getBanglaNumberWords(order.content?.totalTransport || 0).replace(' টাকা মাত্র', ' টাকা')})</div>
                      </td>
                      <td style="border: 1px solid #000; padding: 4px;">
                        <div>${toBanglaDigits(order.content?.totalApyaon || 0)}/-</div>
                        <div style="font-size: 9.5px; font-weight: normal; color: #374151; line-height: 1.2; margin-top: 2px;">(${getBanglaNumberWords(order.content?.totalApyaon || 0).replace(' টাকা মাত্র', ' টাকা')})</div>
                      </td>
                      <td style="border: 1px solid #000; padding: 4px;">
                        <div>${toBanglaDigits(order.content?.grandTotal || 0)}/-</div>
                        <div style="font-size: 9.5px; font-weight: bold; color: #000000; line-height: 1.2; margin-top: 2px;">(${getBanglaNumberWords(order.content?.grandTotal || 0).replace(' টাকা মাত্র', ' টাকা')})</div>
                      </td>
                    </tr>
                  </tbody>
                </table>

                <!-- Bottom Text Details -->
                <div class="mt-2 leading-normal" style="font-size: 14px; text-align: justify; line-height: 0.95;">
                  <p style="margin: 2px 0;">০১। যাতায়াত বিলটি সঠিক এবং পূর্বে পরিশোধ করা হয়নি।</p>
                  <p style="margin: 2px 0;">
                    ০২। ২০১৭ সালের আর্থিক ক্ষমতা অর্পণ এর পৃষ্ঠা ১৫ এর অনুচ্ছেদ-২৬.০২ মোতাবেক যাতায়াত খাত (কোড-১৩৫২১২০২০০০-০০৫) অনুযায়ী প্রকৃত খরচ = <strong>${toBanglaDigits(order.content?.totalTransport || 0)}/- (${getBanglaNumberWords(order.content?.totalTransport || 0).replace(' টাকা মাত্র', ' টাকা')})</strong> এবং পৃষ্ঠা ১৪ এর অনুচ্ছেদ-২২.০২ মোতাবেক আপ্যায়ন খাত (কোড-১৩৫২১২০১০০০০০০২) অনুযায়ী প্রকৃত খরচ = <strong>${toBanglaDigits(order.content?.totalApyaon || 0)}/- (${getBanglaNumberWords(order.content?.totalApyaon || 0).replace(' টাকা মাত্র', ' টাকা')})</strong> অনুমোদন ক্ষমতা উপ-মহাব্যবস্থাপক মহোদয়ের এখতিয়ারাধীন।
                  </p>
                  <p style="margin: 2px 0;">
                    ০৩। এমতাবস্থায়, বর্ণিত খরচ অনুমোদনপূর্বক যাতায়াত ও আপ্যায়ন খাত (প্রযোজ্য ক্ষেত্রে) বিকলন করতঃ মোট = <strong>${toBanglaDigits(order.content?.grandTotal || 0)}/- (${getBanglaNumberWords(order.content?.grandTotal || 0).replace(' টাকা মাত্র', ' টাকা')})</strong> <strong>${order.employeeName.replace(/\s*\([^)]*\)\s*$/, '')}, ${getShortDesignation(order.content?.representativeDesignation || '') || 'ও-আইটি'}</strong> এর নামে প্রদানের নিমিত্ত নিরীক্ষার অনুরোধ জানিয়ে বাজেট এন্ড এক্সপেন্ডিচার কন্ট্রোল ডিপার্টমেন্ট বরাবর এবং নিরীক্ষান্তে নথি একাউন্টস ডিপার্টমেন্ট বরাবর প্রেরণ করা যেতে পারে।
                  </p>
                </div>
              </div>
            </div>

            <!-- Signatures -->
            <div class="w-full flex justify-end" style="margin-top: 0.25in; margin-bottom: 0.1in;">
              <div style="font-size: 14px; text-align: right; padding-right: 0.1in; line-height: 1.15;">
                <p class="font-extrabold" style="margin: 0; text-align: right !important; line-height: 1.15 !important;">(${cleanBracketName(order.employeeName.replace(/\s*\([^)]*\)\s*$/, '')).trim()})</p>
                <p style="color: #334155; margin: 0; margin-top: 3px; text-align: right !important; line-height: 1.15 !important;">${(getShortDesignation(order.content?.representativeDesignation || '') || 'ও-আইটি').trim()}</p>
              </div>
            </div>

            <!-- Routing List -->
            <div class="w-full text-left mt-4" style="font-size: 10.5px; line-height: 1.4;">
              <div style="margin-bottom: 0.7in;"><p style="display: inline-block !important; border-bottom: 1px solid #000 !important; padding-bottom: 5px !important; margin: 0 !important; line-height: 1.4 !important;">এসপিও, (অনলাইন ব্যাংকিং ডিপার্টমেন্ট) সমীপেঃ</p></div>
              <div style="margin-bottom: 0.7in;"><p style="display: inline-block !important; border-bottom: 1px solid #000 !important; padding-bottom: 5px !important; margin: 0 !important; line-height: 1.4 !important;">এজিএম, (অনলাইন ব্যাংকিং ডিপার্টমেন্ট) সমীপেঃ</p></div>
              <div style="margin-bottom: 0.7in;"><p style="display: inline-block !important; border-bottom: 1px solid #000 !important; padding-bottom: 5px !important; margin: 0 !important; line-height: 1.4 !important;">ডিজিএম, (অনলাইন ব্যাংকিং ডিপার্টমেন্ট) সমীপেঃ</p></div>
              <div style="margin-bottom: 0.7in;"><p style="display: inline-block !important; border-bottom: 1px solid #000 !important; padding-bottom: 5px !important; margin: 0 !important; line-height: 1.4 !important;">ডিজিএম, (বাজেট অ্যান্ড এক্সপেন্ডিচার কন্ট্রোল ডিপার্টমেন্ট) সমীপেঃ</p></div>
            </div>
          </div>
        `;
      } else {
        const sortedDuties = [...dutiesList];
        const headerMode = order.content?.headerMode || 'with_header';
        const bodyHtml = sanitizeOrderHtml(order.content?.orderText || order.content?.openingParagraph || '');
        htmlContent += `
          <div class="page-container order-page">
            <div style="color: #000000; background-color: #ffffff; font-family: 'SolaimanLipi', 'Nikosh', 'Noto Sans Bengali', sans-serif; font-size: 12px; line-height: 1.6;">
              <!-- Janata Bank PLC Header -->
              <div style="width: 100%; display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 6px; border-bottom: ${headerMode === 'with_header' ? '2px solid #0b5e9e' : '2px solid transparent'};">
                ${headerMode === 'with_header' ? `
                  <div style="display: flex; align-items: flex-start; gap: 8px; text-align: left;">
                    <svg viewBox="0 0 512 512" style="width: 44px; height: 44px; color: #0b5e9e; flex-shrink: 0;" fill="none">${JANATA_BANK_LOGO_SVG_INNER}</svg>
                    <div style="line-height: 1; margin-top: 2px;">
                      <h2 style="font-size: 20px; font-weight: bold; color: #0b5e9e; line-height: 1.15; margin: 0;">জনতা ব্যাংক পিএলসি.</h2>
                      <p style="font-size: 11px; font-weight: bold; color: #555555; margin: 2px 0 0 0; line-height: 1.0;">উন্নয়নে আপনার বিশ্বস্ত অংশীদার</p>
                    </div>
                  </div>
                ` : `<div style="width: 44px; height: 44px; visibility: hidden;"></div>`}
                <div style="text-align: right; margin-top: 4px;">
                  <h3 style="font-size: 20px; font-weight: bold; color: #000000; line-height: 1.0; margin: 5px 0 0 0;">অনলাইন ব্যাংকিং ডিপার্টমেন্ট</h3>
                </div>
              </div>

              <!-- Reference and Date -->
              <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; font-size: 11px; padding: 4px 0; border-bottom: 1px solid rgba(0,0,0,0.1); margin-top: 4px; margin-bottom: 0.25in;">
                <span style="font-weight: bold;">সূত্রঃ ${order.orderRef}</span>
                <span style="font-weight: bold;">তারিখঃ ${formatOfficeOrderDateBn(order.orderDate)} ইং</span>
              </div>

              <h2 style="text-align: center; font-size: 14px; font-weight: 800; text-decoration: underline; text-underline-offset: 4px; margin-top: 16px; line-height: 1.0;">
                অফিস নির্দেশ
              </h2>

              <p style="font-size: 11px; line-height: 1.5; text-indent: 0.5in; text-align: justify; margin: 8px 0 0 0; color: #020617;">
                ${bodyHtml}
              </p>

              <!-- Table -->
              ${sortedDuties.length > 0 ? `
                <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 9pt; line-height: 1.0; margin-top: 10px;">
                  <thead>
                    <tr style="background-color: #f8fafc; font-weight: bold; font-size: 9.5pt;">
                      <th style="border: 1px solid #000; padding: 3px; width: 8%; text-align: center;">ক্রমিক নং</th>
                      <th style="border: 1px solid #000; padding: 3px; width: 25%; text-align: left; padding-left: 6px;">নির্বাহী/ কর্মকর্তার নাম</th>
                      <th style="border: 1px solid #000; padding: 3px; width: 10%; text-align: center; font-size: 11px;">পদবী</th>
                      <th style="border: 1px solid #000; padding: 3px; width: 35%; text-align: left; padding-left: 6px;">কাজের বিবরণ</th>
                      <th style="border: 1px solid #000; padding: 3px; width: 22%; text-align: center; font-size: 11px;">তারিখ</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${sortedDuties.map((d: OrderDuty, idx: number) => {
                      const datesArr = renderDatesInPairs(d.dates ?? d.datesFormatted ?? d.date ?? '');
                      return `
                        <tr style="color: #000000; font-size: 9pt;">
                          <td style="border: 1px solid #000; padding: 3px; text-align: center; font-size: 11px;">${toBanglaDigits(idx + 1)}</td>
                          <td style="border: 1px solid #000; padding: 3px; text-align: left; padding-left: 6px; white-space: nowrap; font-size: 11px;">${formatOfficerDisplayName(d)}</td>
                          <td style="border: 1px solid #000; padding: 3px; text-align: center; font-size: 11px;">${formatDutyShortDesignation(d.designation)}</td>
                          <td style="border: 1px solid #000; padding: 3px; text-align: left; padding-left: 6px; line-height: 1.25; font-size: 11px;">${d.description || ''}</td>
                          <td style="border: 1px solid #000; padding: 3px; text-align: center; line-height: 1.25;">
                            ${datesArr.map(pair => `<span style="display: block; white-space: nowrap;">${pair}</span>`).join('')}
                          </td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              ` : ''}

              <!-- Left-aligned signature block -->
              <div style="display: flex; justify-content: space-between; align-items: flex-start; font-size: 12px; line-height: 1.0; margin-top: 1.0in;">
                <div style="width: 50%; text-align: left; padding-left: 8px; line-height: 1.2;">
                  <p style="font-weight: 800; font-size: 12px; color: #000000; margin: 0;">(${cleanBracketName(order.content?.signingOfficer || 'স্বাক্ষরিত')})</p>
                  <p style="font-weight: 600; font-size: 12px; color: #1e293b; margin: 2px 0 0 0;">${order.content?.signingDesignation || 'উপ-মহাব্যবস্থাপক'}</p>
                </div>
                <div style="width: 50%;"></div>
              </div>
            </div>
          </div>
        `;
      }
    });

    htmlContent += `
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header Panel */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 text-primary rounded-lg">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-lg">বাল্ক প্রিন্ট প্রিভিউ ({toBanglaDigits(viewingOrders.length)} টি)</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">একত্রে সকল বিল/অফিস আদেশ প্রিন্ট করার লেআউট</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrintAll}
              className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl font-medium text-sm transition-all duration-200 shadow-md shadow-primary/20 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              একত্রে প্রিন্ট করুন
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Preview Area */}
        <div className="flex-1 overflow-y-auto bg-slate-100 dark:bg-slate-950 p-8 flex flex-col items-center gap-8">
          {viewingOrders.map((order, idx) => {
            const isBill = order.category?.startsWith('BILL_');
            let dutiesList: OrderDuty[] = [];
            try {
              dutiesList = order.duties || JSON.parse(order.dutiesJson || '[]');
            } catch (e) {
              logger.error(e);
            }

            return (
              <div key={order.id} className="relative shadow-xl hover:shadow-2xl transition-shadow duration-300">
                <div className="absolute -left-12 top-4 bg-slate-800 text-white rounded-lg px-2.5 py-1 text-xs font-bold font-mono">
                  #{idx + 1}
                </div>
                {isBill ? (
                  /* simulated Legal bill sheet */
                  <div 
                    className="w-[8.5in] h-[14.0in] bg-white text-black flex flex-col justify-between relative text-left font-sans leading-tight text-[11px] shrink-0"
                    style={{ color: '#000000', backgroundColor: '#ffffff', fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '11px', boxSizing: 'border-box', paddingTop: '0.35in', paddingBottom: '0.35in', paddingLeft: '1.4in', paddingRight: '0.5in' }}
                  >
                    <div className="flex flex-col h-full justify-between">
                      <div>
                        {/* Official Header */}
                        <div className="w-full flex justify-end text-right mb-4">
                          <div className="text-right leading-none" style={{ lineHeight: '0.85' }}>
                            <h2 className="text-[20px] font-bold text-black uppercase" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '20px', lineHeight: '1.0', letterSpacing: 'normal', margin: 0, padding: 0 }}>অনলাইন ব্যাংকিং ডিপার্টমেন্ট</h2>
                            <p className="text-[11px] font-bold text-black" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '11px', lineHeight: '1.0', letterSpacing: 'normal', margin: 0, padding: 0, marginTop: '4px' }}>তারিখঃ {toBanglaDigits(new Date(order.orderDate).toLocaleDateString('bn-BD', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-'))} ইং</p>
                          </div>
                        </div>

                        <div className="flex-1 flex flex-col justify-between mt-2">
                          <div>
                            <h2 className="text-left text-[11px] font-bold underline decoration-black underline-offset-2 leading-none" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '11px', lineHeight: '1.0' }}>
                              বিষয়: {order.content?.subjectText || 'যাতায়াত ও আপ্যায়ন ভাতা প্রদান প্রসঙ্গে।'}
                            </h2>
                            <div className="mt-2.5">
                              <p className="text-justify leading-normal text-black text-[11px]" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '11px', lineHeight: '1.15', textAlign: 'justify' }}>
                                {order.content?.openingParagraph}
                              </p>
                            </div>

                            {/* Table */}
                            {(() => {
                              if (!dutiesList || dutiesList.length === 0) return null;
                              const cat = order.category || '';
                              const isHoliday = cat.includes('HOLIDAY');
                              const isNight = cat.includes('NIGHT_SHIFT');
                              const isLate = cat.includes('LATE_SITTING');
                              const apyaonRate = isHoliday ? 250 : isNight ? 600 : 100;
                              const transportRate = isHoliday ? 250 : isNight ? 400 : isLate ? 200 : 0;
                              
                              const cleanNm = (s: string) => s.normalize('NFC').replace(/\u09DF/g, '\u09AF\u09BC').replace(/^(জনাব|জনাবা|ডাঃ|ড\.)\s*/, '').replace(/\s+/g, ' ').trim().toLowerCase();
                              const enriched = dutiesList.map(d => {
                                const rawId = d.employeeId != null ? String(d.employeeId).trim() : '';
                                const matched = employees.find(e =>
                                  (rawId && ((e.bankId && e.bankId.trim().toLowerCase() === rawId.toLowerCase()) || String(e.id) === rawId)) ||
                                  (d.employeeName && cleanNm(e.name) === cleanNm(d.employeeName))
                                );
                                return matched ? { ...d, bankId: matched.bankId || d.bankId, fileNo: matched.fileNo || d.fileNo } : d;
                              });
                              const sorted = [...enriched].sort(compareBillingEntriesBySeniority);

                              return (
                                <table className="w-full border-collapse border border-black text-center mt-3 text-[12px]" style={{ fontFamily: 'SolaimanLipi', fontSize: '11px', lineHeight: '1.15', borderCollapse: 'collapse', border: '1px solid #000', width: '100%' }}>
                                  <thead>
                                    <tr className="bg-slate-50 font-bold border-b border-black text-[11px]" style={{ fontFamily: 'SolaimanLipi', fontSize: '11px', lineHeight: '1.15' }}>
                                      <th className="border border-black p-1.5 w-[6%] text-center" style={{ border: '1px solid #000', padding: '3px', width: '6%' }}>ক্রমিক</th>
                                      <th className="border border-black p-1.5 text-left pl-3 w-[32%]" style={{ border: '1px solid #000', padding: '3px', textAlign: 'left', paddingLeft: '12px', width: '32%' }}>নাম ও পদবী</th>
                                      <th className="border border-black p-1.5 text-center w-[26%]" style={{ border: '1px solid #000', padding: '3px', width: '26%' }}>তারিখ</th>
                                      <th className="border border-black p-1.5 text-center w-[13%]" style={{ border: '1px solid #000', padding: '3px', width: '13%' }}>যাতায়াত</th>
                                      <th className="border border-black p-1.5 text-center w-[13%]" style={{ border: '1px solid #000', padding: '3px', width: '13%' }}>আপ্যায়ন</th>
                                      <th className="border border-black p-1.5 text-center w-[10%]" style={{ border: '1px solid #000', padding: '3px', width: '10%' }}>মোট</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {sorted.map((s: OrderDuty, sIdx: number) => (
                                      <tr key={sIdx} className="text-black text-[11px]" style={{ fontFamily: 'SolaimanLipi', fontSize: '11px', lineHeight: '1.15' }}>
                                        <td className="border border-black p-1.5 text-center" style={{ border: '1px solid #000', padding: '3px' }}>{toBanglaDigits(sIdx + 1)}</td>
                                        <td className="border border-black p-1.5 text-left pl-3 font-normal whitespace-nowrap" style={{ border: '1px solid #000', padding: '3px', textAlign: 'left', paddingLeft: '12px', lineHeight: '1.1', whiteSpace: 'nowrap' }}>
                                          {(() => {
                                            const displayName = (s.employeeName || s.name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
                                            const nameWithPrefix = displayName.startsWith('জনাব') ? displayName : `জনাব ${displayName}`;
                                            return (
                                              <>
                                                <span className="font-normal block whitespace-nowrap" style={{ display: 'block', whiteSpace: 'nowrap' }}>
                                                  {nameWithPrefix}
                                                </span>
                                                <span className="font-normal block text-slate-800 text-[11px] mt-0.5" style={{ display: 'block', fontSize: '11px', marginTop: '2px' }}>
                                                  ({getShortDesignation(s.designation)})
                                                </span>
                                              </>
                                            );
                                          })()}
                                        </td>
                                        <td className="border border-black p-1.5 text-center font-normal" style={{ border: '1px solid #000', padding: '3px', fontSize: '11px', lineHeight: '1.15' }}>
                                          {renderDatesInPairs(s.datesFormatted || s.dates || '').map((pair, pIdx) => (
                                            <span key={pIdx} className="block" style={{ display: 'block', whiteSpace: 'nowrap' }}>
                                              {pair}
                                            </span>
                                          ))}
                                          <p className="text-[10px] text-slate-700 mt-0.5 font-semibold">মোট: {toBanglaDigits(s.days)} দিন</p>
                                        </td>
                                        <td className="border border-black p-1.5 text-center font-normal" style={{ border: '1px solid #000', padding: '3px', verticalAlign: 'middle' }}>
                                          <span style={{ display: 'block', whiteSpace: 'nowrap' }}>({toBanglaDigits(transportRate)}x{toBanglaDigits(s.days)}) =</span>
                                          <span style={{ display: 'block', whiteSpace: 'nowrap', marginTop: '2px' }}>{toBanglaDigits(s.totalTransport)}/-</span>
                                        </td>
                                        <td className="border border-black p-1.5 text-center font-normal" style={{ border: '1px solid #000', padding: '3px', verticalAlign: 'middle' }}>
                                          <span style={{ display: 'block', whiteSpace: 'nowrap' }}>({toBanglaDigits(apyaonRate)}x{toBanglaDigits(s.days)}) =</span>
                                          <span style={{ display: 'block', whiteSpace: 'nowrap', marginTop: '2px' }}>{toBanglaDigits(s.totalApyaon)}/-</span>
                                        </td>
                                        <td className="border border-black p-1.5 font-extrabold text-center" style={{ border: '1px solid #000', padding: '3px', fontWeight: 'bold' }}>
                                          {toBanglaDigits(s.grandTotal)}/-
                                        </td>
                                      </tr>
                                    ))}
                                    <tr className="font-bold bg-slate-50/50 text-[12px]" style={{ border: '1px solid #000', fontWeight: 'bold' }}>
                                      <td colSpan={2} className="border border-black p-1.5 text-right pr-3" style={{ border: '1px solid #000', padding: '3px', textAlign: 'right', paddingRight: '12px' }}>সর্বমোট:</td>
                                      <td className="border border-black p-1.5 text-center" style={{ border: '1px solid #000', padding: '3px' }}>{toBanglaDigits(order.content?.totalDays)} দিন</td>
                                      <td className="border border-black p-1.5 text-center" style={{ border: '1px solid #000', padding: '3px' }}>
                                        <div>{toBanglaDigits(order.content?.totalTransport)}/-</div>
                                        <div style={{ fontSize: '9.5px', fontWeight: 'normal', color: '#374151', lineHeight: '1.2', marginTop: '2px' }}>({getBanglaNumberWords(order.content?.totalTransport || 0).replace(' টাকা মাত্র', ' টাকা')})</div>
                                      </td>
                                      <td className="border border-black p-1.5 text-center" style={{ border: '1px solid #000', padding: '3px' }}>
                                        <div>{toBanglaDigits(order.content?.totalApyaon)}/-</div>
                                        <div style={{ fontSize: '9.5px', fontWeight: 'normal', color: '#374151', lineHeight: '1.2', marginTop: '2px' }}>({getBanglaNumberWords(order.content?.totalApyaon || 0).replace(' টাকা মাত্র', ' টাকা')})</div>
                                      </td>
                                      <td className="border border-black p-1.5 text-center font-extrabold" style={{ border: '1px solid #000', padding: '3px', fontWeight: 'bold' }}>
                                        <div>{toBanglaDigits(order.content?.grandTotal)}/-</div>
                                        <div style={{ fontSize: '9.5px', fontWeight: 'bold', color: '#000000', lineHeight: '1.2', marginTop: '2px' }}>({getBanglaNumberWords(order.content?.grandTotal || 0).replace(' টাকা মাত্র', ' টাকা')})</div>
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              );
                            })()}

                            <div className="text-left pt-3 mt-3 space-y-1.5" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '11px', lineHeight: '1.25' }}>
                              <p className="text-justify leading-normal text-black text-[11px]" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '11px', lineHeight: '1.25', textAlign: 'justify' }}>
                                ০১। যাতায়াত বিলটি সঠিক এবং পূর্বে পরিশোধ করা হয়নি।
                              </p>
                              <p className="text-justify leading-normal text-black text-[11px]" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '11px', lineHeight: '1.25', textAlign: 'justify' }}>
                                ০২। ২০১৭ সালের আর্থিক ক্ষমতা অর্পণ এর পৃষ্ঠা ১৫ এর অনুচ্ছেদ-২৬.০২ মোতাবেক যাতায়াত খাত (কোড-১৩৫২১২০২০০০-০০৫) অনুযায়ী প্রকৃত খরচ = <strong>{toBanglaDigits(order.content?.totalTransport)}/- ({getBanglaNumberWords(order.content?.totalTransport || 0).replace(' টাকা মাত্র', ' টাকা')})</strong> এবং পৃষ্ঠা ১৪ এর অনুচ্ছেদ-২২.০২ মোতাবেক আপ্যায়ন খাত (কোড-১৩৫২১২০১০০০০০০২) অনুযায়ী প্রকৃত খরচ = <strong>{toBanglaDigits(order.content?.totalApyaon)}/- ({getBanglaNumberWords(order.content?.totalApyaon || 0).replace(' টাকা মাত্র', ' টাকা')})</strong> অনুমোদন ক্ষমতা উপ-মহাব্যবস্থাপক মহোদয়ের এখতিয়ারাধীন।
                              </p>
                              <p className="text-justify leading-normal text-black text-[11px]" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '11px', lineHeight: '1.25', textAlign: 'justify' }}>
                                ০৩। এমতাবস্থায়, বর্ণিত খরচ অনুমোদনপূর্বক যাতায়াত ও আপ্যায়ন খাত (প্রযোজ্য ক্ষেত্রে) বিকলন করতঃ মোট = <strong>{toBanglaDigits(order.content?.grandTotal)}/- ({getBanglaNumberWords(order.content?.grandTotal || 0).replace(' টাকা মাত্র', ' টাকা')})</strong> <strong>{order.employeeName.replace(/\s*\([^)]*\)\s*$/, '')}, {getShortDesignation(order.content?.representativeDesignation || '') || 'ও-আইটি'}</strong> এর নামে প্রদানের নিমিত্ত নিরীক্ষার অনুরোধ জানিয়ে বাজেট এন্ড এক্সপেন্ডিচার কন্ট্রোল ডিপার্টমেন্ট বরাবর এবং নিরীক্ষান্তে নথি একাউন্টস ডিপার্টমেন্ট বরাবর প্রেরণ করা যেতে পারে।
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Signature block */}
                      <div className="w-full flex justify-end text-right" style={{ marginTop: '0.25in', marginBottom: '0.1in' }}>
                        <div className="text-right leading-none" style={{ fontFamily: '"SolaimanLipi", "Nikosh", "Noto Sans Bengali", sans-serif', fontSize: '11px', paddingRight: '0.1in' }}>
                          <p className="font-extrabold text-[11px]" style={{ margin: 0, padding: 0, lineHeight: '1.15', textAlign: 'right', fontSize: '11px' }}>({cleanBracketName(order.employeeName.replace(/\s*\([^)]*\)\s*$/, '')).trim()})</p>
                          <p className="text-[11px] font-bold text-slate-800" style={{ margin: 0, padding: 0, marginTop: '3px', lineHeight: '1.15', textAlign: 'right', fontSize: '11px' }}>{(getShortDesignation(order.content?.representativeDesignation || '') || 'ও-আইটি').trim()}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <OfficeOrderSheet order={order} showShadow={false} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
