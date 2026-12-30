import { z } from 'zod';

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

export const trainingBillCreateSchema = z
  .object({
    trainingMode: z.enum(['OFFLINE', 'ONLINE']).default('OFFLINE'),
    trainingScope: z.enum(['DEPARTMENTAL', 'NON_DEPARTMENTAL']).default('DEPARTMENTAL'),
    departmentName: z.string().trim().min(1, 'ডিপার্টমেন্ট বা প্রতিষ্ঠানের নাম লিখুন।'),
    locationType: z.enum(['HEAD_OFFICE', 'OTHER']).default('HEAD_OFFICE'),
    customLocation: z.string().trim().optional().nullable(),
    trainingTopic: z.string().trim().min(1, 'ট্রেইনিং-এর বিষয় লিখুন।'),
    refNo: z.string().trim().min(1, 'সূত্র নং লিখুন।'),
    refDate: z.string().regex(isoDatePattern, 'সূত্রের তারিখ সঠিক নয়।'),
    durationMode: z.enum(['SINGLE', 'MULTIPLE']).default('SINGLE'),
    startDate: z.string().regex(isoDatePattern, 'শুরুর তারিখ সঠিক নয়।'),
    endDate: z.string().regex(isoDatePattern, 'শেষের তারিখ সঠিক নয়।'),
    workingDays: z.coerce.number().int().min(1, 'মোট কর্মদিবস কমপক্ষে ১ হতে হবে।').max(365),
    expenseType: z.enum(['CONVEYANCE', 'OTHER']).default('CONVEYANCE'),
    customExpenseLabel: z.string().trim().optional().nullable(),
    dailyRate: z.coerce.number().int().min(1, 'দৈনিক টাকার পরিমাণ ১ বা তার বেশি হতে হবে।').max(100000),
    signatureDate: z.string().regex(isoDatePattern, 'স্বাক্ষরের তারিখ সঠিক নয়।'),
    applicantName: z.string().trim().optional(),
    applicantDesignation: z.string().trim().optional(),
    applicantBankId: z.string().trim().optional(),
    applicantFileNo: z.string().trim().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.locationType === 'OTHER' && (!data.customLocation || !data.customLocation.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customLocation'],
        message: 'অন্যান্য স্থান নির্বাচন করলে স্থানের নাম লিখুন।',
      });
    }
    if (data.expenseType === 'OTHER' && (!data.customExpenseLabel || !data.customExpenseLabel.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customExpenseLabel'],
        message: 'অন্যান্য খরচ নির্বাচন করলে খরচের বিবরণ লিখুন।',
      });
    }
    if (data.durationMode === 'MULTIPLE' && data.endDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'শেষের তারিখ শুরুর তারিখের আগে হতে পারবে না।',
      });
    }
  });

export type TrainingBillCreateInput = z.infer<typeof trainingBillCreateSchema>;
