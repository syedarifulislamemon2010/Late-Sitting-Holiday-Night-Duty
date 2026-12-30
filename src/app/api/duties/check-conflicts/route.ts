import { auditRbacRequest } from '@/lib/rbac-audit';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-wrapper';
import { db } from '@/lib/db';
import { duties, leaveApplications, employees } from '@/db/schema';
import { and, inArray, eq } from 'drizzle-orm';
import { DutyService } from '@/services/duty.service';
import { getClosingDayLateSittingMessage } from '@/lib/closing-day';
import { dutyConflictCheckSchema } from '@/validations/duty.schema';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (user) auditRbacRequest('POST', '/api/duties/check-conflicts', user);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const validation = dutyConflictCheckSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({
        error: 'validation_error',
        message: validation.error.issues[0]?.message || 'অবৈধ ইনপুট ডাটা',
        details: validation.error.format()
      }, { status: 400 });
    }

    const { employeeId, dates, type, excludeDutyIds } = validation.data;

    const employee = await db.select().from(employees).where(eq(employees.id, employeeId)).then(r => r[0]);
    if (!employee) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    }

    const conflicts: { date: string; type: string; message: string }[] = [];
    
    const rawExistingDuties = await db.select().from(duties).where(
      and(
        eq(duties.employeeId, employeeId),
        inArray(duties.date, dates)
      )
    );

    const excludeSet = new Set(excludeDutyIds || []);
    const existingDuties = rawExistingDuties.filter(d => !excludeSet.has(d.id));

    let leaves: Array<typeof leaveApplications.$inferSelect> = [];
    if (employee.bankId) {
      leaves = await db.select().from(leaveApplications).where(
        eq(leaveApplications.bankId, employee.bankId)
      );
    }

    for (const date of dates) {
      const isHoliday = await DutyService.checkIsHoliday(date);
      const isClosingDay = type === 'LATE_SITTING' && !isHoliday
        ? await DutyService.checkIsClosingDay(date)
        : false;

      if (type === 'LATE_SITTING' && isClosingDay) {
        conflicts.push({
          date,
          type: 'TYPE_MISMATCH',
          message: getClosingDayLateSittingMessage(date)
        });
      }

      if (type === 'LATE_SITTING' && isHoliday) {
        conflicts.push({ date, type: 'TYPE_MISMATCH', message: 'ছুটির দিন বা সাপ্তাহিক ছুটির দিনে লেট সিটিং ডিউটি এন্ট্রি করা যাবে না।' });
      }

      if (type === 'HOLIDAY' && !isHoliday) {
        conflicts.push({ date, type: 'TYPE_MISMATCH', message: 'সাধারণ কার্যদিবসে হলিডে ডিউটি এন্ট্রি করা যাবে না।' });
      }

      const duplicate = existingDuties.find(d => d.date === date && d.type === type);
      if (duplicate) {
        conflicts.push({ date, type: 'DUTY_DUPLICATE', message: 'ইতিমধ্যে এই তারিখে এই ধরনের ডিউটি বরাদ্দ আছে।' });
      }

      if (type === 'LATE_SITTING' || type === 'NIGHT_SHIFT') {
        const conflictingType = type === 'LATE_SITTING' ? 'NIGHT_SHIFT' : 'LATE_SITTING';
        const shiftConflict = existingDuties.find(d => d.date === date && d.type === conflictingType);
        if (shiftConflict) {
          conflicts.push({ date, type: 'NIGHT_SHIFT_CONFLICT', message: 'একই তারিখে লেট সিটিং এবং নাইট শিফট ডিউটি একসাথে বরাদ্দ করা যাবে না।' });
        }
      }

      const overlappingLeave = leaves.find(l => l.startDate <= date && l.endDate >= date);
      if (overlappingLeave) {
        conflicts.push({ date, type: 'LEAVE_OVERLAP', message: 'এই তারিখে কর্মকর্তা ছুটিতে আছেন।' });
      }
    }

    return NextResponse.json({
      hasConflicts: conflicts.length > 0,
      conflicts
    });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
