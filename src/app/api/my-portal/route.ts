import { auditRbacRequest } from '@/lib/rbac-audit';
import logger from '@/lib/logger';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-wrapper';
import { db } from '@/lib/db';
import { employees, duties, leaveApplications, cells, officeOrders } from '@/db/schema';
import { eq, and, desc, sql, inArray, or } from 'drizzle-orm';
import { LeaveBalanceService } from '@/services/leave-balance.service';
import { logActivity } from '@/lib/audit';
import { headers } from 'next/headers';
import { getBankIdSearchCandidates } from '@/lib/bank-id-helper';
import {
  mergePortalDutiesWithOrdersAndBills,
  computeMonthlyLedgerFromDuties,
  parseOrderDutiesJson,
  matchesPortalEmployeeEntry,
} from '@/lib/my-portal-duty-sync';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (user) auditRbacRequest('GET', '/api/my-portal', user);
    if (!user) {
      return NextResponse.json({ error: 'unauthorized', message: 'ইউজার সেশন পাওয়া যায়নি।' }, { status: 401 });
    }

    const usernameCandidates = getBankIdSearchCandidates(user.username);
    const employeeSelect = {
      id: employees.id,
      name: employees.name,
      nameEn: employees.nameEn,
      designation: employees.designation,
      bankId: employees.bankId,
      fileNo: employees.fileNo,
      mobile: employees.mobile,
      cellId: employees.cellId,
      cellName: cells.name,
      userId: employees.userId,
    };

    // 1. Resolve linked employee record(s)
    const employeeList = await db
      .select(employeeSelect)
      .from(employees)
      .innerJoin(cells, eq(employees.cellId, cells.id))
      .where(eq(employees.userId, user.id));

    let employee = employeeList[0];

    if (!employee && usernameCandidates.length > 0) {
      const candidateLower = usernameCandidates.map((c) => c.toLowerCase());
      const exactMatchList = await db
        .select(employeeSelect)
        .from(employees)
        .innerJoin(cells, eq(employees.cellId, cells.id))
        .where(
          or(
            inArray(employees.bankId, usernameCandidates),
            inArray(sql`LOWER(TRIM(${employees.bankId}))`, candidateLower)
          )
        );

      const matchedEmp = exactMatchList[0];
      if (matchedEmp) {
        // Auto-link user to employee record
        await db.update(employees).set({ userId: user.id }).where(eq(employees.id, matchedEmp.id));
        employee = { ...matchedEmp, userId: user.id };

        // Log this auto-linking event in audit logs
        const reqHeaders = await headers();
        const ipAddress = reqHeaders.get('x-forwarded-for') || reqHeaders.get('x-real-ip') || '127.0.0.1';
        const userAgent = reqHeaders.get('user-agent') || 'Unknown';

        await logActivity({
          username: user.username,
          action: 'UPDATE',
          entityType: 'EMPLOYEE',
          entityId: String(employee.id),
          ipAddress,
          userAgent,
          details: `System auto-linked User account @${user.username} to Employee record: ${employee.name} (${employee.bankId}) (bankId match).`,
        });
      }
    }

    if (!employee) {
      return NextResponse.json(
        {
          error: 'employee_not_found',
          message: 'আপনার ব্যাংক আইডির সাথে সংশ্লিষ্ট কোনো কর্মকর্তা রেকর্ড খুঁজে পাওয়া যায়নি।',
        },
        { status: 404 }
      );
    }

    // Collect all employee records belonging to this user (including secondary/additional-duty cells)
    const bankCandidates = getBankIdSearchCandidates(employee.bankId || user.username);
    const bankCandidateLower = bankCandidates.map((c) => c.toLowerCase());
    const allMatchingEmployees = await db
      .select(employeeSelect)
      .from(employees)
      .innerJoin(cells, eq(employees.cellId, cells.id))
      .where(
        bankCandidateLower.length > 0
          ? or(
              eq(employees.userId, user.id),
              inArray(employees.bankId, bankCandidates),
              inArray(sql`LOWER(TRIM(${employees.bankId}))`, bankCandidateLower)
            )
          : eq(employees.userId, user.id)
      );

    const targetEmployees = allMatchingEmployees.length > 0 ? allMatchingEmployees : [employee];
    const matchingEmployeeIds = Array.from(new Set(targetEmployees.map((e) => e.id)));

    // 2. Fetch personal duties across all linked/matching employee IDs
    const rawEmployeeDuties = await db
      .select()
      .from(duties)
      .where(inArray(duties.employeeId, matchingEmployeeIds))
      .orderBy(desc(duties.date));

    // 3. Fetch leave applications matching user ID OR employee bankId variants
    const employeeLeaves = await db
      .select()
      .from(leaveApplications)
      .where(
        bankCandidates.length > 0
          ? or(eq(leaveApplications.userId, user.id), inArray(leaveApplications.bankId, bankCandidates))
          : eq(leaveApplications.userId, user.id)
      )
      .orderBy(desc(leaveApplications.startDate));

    // 4. Calculate casual leave balance using unified single source of truth
    const leaveBalances = await LeaveBalanceService.calculateLeaveBalance(
      employee.bankId || '',
      new Date().getFullYear()
    );

    const casualTotal = leaveBalances.casualTotal;
    const casualUsed = leaveBalances.casualUsed;
    const casualRemaining = leaveBalances.casualRemaining;
    logger.info(
      `[MY-PORTAL-BALANCE] bankId: ${employee.bankId}, total: ${casualTotal}, used: ${casualUsed}, remaining: ${casualRemaining}`
    );

    // 5. Fetch ALL office orders & bills and merge into authoritative portal duties
    const allOrdersAndBills = await db
      .select({
        id: officeOrders.id,
        orderRef: officeOrders.orderRef,
        orderDate: officeOrders.orderDate,
        category: officeOrders.category,
        dutiesJson: officeOrders.dutiesJson,
      })
      .from(officeOrders);

    const matchingOrdersAndBills = allOrdersAndBills.filter((o) =>
      parseOrderDutiesJson(o).some((d) => matchesPortalEmployeeEntry(d, targetEmployees))
    );

    const employeeDuties = mergePortalDutiesWithOrdersAndBills({
      primaryEmployeeId: employee.id,
      targets: targetEmployees,
      dbDuties: rawEmployeeDuties,
      officeOrders: matchingOrdersAndBills,
    });

    // 6. Aggregate monthly ledger from unified duties (DB + Office Orders + Bills)
    const monthlyLedger = computeMonthlyLedgerFromDuties(employeeDuties);

    // 7. Fetch eligible covering officers from same cell
    const coveringOfficers = await db
      .select({
        id: employees.id,
        name: employees.name,
        designation: employees.designation,
        bankId: employees.bankId,
      })
      .from(employees)
      .where(and(eq(employees.cellId, employee.cellId), sql`${employees.id} != ${employee.id}`));

    const userBills = matchingOrdersAndBills.filter((o) =>
      String(o.category || '').toUpperCase().startsWith('BILL_')
    );
    const userOfficeOrders = matchingOrdersAndBills.filter(
      (o) => !String(o.category || '').toUpperCase().startsWith('BILL_')
    );

    return NextResponse.json(
      {
        employee,
        duties: employeeDuties,
        leaves: employeeLeaves,
        leaveBalance: {
          total: casualTotal,
          used: casualUsed,
          remaining: casualRemaining,
        },
        monthlyLedger,
        coveringOfficers,
        bills: userBills,
        officeOrders: userOfficeOrders,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          Pragma: 'no-cache',
          Expires: '0',
        },
      }
    );
  } catch (error) {
    logger.error('My Portal GET Error:', error);
    return NextResponse.json({ error: 'database_error', message: 'ডাটাবেজ সার্ভার ত্রুটি!' }, { status: 500 });
  }
}
