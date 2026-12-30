import { describe, it, expect } from 'vitest';
import {
  DEFAULT_TRAINING_DEPARTMENT,
  DEPARTMENTAL_TRAINING_PRESETS,
  buildTrainingDateSummaryText,
  buildTrainingOfficeLocationText,
  buildTrainingSubjectLine,
  calculateTrainingBillSummary,
  formatTrainingSlashDateBn,
  resolveExpenseDescriptionLabel,
} from '../training-bill';
import { formatFileNoToBangla, resolveEmployeeFileNoBn } from '../file-no-helper';
import { trainingBillCreateSchema } from '@/validations/trainingBill.schema';
import { isNonWorkingDay } from '../leave-calculator';

describe('training-bill domain helpers & validation', () => {
  it('builds exact offline & online subject lines and extracts location without locative suffix', () => {
    const offlineSubject = buildTrainingSubjectLine({
      trainingMode: 'OFFLINE',
      trainingScope: 'DEPARTMENTAL',
      departmentName: DEFAULT_TRAINING_DEPARTMENT,
      locationType: 'HEAD_OFFICE',
      trainingTopic: 'OWASP (Open Web Application Security Project) (Batch#001/26)',
    });

    expect(offlineSubject).toBe(
      'আইটি প্রোকিউরমেন্ট, সিকিউরিটি, কমপ্লায়েন্স ও মেইনটেন্যান্স ডিপার্টমেন্ট, জনতা ব্যাংক পিএলসি., প্রধান কার্যালয়, ঢাকাতে নিম্ন তালিকায় বর্ণিত কর্মকর্তার “OWASP (Open Web Application Security Project) (Batch#001/26)” শীর্ষক ট্রেইনিং এ অংশগ্রহণের যাতায়াত বিল পরিশোধের জন্য আবেদন।'
    );

    const onlineSubject = buildTrainingSubjectLine({
      trainingMode: 'ONLINE',
      trainingScope: 'DEPARTMENTAL',
      departmentName: 'অনলাইন ব্যাংকিং ডিপার্টমেন্ট',
      locationType: 'HEAD_OFFICE',
      trainingTopic: 'Core Banking Security',
    });

    expect(onlineSubject).toContain('অনলাইন ব্যাংকিং ডিপার্টমেন্ট, জনতা ব্যাংক পিএলসি., প্রধান কার্যালয়, ঢাকাতে');
    expect(onlineSubject).toContain('শীর্ষক অনলাইন ট্রেইনিং এ অংশগ্রহণের যাতায়াত বিল পরিশোধের জন্য আবেদন।');

    const tableLocation = buildTrainingOfficeLocationText({
      trainingScope: 'DEPARTMENTAL',
      departmentName: DEFAULT_TRAINING_DEPARTMENT,
      locationType: 'HEAD_OFFICE',
    });
    expect(tableLocation).toBe(
      'আইটি প্রোকিউরমেন্ট, সিকিউরিটি, কমপ্লায়েন্স ও মেইনটেন্যান্স ডিপার্টমেন্ট, জনতা ব্যাংক পিএলসি., প্রধান কার্যালয়, ঢাকা'
    );
    expect(tableLocation.endsWith('ঢাকা')).toBe(true);
    expect(tableLocation.endsWith('ঢাকাতে')).toBe(false);
  });

  it('formats single-day and multi-day working day descriptions accurately', () => {
    expect(formatTrainingSlashDateBn('2026-10-29')).toBe('২৯/১০/২০২৬');

    const single = buildTrainingDateSummaryText({
      durationMode: 'SINGLE',
      startDate: '2026-10-29',
      endDate: '2026-10-29',
      workingDays: 1,
    });
    expect(single).toBe('২৯/১০/২০২৬ ইং তারিখ মোট ০১ (এক) কর্মদিবস');

    const fiveDays = buildTrainingDateSummaryText({
      durationMode: 'MULTIPLE',
      startDate: '2026-10-25',
      endDate: '2026-10-29',
      workingDays: 5,
    });
    expect(fiveDays).toBe('২৫/১০/২০২৬ ইং তারিখ হতে ২৯/১০/২০২৬ ইং তারিখ পর্যন্ত মোট ০৫ (পাঁচ) কর্মদিবস');

    const thirtyDays = buildTrainingDateSummaryText({
      durationMode: 'MULTIPLE',
      startDate: '2026-11-01',
      endDate: '2026-11-30',
      workingDays: 30,
    });
    expect(thirtyDays).toBe('০১/১১/২০২৬ ইং তারিখ হতে ৩০/১১/২০২৬ ইং তারিখ পর্যন্ত মোট ৩০ (ত্রিশ) কর্মদিবস');
  });

  it('calculates totals and Bangla words for conveyance rates and custom days', () => {
    const c1 = calculateTrainingBillSummary(400, 1);
    expect(c1.totalAmount).toBe(400);
    expect(c1.rateBn).toBe('৪০০');
    expect(c1.daysBn).toBe('১');
    expect(c1.totalBn).toBe('৪০০');
    expect(c1.totalWordsBn).toBe('চারশত');

    const c2 = calculateTrainingBillSummary(400, 5);
    expect(c2.totalAmount).toBe(2000);
    expect(c2.totalBn).toBe('২,০০০');
    expect(c2.totalWordsBn).toBe('দুই হাজার');

    const c3 = calculateTrainingBillSummary(550, 5);
    expect(c3.totalAmount).toBe(2750);
    expect(c3.totalBn).toBe('২,৭৫০');
    expect(c3.totalWordsBn).toBe('দুই হাজার সাতশত পঞ্চাশ');

    expect(resolveExpenseDescriptionLabel('CONVEYANCE')).toBe('যাতায়াত বাবদ');
    expect(resolveExpenseDescriptionLabel('OTHER', 'রিক্সা ও সিএনজি ভাড়া')).toBe('রিক্সা ও সিএনজি ভাড়া');
  });

  it('validates TrainingBill payload and blocks holiday signature dates', () => {
    const valid = trainingBillCreateSchema.safeParse({
      trainingMode: 'OFFLINE',
      trainingScope: 'DEPARTMENTAL',
      departmentName: DEFAULT_TRAINING_DEPARTMENT,
      locationType: 'HEAD_OFFICE',
      trainingTopic: 'OWASP Training',
      refNo: 'ITPSC/ADMIN/SOIT/0/001/26',
      refDate: '2026-10-29',
      durationMode: 'SINGLE',
      startDate: '2026-10-29',
      endDate: '2026-10-29',
      workingDays: 1,
      expenseType: 'CONVEYANCE',
      dailyRate: 400,
      signatureDate: '2026-11-01',
    });
    expect(valid.success).toBe(true);

    // 2026-12-25 is Friday + Christmas holiday
    expect(isNonWorkingDay('2026-12-25', [])).toBe(true);
    // 2026-11-01 is Sunday (working day)
    expect(isNonWorkingDay('2026-11-01', [])).toBe(false);
  });

  it('keeps only the 2 requested departmental presets and converts personal file numbers cleanly to Bangla', () => {
    expect(DEPARTMENTAL_TRAINING_PRESETS).toEqual([
      'আইটি প্রোকিউরমেন্ট, সিকিউরিটি, কমপ্লায়েন্স ও মেইনটেন্যান্স ডিপার্টমেন্ট',
      'অনলাইন ব্যাংকিং ডিপার্টমেন্ট',
    ]);

    expect(formatFileNoToBangla('SO(Com)-14519')).toBe('এসও(কম)-১৪৫১৯');
    expect(formatFileNoToBangla('SPO(Com)-4555')).toBe('এসপিও(কম)-৪৫৫৫');
    expect(formatFileNoToBangla('SPO (Com)-4555')).toBe('এসপিও (কম)-৪৫৫৫');
    expect(formatFileNoToBangla('PO(Com)-5979')).toBe('পিও(কম)-৫৯৭৯');
    expect(formatFileNoToBangla('SNPO(Com)-723')).toBe('এসএনপিও(কম)-৭২৩');
    expect(formatFileNoToBangla('O-IT')).toBe('ও-আইটি');

    expect(
      resolveEmployeeFileNoBn({ fileNo: 'SO(Com)-14519', fileNoBn: null })
    ).toBe('এসও(কম)-১৪৫১৯');
    expect(
      resolveEmployeeFileNoBn({ fileNo: 'SO(Com)-14519', fileNoBn: 'এসও (কম)-১৪৫১৯' })
    ).toBe('এসও (কম)-১৪৫১৯');
  });
});
