import { z } from 'zod';
import { normalizeBankId } from '@/lib/bank-id-helper';

export const userRoleSchema = z.enum(['ADMIN', 'USER'], {
  message: 'ইউজার রোল অবশ্যই ADMIN অথবা USER হতে হবে।'
});

export const userCreateSchema = z.object({
  username: z.string().min(2, { message: 'ইউজারনেম কমপক্ষে ২ অক্ষরের হতে হবে।' }).trim().transform(val => normalizeBankId(val) || val),
  name: z.string().trim().optional().default(''),
  nameEn: z.string().trim().nullable().optional(),
  password: z.string().min(6, { message: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' }),
  role: userRoleSchema.default('USER'),
  cellIds: z.array(z.number()).optional().default([])
}).superRefine((data, ctx) => {
  const bnLen = (data.name || '').trim().length;
  const enLen = (data.nameEn || '').trim().length;
  if (bnLen < 2 && enLen < 2) {
    ctx.addIssue({
      code: 'custom',
      path: ['name'],
      message: 'বাংলা অথবা ইংরেজি নাম কমপক্ষে ২ অক্ষরের হতে হবে।'
    });
  }
});

export const userUpdateSchema = z.object({
  username: z.string().min(2, { message: 'ইউজারনেম কমপক্ষে ২ অক্ষরের হতে হবে।' }).trim().optional().transform(val => val ? (normalizeBankId(val) || val) : val),
  name: z.string().trim().nullable().optional(),
  nameEn: z.string().trim().nullable().optional(),
  password: z.string().min(6, { message: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' }).optional(),
  role: userRoleSchema.optional(),
  cellIds: z.array(z.number()).optional()
});
