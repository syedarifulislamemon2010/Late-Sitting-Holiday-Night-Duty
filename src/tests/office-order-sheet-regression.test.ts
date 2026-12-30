import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import OfficeOrderSheet from '@/components/print/OfficeOrderSheet';
import type { OfficeOrder } from '@/app/billing/types';

describe('OfficeOrderSheet canonical preview and billing viewer regression', () => {
  it('renders pending billing office order identically to the canonical Office Order layout', () => {
    const sampleOrder: OfficeOrder = {
      id: 41,
      orderRef: '১১০৩/ডেভ/দেবাশীষ কুমার দে/অফ-ডে/অফিস-নির্দেশ/২০২৬১২১০/৪১',
      orderDate: '2026-12-10',
      category: 'HOLIDAY',
      employeeName: 'জনাব দেবাশীষ কুমার দে',
      cellName: 'All Cells',
      status: 'Generated',
      duties: [
        {
          employeeId: '024406',
          employeeName: 'জনাব মোঃ রিয়াজুল হাসান',
          designation: 'সিনিয়র প্রিন্সিপাল অফিসার (এসপিও)',
          dates: ['2026-12-12', '2026-12-19', '2026-12-26'],
          description: 'Customization এবং Development সংক্রান্ত কাজ (R09 Development & Customization Cell)',
        },
        {
          employeeId: '021728',
          employeeName: 'জনাব মোঃ বাহার উদ্দিন',
          designation: 'প্রিন্সিপাল অফিসার (পিও)',
          dates: ['2026-12-11', '2026-12-18', '2026-12-25'],
          description: 'Customization এবং Development (রিপোর্ট পোর্টালের জন্য ডাটা এক্সট্রাকশন) সংক্রান্ত কাজ (R09 Development & Customization Cell)',
        },
      ],
      content: {
        orderText:
          'T24 Online Banking Software Customization এবং Development সংক্রান্ত কার্যাদি সুচারুরূপে সম্পাদনের নিমিত্তে অত্র ডিপার্টমেন্টের নিম্ন বর্ণিত কর্মকর্তাগণকে তাদের নামের পাশে বর্ণিত তারিখে অফিস ছুটির দিনে (Holiday) কর্মস্থলে উপস্থিত থেকে কর্ম সম্পাদনের নির্দেশ প্রদান করা হল:',
        signingOfficer: 'মোহাম্মদ সোহরাব হোসেন',
        signingDesignation: 'উপ-মহাব্যবস্থাপক',
        headerMode: 'with_header',
      },
    };

    const html = renderToStaticMarkup(
      React.createElement(OfficeOrderSheet, { order: sampleOrder, sheetId: 'printable-order-sheet' })
    );

    expect(html).toContain('<svg viewBox="0 0 512 512"');
    expect(html).toContain('জনতা ব্যাংক পিএলসি.');
    expect(html).toContain('উন্নয়নে আপনার বিশ্বস্ত অংশীদার');
    expect(html).toContain('অনলাইন ব্যাংকিং ডিপার্টমেন্ট');
    expect(html).toContain('সূত্রঃ ১১০৩/ডেভ/দেবাশীষ কুমার দে/অফ-ডে/অফিস-নির্দেশ/২০২৬১২১০/৪১');
    expect(html).toContain('তারিখঃ ১০-১২-২০২৬ ইং');
    expect(html).toContain('অফিস নির্দেশ');
    expect(html).toContain('T24 Online Banking Software Customization');
    expect(html).toContain('ক্রমিক নং');
    expect(html).toContain('নির্বাহী/ কর্মকর্তার নাম');
    expect(html).toContain('পদবী');
    expect(html).toContain('কাজের বিবরণ');
    expect(html).toContain('তারিখ');
    expect(html).toContain('এসপিও');
    expect(html).toContain('পিও');
    expect(html).toContain('১২-১২-২০২৬, ১৯-১২-২০২৬');
    expect(html).toContain('২৬-১২-২০২৬');
    expect(html).toContain('(মোহাম্মদ সোহরাব হোসেন)');
    expect(html).toContain('উপ-মহাব্যবস্থাপক');

    expect(html).not.toContain('upload.wikimedia.org');
    expect(html).not.toContain('কার্ড নং');
    expect(html).not.toContain('স্মারক নং:');
    expect(html).not.toContain('অনুলিপি জ্ঞাতার্থে');
  });

  it('removes legacy Wikimedia logo and broken Office Order template from billing print layouts', () => {
    const billPrintPath = path.join(process.cwd(), 'src/app/billing/components/BillPrintLayout.tsx');
    const bulkBillPrintPath = path.join(process.cwd(), 'src/app/billing/components/BulkBillPrintLayout.tsx');

    for (const filePath of [billPrintPath, bulkBillPrintPath]) {
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content).not.toContain('upload.wikimedia.org');
      expect(content).not.toContain('কার্ড নং');
      expect(content).not.toContain('স্মারক নং:');
      expect(content).not.toContain('অনুলিপি জ্ঞাতার্থে');
      expect(content).toContain('OfficeOrderSheet');
    }
  });
});
