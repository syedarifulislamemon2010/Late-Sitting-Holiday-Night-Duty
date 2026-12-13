import { auditRbacRequest } from '@/lib/rbac-audit';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-wrapper';
import { LeaveBalanceService } from '@/services/leave-balance.service';
import { db } from '@/lib/db';
import { employees } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { normalizeBankId } from '@/lib/bank-id-helper';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (user) auditRbacRequest('GET', '/api/leaves/balance', user);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const bankId = searchParams.get('bankId');
    const yearParam = searchParams.get('year');

    if (!bankId) {
      return NextResponse.json({ error: 'bankId is required' }, { status: 400 });
    }

    if (user.role !== 'ADMIN') {
      const targetNorm = (normalizeBankId(bankId) || bankId).trim().toLowerCase();
      const userNorm = (normalizeBankId(user.username) || user.username).trim().toLowerCase();
      const isSelf = targetNorm === userNorm;

      if (!isSelf) {
        if (user.role === 'EMPLOYEE') {
          return NextResponse.json({ error: 'forbidden', message: 'অন্য কর্মকর্তার ছুটির ব্যালেন্স দেখার অনুমতি নেই।' }, { status: 403 });
        }
        const empList = await db
          .select({ cellId: employees.cellId })
          .from(employees)
          .where(eq(sql`LOWER(TRIM(${employees.bankId}))`, targetNorm))
          .limit(1);
        const targetEmp = empList[0];
        const allowedCellIds = user.cells?.map((c) => Number(c.id)) || [];
        if (targetEmp && allowedCellIds.length > 0 && !allowedCellIds.includes(Number(targetEmp.cellId))) {
          return NextResponse.json({ error: 'forbidden', message: 'অন্য সেলের কর্মকর্তার ছুটির ব্যালেন্স দেখার অনুমতি নেই।' }, { status: 403 });
        }
      }
    }

    const year = yearParam ? parseInt(yearParam, 10) : new Date().getFullYear();
    const result = await LeaveBalanceService.calculateLeaveBalance(bankId, year);

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      }
    });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
