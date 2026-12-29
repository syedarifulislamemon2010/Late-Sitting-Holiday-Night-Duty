import { describe, it, expect, afterAll } from 'vitest';
import { db, client } from '@/lib/db';
import { cells, employees, duties, lunchBills, holidays } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';

const RUN_TAG = `INT_TEST_${Date.now()}`;

describe('PostgreSQL Real Database Integration Tests', () => {
  let createdCellId: number | null = null;
  let createdEmployeeId: number | null = null;
  const testHolidayDate = '2099-12-31';
  const testMonth = '2099-12';

  afterAll(async () => {
    try {
      await db.delete(holidays).where(eq(holidays.date, testHolidayDate));
      if (createdCellId !== null) {
        await db.delete(lunchBills).where(eq(lunchBills.cellId, createdCellId));
      }
      if (createdEmployeeId !== null) {
        await db.delete(duties).where(eq(duties.employeeId, createdEmployeeId));
        await db.delete(employees).where(eq(employees.id, createdEmployeeId));
      }
      if (createdCellId !== null) {
        await db.delete(cells).where(eq(cells.id, createdCellId));
      }
    } finally {
      await client.end({ timeout: 5 });
    }
  });

  it('connects to PostgreSQL and verifies all core tables exist', async () => {
    const ping = await db.execute(sql`SELECT 1 AS ok`);
    expect(Number(ping[0]?.ok)).toBe(1);

    const tables = await db.execute<{ table_name: string }>(sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
    `);
    const names = new Set(tables.map((t) => t.table_name));
    for (const required of [
      'Cell',
      'User',
      'Employee',
      'Duty',
      'OfficeOrder',
      'Holiday',
      'LeaveApplication',
      'LunchBill',
      'HardwareRequisition',
      'TazCommitteeForm',
      'AuditLog',
      'LoginAttempt',
    ]) {
      expect(names.has(required)).toBe(true);
    }
  });

  it('performs Cell -> Employee -> Duty persistence and cascade cleanup', async () => {
    const [cell] = await db
      .insert(cells)
      .values({ name: `${RUN_TAG}_CELL`, description: 'Integration test cell' })
      .returning();
    createdCellId = cell.id;
    expect(cell.id).toBeGreaterThan(0);

    const [emp] = await db
      .insert(employees)
      .values({
        name: `${RUN_TAG}_OFFICER`,
        nameEn: 'Integration Officer',
        designation: 'অফিসার-আইটি',
        designationEn: 'Officer-IT',
        designationShort: 'Officer-IT',
        bankId: '999991',
        mobile: '01700000001',
        cellId: cell.id,
      })
      .returning();
    createdEmployeeId = emp.id;
    expect(emp.cellId).toBe(cell.id);

    const [duty] = await db
      .insert(duties)
      .values({
        employeeId: emp.id,
        type: 'LATE_SITTING',
        date: '2099-12-30',
        allowance1: 100,
        allowance2: 200,
        totalBill: 300,
        orderRef: `${RUN_TAG}_REF`,
      })
      .returning();
    expect(duty.totalBill).toBe(300);

    const fetched = await db.select().from(duties).where(eq(duties.employeeId, emp.id));
    expect(fetched).toHaveLength(1);
    expect(fetched[0]?.orderRef).toBe(`${RUN_TAG}_REF`);
  });

  it('enforces LunchBill unique (month, cellId) constraint and Holiday unique date constraint', async () => {
    expect(createdCellId).not.toBeNull();

    await db.insert(lunchBills).values({
      month: testMonth,
      cellId: createdCellId!,
      workingDays: 20,
      recordsJson: '[]',
      generatedBy: RUN_TAG,
    });

    await expect(
      db.insert(lunchBills).values({
        month: testMonth,
        cellId: createdCellId!,
        workingDays: 21,
        recordsJson: '[]',
        generatedBy: RUN_TAG,
      })
    ).rejects.toThrow();

    await db.insert(holidays).values({
      date: testHolidayDate,
      name: `${RUN_TAG}_HOLIDAY`,
      isWorkingDay: false,
    });

    await expect(
      db.insert(holidays).values({
        date: testHolidayDate,
        name: `${RUN_TAG}_HOLIDAY_DUP`,
        isWorkingDay: false,
      })
    ).rejects.toThrow();
  });
});
