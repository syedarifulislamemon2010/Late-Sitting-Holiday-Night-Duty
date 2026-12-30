import { auditRbacRequest } from '@/lib/rbac-audit';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-wrapper';
import { db } from '@/lib/db';
import { trainingBills } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { handleApiError, AppError } from '@/lib/errors';
import { logActivity } from '@/lib/audit';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const billId = parseInt(id, 10);
    if (Number.isNaN(billId)) {
      throw new AppError('invalid_id', 400, 'আইডি নম্বরটি সঠিক নয়।');
    }

    const user = await getCurrentUser();
    if (user) auditRbacRequest('GET', '/api/training-bills/[id]', user);
    if (!user) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }

    const record = await db.query.trainingBills.findFirst({
      where: eq(trainingBills.id, billId),
      with: {
        requester: {
          columns: {
            id: true,
            name: true,
            username: true,
          },
        },
      },
    });

    if (!record) {
      throw new AppError('not_found', 404, 'ট্রেইনিং বিল রেকর্ডটি খুঁজে পাওয়া যায়নি।');
    }

    if (user.role !== 'ADMIN' && record.requesterUserId !== user.id) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }

    return NextResponse.json(record);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const billId = parseInt(id, 10);
    if (Number.isNaN(billId)) {
      throw new AppError('invalid_id', 400, 'আইডি নম্বরটি সঠিক নয়।');
    }

    const user = await getCurrentUser();
    if (user) auditRbacRequest('DELETE', '/api/training-bills/[id]', user);
    if (!user) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }

    const record = await db.query.trainingBills.findFirst({
      where: eq(trainingBills.id, billId),
    });

    if (!record) {
      throw new AppError('not_found', 404, 'ট্রেইনিং বিল রেকর্ডটি খুঁজে পাওয়া যায়নি।');
    }

    if (user.role !== 'ADMIN' && record.requesterUserId !== user.id) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }

    await db.delete(trainingBills).where(eq(trainingBills.id, billId));

    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '127.0.0.1';
    const userAgent = request.headers.get('user-agent') || 'Unknown';
    await logActivity({
      username: user.username,
      action: 'DELETE_TRAINING_BILL',
      entityType: 'TRAINING_BILL',
      entityId: String(billId),
      userId: user.id,
      bankId: user.username,
      ipAddress,
      userAgent,
      details: `${user.name} (@${user.username}) ট্রেইনিং বিল রেকর্ড ডিলিট করেছেন (আইডি: ${billId})।`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
