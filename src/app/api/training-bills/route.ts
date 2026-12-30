import { auditRbacRequest } from '@/lib/rbac-audit';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-wrapper';
import { db } from '@/lib/db';
import { trainingBills, holidays as holidaysTable, employees } from '@/db/schema';
import { eq, desc, and } from 'drizzle-orm';
import { handleApiError, AppError } from '@/lib/errors';
import { isNonWorkingDay } from '@/lib/leave-calculator';
import { logActivity } from '@/lib/audit';
import { trainingBillCreateSchema } from '@/validations/trainingBill.schema';
import {
  buildTrainingSubjectLine,
  calculateTrainingBillSummary,
  formatApplicantCleanDesignation,
  formatApplicantDisplayName,
} from '@/lib/training-bill';
import { resolveEmployeeFileNoBn } from '@/lib/file-no-helper';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (user) auditRbacRequest('GET', '/api/training-bills', user);
    if (!user) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const filterUserId = searchParams.get('userId');

    const conditions = [];
    if (user.role === 'ADMIN') {
      if (filterUserId) {
        const parsedId = parseInt(filterUserId, 10);
        if (!Number.isNaN(parsedId)) {
          conditions.push(eq(trainingBills.requesterUserId, parsedId));
        }
      }
    } else {
      conditions.push(eq(trainingBills.requesterUserId, user.id));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const list = await db.query.trainingBills.findMany({
      where: whereClause,
      with: {
        requester: {
          columns: {
            id: true,
            name: true,
            username: true,
          },
        },
      },
      orderBy: [desc(trainingBills.createdAt)],
    });

    return NextResponse.json(list);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (user) auditRbacRequest('POST', '/api/training-bills', user);
    if (!user) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }

    const rawBody = await request.json();
    const validation = trainingBillCreateSchema.safeParse(rawBody);
    if (!validation.success) {
      return handleApiError(validation.error);
    }

    const data = validation.data;

    // Signature date must be an official working day (not Friday, Saturday, or Holiday)
    const dbHolidays = await db.select().from(holidaysTable);
    if (isNonWorkingDay(data.signatureDate, dbHolidays)) {
      throw new AppError(
        'holiday_training_bill_blocked',
        400,
        'স্বাক্ষরের তারিখ হিসেবে ছুটির দিন নির্বাচন করা যাবে না। অনুগ্রহ করে অফিশিয়াল কার্যদিবস নির্বাচন করুন।'
      );
    }

    // Determine effective applicant identity (self for non-ADMIN; selectable for ADMIN)
    let targetBankId = user.username;
    if (user.role === 'ADMIN' && data.applicantBankId && data.applicantBankId.trim()) {
      targetBankId = data.applicantBankId.trim();
    }

    const allEmps = await db
      .select({
        id: employees.id,
        userId: employees.userId,
        name: employees.name,
        designation: employees.designation,
        bankId: employees.bankId,
        fileNo: employees.fileNo,
        fileNoBn: employees.fileNoBn,
      })
      .from(employees);

    const matchedEmp = allEmps.find(
      (e) =>
        (targetBankId && e.bankId && e.bankId.trim().toLowerCase() === targetBankId.toLowerCase()) ||
        (user.role !== 'ADMIN' && e.userId === user.id)
    );

    const applicantName = formatApplicantDisplayName(matchedEmp?.name || data.applicantName || user.name);
    const applicantDesignation = formatApplicantCleanDesignation(
      matchedEmp?.designation || data.applicantDesignation || 'কর্মকর্তা'
    );
    const applicantBankId = (matchedEmp?.bankId || targetBankId || user.username).trim();
    const applicantFileNo =
      resolveEmployeeFileNoBn({
        fileNo: matchedEmp?.fileNo || data.applicantFileNo,
        fileNoBn: matchedEmp?.fileNoBn,
      }) || null;

    const effectiveWorkingDays = data.durationMode === 'SINGLE' ? 1 : data.workingDays;
    const effectiveEndDate = data.durationMode === 'SINGLE' ? data.startDate : data.endDate;

    const calc = calculateTrainingBillSummary(data.dailyRate, effectiveWorkingDays);
    const subjectLine = buildTrainingSubjectLine({
      trainingMode: data.trainingMode,
      trainingScope: data.trainingScope,
      departmentName: data.departmentName,
      locationType: data.locationType,
      customLocation: data.customLocation,
      trainingTopic: data.trainingTopic,
    });

    const [created] = await db
      .insert(trainingBills)
      .values({
        requesterUserId: user.id,
        trainingMode: data.trainingMode,
        trainingScope: data.trainingScope,
        departmentName: data.departmentName,
        locationType: data.locationType,
        customLocation: data.locationType === 'OTHER' ? data.customLocation || null : null,
        trainingTopic: data.trainingTopic,
        refNo: data.refNo,
        refDate: data.refDate,
        durationMode: data.durationMode,
        startDate: data.startDate,
        endDate: effectiveEndDate,
        workingDays: calc.workingDays,
        expenseType: data.expenseType,
        customExpenseLabel: data.expenseType === 'OTHER' ? data.customExpenseLabel || null : null,
        dailyRate: calc.dailyRate,
        totalAmount: calc.totalAmount,
        signatureDate: data.signatureDate,
        applicantName,
        applicantDesignation,
        applicantBankId,
        applicantFileNo,
        subjectLine,
        status: 'Submitted',
      })
      .returning();

    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '127.0.0.1';
    const userAgent = request.headers.get('user-agent') || 'Unknown';
    await logActivity({
      username: user.username,
      action: 'CREATE_TRAINING_BILL',
      entityType: 'TRAINING_BILL',
      entityId: String(created.id),
      userId: user.id,
      bankId: user.username,
      ipAddress,
      userAgent,
      details: `${user.name} (@${user.username}) নতুন ট্রেইনিং বিল আবেদন তৈরি করেছেন (আইডি: ${created.id}, মোট: ${calc.totalAmount} টাকা)।`,
    });

    return NextResponse.json({ success: true, id: created.id, record: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
