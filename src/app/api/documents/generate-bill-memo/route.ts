import { auditRbacRequest } from '@/lib/rbac-audit';
import logger from '@/lib/logger';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { officeOrders } from '@/db/schema';
import { eq } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getCurrentUser } from '@/lib/auth-wrapper';
import { logActivity } from '@/lib/audit';
import { getShortDesignation, renderDatesInPairs, cleanBracketName } from '@/lib/print-helpers';
import { getBanglaNumberWords } from '@/lib/bengali-converter';
import { billMemoGenerateSchema, BillMemoGenerateInput } from '@/validations/documentGeneration.schema';
import { handleApiError } from '@/lib/errors';
import { escapeHtml } from '@/lib/html-escape';
import { sanitizeOrderHtml } from '@/lib/sanitize';

interface BillSummaryItem {
  name?: string;
  designation?: string;
  datesFormatted?: string;
  days?: number;
  totalTransport?: number;
  totalApyaon?: number;
  grandTotal?: number;
}

function toBnDigits(num: number | string | null | undefined): string {
  if (num === null || num === undefined) return '';
  const bnChars = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return num.toString().replace(/\d/g, (d) => bnChars[parseInt(d, 10)]);
}

function getBnDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const bnD = toBnDigits(d.padStart(2, '0'));
  const bnM = toBnDigits(m.padStart(2, '0'));
  const bnY = toBnDigits(y);
  return `${bnD}-${bnM}-${bnY}`;
}

export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (currentUser) auditRbacRequest('POST', '/api/documents/generate-bill-memo', currentUser);
    if (!currentUser) {
      return NextResponse.json({ error: 'unauthorized', message: 'অননুমোদিত প্রবেশ। অনুগ্রহ করে লগইন করুন।' }, { status: 401 });
    }
    if (currentUser.role === 'EMPLOYEE') {
      return NextResponse.json({ error: 'forbidden', message: 'বিল মেমো জেনারেট করার অনুমতি আপনার নেই।' }, { status: 403 });
    }

    const rawPayload = await request.json();
    const parseResult = billMemoGenerateSchema.safeParse(rawPayload);
    if (!parseResult.success) {
      return handleApiError(parseResult.error);
    }
    const payload = parseResult.data as BillMemoGenerateInput & { actionType?: string };
    const {
      openingParagraph,
      summaries = [],
      totalDays = 0,
      totalApyaon = 0,
      totalTransport = 0,
      grandTotal = 0,
      grandTotalInWords = "",
      representativeName = "",
      representativeDesignation = "",
      subjectText = "",
      billDate = "",
      transportRate = 200.0,
      apyaonRate = 100.0,
      totalTransportInWords = "",
      totalApyaonInWords = "",
      billRef = ""
    } = payload;

    const orderRecordList = billRef ? await db.select().from(officeOrders).where(eq(officeOrders.orderRef, billRef)).limit(1) : [];
    const orderRecord = orderRecordList[0];

    if (orderRecord && orderRecord.cellName && currentUser.role !== 'ADMIN') {
      const allowedCellNames = (currentUser.cells || []).map((c) => c.name);
      const isSharedScope = ['All Cells', 'All My Cells', 'IT Department'].includes(orderRecord.cellName);
      if (!isSharedScope && !allowedCellNames.includes(orderRecord.cellName)) {
        return NextResponse.json({ error: 'forbidden', message: 'অন্য সেলের বিল মেমো পরিবর্তন করার অনুমতি আপনার নেই।' }, { status: 403 });
      }
    }

    let finalRepresentativeDesignation = representativeDesignation ? getShortDesignation(representativeDesignation) : '';
    if (!finalRepresentativeDesignation && representativeName) {
      const clean = (n: string) => (n || '').replace(/^(জনাব|জনাবা|ডাঃ|ড\.)\s*/, '').replace(/\s+/g, ' ').trim().toLowerCase();
      const matchedSummary = (summaries || []).find((s: BillSummaryItem) => clean(s.name || "") === clean(representativeName) || (s.name && s.name.includes(representativeName)) || (s.name && representativeName.includes(s.name)));
      if (matchedSummary?.designation) {
        finalRepresentativeDesignation = getShortDesignation(matchedSummary.designation);
      }
    }
    if (!finalRepresentativeDesignation) {
      finalRepresentativeDesignation = 'ও-আইটি';
    }
    const cleanRepName = (representativeName || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    const repNameWithDesig = finalRepresentativeDesignation ? `${cleanRepName}, ${finalRepresentativeDesignation}` : cleanRepName;
    const summariesHtml = summaries.map((s: BillSummaryItem, index: number) => {
      const displayName = (s.name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
      const nameWithPrefix = displayName.startsWith('জনাব') ? displayName : `জনাব ${displayName}`;
      const shortDesignation = getShortDesignation(s.designation);
      const pairedDates = renderDatesInPairs(s.datesFormatted || '');

      const datesHtml = pairedDates.map((pair) => {
        return `<span style="display: block; white-space: nowrap; line-height: 1.2;">${escapeHtml(pair)}</span>`;
      }).join('');

      return `
        <tr style="line-height: 1.15;">
          <td>${toBnDigits(index + 1)}</td>
          <td class="text-left" style="line-height: 1.1; padding-left: 12px; text-align: left; white-space: nowrap;">
            <span class="whitespace-nowrap" style="display: block; white-space: nowrap;">${escapeHtml(nameWithPrefix)}</span>
            <span style="display: block; font-size: 11px; color: #374151; margin-top: 2px;">(${escapeHtml(shortDesignation)})</span>
          </td>
          <td style="font-size: 11px; line-height: 1.15; padding: 4px; text-align: center;">
            ${datesHtml}
            <p style="font-size: 11px; font-weight: bold; margin-top: 4px; line-height: 1.1;">মোট: ${toBnDigits(s.days)} দিন</p>
          </td>
          <td style="text-align: center; vertical-align: middle; padding: 4px;">
            <span style="display: block; white-space: nowrap;">(${toBnDigits(Math.round(transportRate))}x${toBnDigits(s.days)}) =</span>
            <span style="display: block; white-space: nowrap; margin-top: 2px;">${toBnDigits(Math.round(s.totalTransport || 0))}/-</span>
          </td>
          <td style="text-align: center; vertical-align: middle; padding: 4px;">
            <span style="display: block; white-space: nowrap;">(${toBnDigits(Math.round(apyaonRate))}x${toBnDigits(s.days)}) =</span>
            <span style="display: block; white-space: nowrap; margin-top: 2px;">${toBnDigits(Math.round(s.totalApyaon || 0))}/-</span>
          </td>
          <td class="font-bold">${toBnDigits(Math.round(s.grandTotal || 0))}/-</td>
        </tr>
      `;
    }).join('');

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;700&display=swap" rel="stylesheet">
<link href="https://fonts.maateen.me/solaiman-lipi/font.css" rel="stylesheet">
<script>
  (function() {
    try {
      const theme = localStorage.getItem('theme');
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (theme === 'dark' || (!theme && systemDark)) {
        document.documentElement.classList.add('dark');
      }
      window.addEventListener('storage', function(e) {
        if (e.key === 'theme') {
          if (e.newValue === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }
      });
    } catch (e) {}
  })();
</script>
<style>
  @font-face {
    font-family: 'Kalpurush';
    src: local('Kalpurush'), url('/fonts/kalpurush.woff2') format('woff2');
    font-weight: normal;
    font-style: normal;
    font-display: swap;
  }
  @font-face {
    font-family: 'Kalpurush';
    src: local('Kalpurush'), url('/fonts/kalpurush.woff2') format('woff2');
    font-weight: bold;
    font-style: normal;
    font-display: swap;
  }
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    letter-spacing: normal !important;
  }
  @page {
    size: legal portrait;
    margin: 0;
  }
  body {
    margin: 0;
    padding: 0;
    background-color: #fff;
  }
  #printable-order-sheet {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 100% !important;
    height: auto;
    min-height: auto;
    padding-top: 0.5in !important;
    padding-bottom: 0.5in !important;
    padding-left: 1.4in !important;
    padding-right: 0.5in !important;
    box-sizing: border-box;
    font-family: 'Kalpurush', 'SolaimanLipi', 'Hind Siliguri', 'Noto Sans Bengali', system-ui, -apple-system, sans-serif;
    font-size: 12px;
    line-height: 1.05;
    color: #000;
    background-color: #fff;
  }
  #printable-order-sheet * {
    font-family: 'Kalpurush', 'SolaimanLipi', 'Noto Sans Bengali', sans-serif !important;
    letter-spacing: normal !important;
    word-spacing: normal !important;
  }
  .header-container {
    width: 100%;
    margin-bottom: 12px;
    text-align: right;
    line-height: 0.95 !important;
  }
  .header-title {
    font-size: 18px;
    font-weight: bold;
    margin: 0;
    line-height: 0.95 !important;
  }
  .header-date {
    font-size: 12px;
    font-weight: bold;
    margin-top: 0px !important;
    line-height: 0.95 !important;
  }
  .subject {
    font-size: 12px;
    font-weight: bold;
    text-decoration: underline;
    margin-bottom: 10px;
    line-height: 1.0;
    text-underline-offset: 2px;
  }
  .body-text {
    text-align: justify;
    margin-top: 10px;
    margin-bottom: 10px;
    font-size: 12px;
    line-height: 1.1;
    text-indent: 0.5in;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 12px 0;
    font-size: 11px;
    line-height: 1.0;
  }
  th, td {
    border: 1px solid #000;
    padding: 3px;
    text-align: center;
    vertical-align: middle;
    line-height: 1.05;
  }
  th {
    background-color: #f8fafc;
    font-weight: bold;
  }
  .text-left {
    text-align: left;
    padding-left: 12px;
  }
  .font-bold {
    font-weight: bold;
  }
  .whitespace-nowrap {
    white-space: nowrap !important;
  }
  .paragraphs {
    margin-top: 12px;
    text-align: justify;
    line-height: 1.15;
  }
  .paragraph-item {
    margin-bottom: 10px;
    line-height: 1.15;
  }
  .signature-container {
    width: 100%;
    margin-top: 24px;
    margin-bottom: 16px;
    text-align: right;
    line-height: 1.0;
  }
  .signature-block {
    display: inline-block;
    text-align: right;
  }
  .signature-block p {
    margin: 0 !important;
    line-height: 1.15 !important;
    text-align: right !important;
  }
  .routing-list {
    margin-top: 24px;
    text-align: left;
    line-height: 1.4;
    font-size: 11px;
  }
  .routing-item {
    margin-bottom: 0.7in;
    line-height: 1.4;
  }
  .routing-text {
    display: inline-block !important;
    border-bottom: 1px solid #000 !important;
    padding-bottom: 5px !important;
    line-height: 1.4;
    font-size: 11px;
  }
  @media screen {
    html.dark body {
      background-color: #0b0f19 !important;
      color: #f8fafc !important;
    }
    html.dark th {
      background-color: #1e293b !important;
      color: #f8fafc !important;
      border-color: #334155 !important;
    }
    html.dark td, html.dark tr, html.dark table {
      border-color: #334155 !important;
    }
    html.dark .header-container *, 
    html.dark .header-title,
    html.dark .header-date,
    html.dark .subject, 
    html.dark .body-text, 
    html.dark h1, html.dark h2, html.dark h3, html.dark h4, 
    html.dark p, html.dark span, html.dark strong, html.dark b,
    html.dark td *, html.dark th *,
    html.dark .signature-block *, html.dark .routing-list *, html.dark .routing-text {
      color: #f8fafc !important;
      border-color: #334155 !important;
    }
  }
</style>
</head>
<body>
  <div id="printable-order-sheet">
    <div class="print-block" style="display: flex; flex-direction: column; justify-content: space-between; height: 100%; min-height: 11.5in; width: 100%;">
      <div>
        <div class="header-container">
          <p class="header-title">অনলাইন ব্যাংকিং ডিপার্টমেন্ট</p>
          <p class="header-date">তারিখঃ ${escapeHtml(getBnDate(billDate))} ইং</p>
        </div>

        <div class="subject">
          বিষয়: ${escapeHtml(subjectText || '')}
        </div>

        <div class="body-text">
          ${sanitizeOrderHtml(openingParagraph)}
        </div>

        <table>
    <thead>
      <tr>
        <th style="width: 6%;">ক্রমিক</th>
        <th style="width: 32%; text-align: left; padding-left: 12px;">নাম ও পদবী</th>
        <th style="width: 26%;">তারিখ</th>
        <th style="width: 13%;">যাতায়াত</th>
        <th style="width: 13%;">আপ্যায়ন</th>
        <th style="width: 10%;">মোট</th>
      </tr>
    </thead>
    <tbody>
      ${summariesHtml}
      <tr class="font-bold">
        <td colspan="2" style="text-align: right; padding-right: 12px; font-weight: bold; border: 1px solid #000; padding: 4px;">সর্বমোট:</td>
        <td style="text-align: center; vertical-align: middle; padding: 4px; font-weight: bold; border: 1px solid #000;">${toBnDigits(totalDays)} দিন</td>
        <td style="text-align: center; vertical-align: middle; padding: 4px; font-weight: bold; border: 1px solid #000;">
          <div>${toBnDigits(Math.round(totalTransport))}/-</div>
          <div style="font-size: 9.5px; font-weight: normal; color: #374151; line-height: 1.2; margin-top: 2px;">(${getBanglaNumberWords(Math.round(totalTransport)).replace(' টাকা মাত্র', ' টাকা')})</div>
        </td>
        <td style="text-align: center; vertical-align: middle; padding: 4px; font-weight: bold; border: 1px solid #000;">
          <div>${toBnDigits(Math.round(totalApyaon))}/-</div>
          <div style="font-size: 9.5px; font-weight: normal; color: #374151; line-height: 1.2; margin-top: 2px;">(${getBanglaNumberWords(Math.round(totalApyaon)).replace(' টাকা মাত্র', ' টাকা')})</div>
        </td>
        <td style="text-align: center; vertical-align: middle; padding: 4px; font-weight: bold; border: 1px solid #000;">
          <div>${toBnDigits(Math.round(grandTotal))}/-</div>
          <div style="font-size: 9.5px; font-weight: bold; color: #000000; line-height: 1.2; margin-top: 2px;">(${getBanglaNumberWords(Math.round(grandTotal)).replace(' টাকা মাত্র', ' টাকা')})</div>
        </td>
      </tr>
    </tbody>
  </table>

  <div class="paragraphs">
    <div class="paragraph-item">
      ০১। যাতায়াত বিলটি সঠিক এবং পূর্বে পরিশোধ করা হয়নি।
    </div>
    <div class="paragraph-item">
      ০২। ২০১৭ সালের আর্থিক ক্ষমতা অর্পণ এর পৃষ্ঠা ১৫ এর অনুচ্ছেদ-২৬.০২ মোতাবেক যাতায়াত খাত (কোড-১৩৫২১২০২০০০-০০৫) অনুযায়ী প্রকৃত খরচ = <strong>${toBnDigits(Math.round(totalTransport))}/- (${escapeHtml(totalTransportInWords.replace(' টাকা মাত্র', ' টাকা'))})</strong> এবং পৃষ্ঠা ১৪ এর অনুচ্ছেদ-২২.০২ মোতাবেক আপ্যায়ন খাত (কোড-১৩৫২১২০১০০০০০০২) অনুযায়ী প্রকৃত খরচ = <strong>${toBnDigits(Math.round(totalApyaon))}/- (${escapeHtml(totalApyaonInWords.replace(' টাকা মাত্র', ' টাকা'))})</strong> অনুমোদন ক্ষমতা উপ-মহাব্যবস্থাপক মহোদয়ের এখতিয়ারাধীন।
    </div>
    <div class="paragraph-item">
      ০৩। এমতাবস্থায়, বর্ণিত খরচ অনুমোদনপূর্বক যাতায়াত ও আপ্যায়ন খাত (প্রযোজ্য ক্ষেত্রে) বিকলন করতঃ মোট = <strong>${toBnDigits(Math.round(grandTotal))}/- (${escapeHtml(grandTotalInWords.replace(' টাকা মাত্র', ' টাকা'))})</strong> <strong>${escapeHtml(repNameWithDesig)}</strong> এর নামে প্রদানের নিমিত্ত নিরীক্ষার অনুরোধ জানিয়ে বাজেট এন্ড এক্সপেন্ডিচার কন্ট্রোল ডিপার্টমেন্ট বরাবর এবং নিরীক্ষান্তে নথি একাউন্টস ডিপার্টমেন্ট বরাবর প্রেরণ করা যেতে পারে।
    </div>
  </div>

      </div>
      
      <div>
        <div class="signature-container">
          <div class="signature-block">
            <p class="font-bold" style="text-align: right !important; line-height: 1.15 !important; margin: 0 !important;">(${escapeHtml(cleanBracketName((representativeName || '').replace(/\s*\([^)]*\)\s*$/, '')).trim())})</p>
            <p style="margin-top: 3px !important; color: #333; font-weight: bold; text-align: right !important; line-height: 1.15 !important;">${escapeHtml(finalRepresentativeDesignation.trim())}</p>
          </div>
        </div>

        <div class="routing-list">
          <div class="routing-item">
            <p class="routing-text">এসপিও, (অনলাইন ব্যাংকিং ডিপার্টমেন্ট) সমীপেঃ</p>
          </div>
          <div class="routing-item">
            <p class="routing-text">এজিএম, (অনলাইন ব্যাংকিং ডিপার্টমেন্ট) সমীপেঃ</p>
          </div>
          <div class="routing-item">
            <p class="routing-text">ডিজিএম, (অনলাইন ব্যাংকিং ডিপার্টমেন্ট) সমীপেঃ</p>
          </div>
          <div class="routing-item">
            <p class="routing-text">ডিজিএম, (বাজেট অ্যান্ড এক্সপেন্ডিচার কন্ট্রোল ডিপার্টমেন্ট) সমীপেঃ</p>
          </div>
        </div>
      </div>
    </div>
  </div>
  
  <script>
    if (document.fonts) {
      document.fonts.ready.then(function() {
        setTimeout(function() {
          window.print();
        }, 250);
      });
    } else {
      window.onload = function() {
        setTimeout(function() {
          window.print();
        }, 500);
      }
    }
  </script>
</body>
</html>
    `;

    // Ensure uploads directory exists in public/
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Save to HTML file
    const randomToken = crypto.randomBytes(12).toString('hex');
    let filename = `bill_memo_${Date.now()}_${randomToken}.html`;
    if (billRef) {
      const safeRef = billRef.replace(/\//g, "_").replace(/[^a-zA-Z0-9_\-\u0980-\u09FF]/g, "");
      filename = `bill_memo_${safeRef}_${Date.now()}_${randomToken}.html`;
    }
    const filePathDisk = path.join(uploadsDir, filename);
    fs.writeFileSync(filePathDisk, htmlContent, 'utf-8');

    const relativePath = `/uploads/${filename}`;
    // Transition status to 'Generated & Printed' in OfficeOrder table only if print/download action is requested
    const logAction: string = String(payload.actionType || 'PRINT_BILL');
    if (billRef && (logAction === 'PRINT_BILL' || logAction === 'DOWNLOAD_BILL_PDF')) {
      await db.update(officeOrders)
        .set({ status: 'Generated & Printed' })
        .where(eq(officeOrders.orderRef, billRef));
    }

    // Audit trail
    const ipAddress = request.headers.get('x-forwarded-for') || '127.0.0.1';
    const userAgent = request.headers.get('user-agent') || 'Unknown';
    await logActivity({
      username: currentUser.username,
      action: logAction,
      entityType: 'OFFICE_ORDER',
      entityId: orderRecord ? String(orderRecord.id) : 'Unknown',
      userId: currentUser.id,
      bankId: currentUser.username,
      ipAddress: ipAddress,
      userAgent: userAgent,
      details: `${currentUser.name} (@${currentUser.username}) বিল মেমো প্রিন্ট/ডাউনলোড করেছেন (সূত্র: ${billRef})।`
    });

    return NextResponse.json({
      success: true,
      filePath: relativePath
    });

  } catch (error) {
    logger.error('Error generating bill memo document:', error);
    return NextResponse.json({ error: 'failed_to_generate_bill_memo', message: 'বিল মেমো তৈরি করতে ব্যর্থ হয়েছে।' }, { status: 500 });
  }
}
