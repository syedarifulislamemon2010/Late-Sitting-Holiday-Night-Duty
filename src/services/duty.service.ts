import { DutyRepository } from '@/repositories/duty.repository';
import { EmployeeRepository } from '@/repositories/employee.repository';
import { HolidayRepository } from '@/repositories/holiday.repository';
import { OfficeOrderRepository } from '@/repositories/officeOrder.repository';
import { db } from '@/lib/db';
import { trash, cells, employees, duties, leaveApplications } from '@/db/schema';
import { eq, inArray, and, or, isNull, gte, lte, SQL, like } from 'drizzle-orm';
import { logActivity } from '@/lib/audit';
import { AppError, AuthError, ConflictError } from '@/lib/errors';
import { dutiesBulkCreateSchema, dutyUpdateSchema } from '@/validations/duty.schema';
import { ALL_DEFAULT_HOLIDAYS } from '@/constants/holidays';
import {
  getClosingCandidateDatesWindow,
  getClosingDayLateSittingMessage,
  isBankClosingDay,
  isBankClosingDayAsync,
} from '@/lib/closing-day';

export interface UserSession {
  id: number;
  username: string;
  name: string;
  role: 'ADMIN' | 'USER' | 'EMPLOYEE';
  mobile: string | null;
  cells: { id: number; name: string }[];
}

export class DutyService {
  static calculateAllowances(type: string) {
    switch (type) {
      case 'LATE_SITTING':
        return { allowance1: 100, allowance2: 200, totalBill: 300 };
      case 'HOLIDAY':
        return { allowance1: 250, allowance2: 250, totalBill: 500 };
      case 'NIGHT_SHIFT':
        return { allowance1: 600, allowance2: 400, totalBill: 1000 };
      default:
        throw new AppError('invalid_duty_type', 400, 'invalid_duty_type');
    }
  }

  static async checkIsHoliday(dateStr: string): Promise<boolean> {
    const parts = dateStr.split('-').map(Number);
    const dateObj = parts.length === 3 && !parts.some(Number.isNaN)
      ? new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]))
      : new Date(dateStr);
    const dayOfWeek = dateObj.getUTCDay(); // 0 = Sunday, 5 = Friday, 6 = Saturday
    const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;

    if (dateStr === '2026-05-23' || dateStr === '2026-10-17') {
      return false;
    }

    const override = await HolidayRepository.findByDate(dateStr);
    if (override) {
      return !override.isWorkingDay;
    }

    if (ALL_DEFAULT_HOLIDAYS.some(h => h.date === dateStr)) {
      return true;
    }

    return isWeekend;
  }

  static async checkIsClosingDay(dateStr: string): Promise<boolean> {
    return isBankClosingDayAsync(dateStr, (candidate) => this.checkIsHoliday(candidate));
  }

  static async listDuties(
    currentUser: UserSession | null | undefined,
    filters: {
      cellId: string | null;
      startDate: string | null;
      endDate: string | null;
      orderRef: string | null;
      employeeId?: string | null;
      type?: string | null;
      page?: number | null;
      limit?: number | null;
    }
  ) {
    if (!currentUser) {
      throw new AuthError('অননুমোদিত এক্সেস। অনুগ্রহ করে লগইন করুন।', 401, 'unauthorized');
    }

    let userCellIds: number[] = [];
    let isUserRestricted = false;

    if (currentUser.role !== 'ADMIN') {
      isUserRestricted = true;
      userCellIds = currentUser.cells ? currentUser.cells.map((c: { id: number }) => c.id) : [];
    }

    const conditions: SQL[] = [];
    
    if (isUserRestricted) {
      if (filters.orderRef) {
        // Find the office order to see if the user has access to it
        const allowedNames = [...(currentUser?.cells || []).map((c: { name: string }) => c.name), 'All Cells', 'All My Cells', 'IT Department'];
        const order = await OfficeOrderRepository.findByOrderRef(filters.orderRef);
        if (order) {
          if (order.cellName && !allowedNames.includes(order.cellName)) {
            return []; // block access
          }
        }
      } else {
        // Apply cell restrictions for general duties list
        if (filters.cellId && filters.cellId !== 'all') {
          const targetId = parseInt(filters.cellId, 10);
          if (userCellIds.includes(targetId)) {
            conditions.push(eq(employeesCellIdHelper(), targetId));
          } else {
            conditions.push(eq(employeesCellIdHelper(), -1)); // block access
          }
        } else {
          if (userCellIds.length > 0) {
            conditions.push(inArray(employeesCellIdHelper(), userCellIds));
          } else {
            return []; // block access
          }
        }
      }
    } else {
      if (filters.cellId && filters.cellId !== 'all') {
        conditions.push(eq(employeesCellIdHelper(), parseInt(filters.cellId, 10)));
      }
    }

    if (filters.employeeId) {
      conditions.push(eq(duties.employeeId, parseInt(filters.employeeId, 10)));
    }
    if (filters.type) {
      conditions.push(eq(duties.type, filters.type as 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT'));
    }
    
    if (!filters.orderRef) {
      const dateConditions: SQL[] = [];
      if (filters.startDate) {
        dateConditions.push(gteDutiesDateHelper(filters.startDate));
      }
      if (filters.endDate) {
        dateConditions.push(lteDutiesDateHelper(filters.endDate));
      }

      if (dateConditions.length > 0) {
        const dateAnd = and(...dateConditions);
        if (dateAnd) {
          const dateOr = or(dateAnd, isNull(dutiesOrderRefHelper()));
          if (dateOr) {
            conditions.push(dateOr);
          }
        }
      }
    } else {
      // filtered by orderRef below
      const isBill = filters.orderRef.endsWith('/বিল');
      let likePattern = '';

      const parts = filters.orderRef.split('/');
      if (parts.length >= 3) {
        if (isBill) {
          const cleanParts = parts.slice(0, -1);
          cleanParts[2] = '%';
          likePattern = cleanParts.join('/');
        } else {
          parts[2] = '%';
          likePattern = parts.join('/') + '/বিল';
        }
      }

      const orConditions = [eq(dutiesOrderRefHelper(), filters.orderRef)];
      if (isBill) {
        orConditions.push(eq(dutiesOrderRefHelper(), filters.orderRef.replace(/\/বিল$/, '')));
      } else {
        orConditions.push(eq(dutiesOrderRefHelper(), filters.orderRef + '/বিল'));
      }

      if (likePattern) {
        orConditions.push(like(dutiesOrderRefHelper(), likePattern));
      }

      const orCond = or(...orConditions);
      if (orCond) {
        conditions.push(orCond);
      }
    }

    const finalConditions = conditions.length > 0 ? and(...conditions) : undefined;

    if (filters.page && filters.limit) {
      const page = Math.max(1, filters.page);
      const limit = Math.max(1, Math.min(500, filters.limit));
      const offset = (page - 1) * limit;

      const [total, dutiesList] = await Promise.all([
        DutyRepository.countAllWithDetails(finalConditions),
        DutyRepository.listAllWithDetails(finalConditions, { limit, offset })
      ]);

      const formatted = dutiesList.map(d => ({
        id: d.id,
        employeeId: d.employeeId,
        type: d.type,
        date: d.date,
        description: d.description,
        allowance1: d.allowance1,
        allowance2: d.allowance2,
        totalBill: d.totalBill,
        orderRef: d.orderRef,
        createdAt: d.createdAt,
        employee: {
          id: d.empId,
          name: d.empName,
          designation: d.empDesignation,
          bankId: d.empBankId,
          fileNo: d.empFileNo,
          mobile: d.empMobile,
          cellId: d.empCellId,
          createdAt: d.empCreatedAt,
          cell: {
            id: d.cellId,
            name: d.cellName,
            description: d.cellDescription,
            createdAt: d.cellCreatedAt
          }
        }
      }));

      return {
        data: formatted,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      };
    }

    const dutiesList = await DutyRepository.listAllWithDetails(finalConditions);

    return dutiesList.map(d => ({
      id: d.id,
      employeeId: d.employeeId,
      type: d.type,
      date: d.date,
      description: d.description,
      allowance1: d.allowance1,
      allowance2: d.allowance2,
      totalBill: d.totalBill,
      orderRef: d.orderRef,
      createdAt: d.createdAt,
      employee: {
        id: d.empId,
        name: d.empName,
        designation: d.empDesignation,
        bankId: d.empBankId,
        fileNo: d.empFileNo,
        mobile: d.empMobile,
        cellId: d.empCellId,
        createdAt: d.empCreatedAt,
        cell: {
          id: d.cellId,
          name: d.cellName,
          description: d.cellDescription,
          createdAt: d.cellCreatedAt
        }
      }
    }));
  }

  static async createDuties(currentUser: UserSession | null | undefined, body: unknown, headersInfo: { ipAddress: string, userAgent: string }) {
    if (!currentUser) {
      throw new AuthError('অনুমতি নেই।', 403, 'unauthorized');
    }

    const validated = dutiesBulkCreateSchema.parse(body);

    if (currentUser.role !== 'ADMIN') {
      let allowedCellIds = currentUser.cells.map((c: { id: number }) => c.id);
      if (allowedCellIds.includes(9)) {
        allowedCellIds = [];
      } else {
        allowedCellIds = Array.from(new Set([...allowedCellIds, 9]));
      }
      if (allowedCellIds.length > 0) {
        const uniqueEmployeeIds = Array.from(new Set(validated.assignments.map((a: { employeeId: number }) => a.employeeId)));
        const employeesToCheck = await db.select().from(employees)
          .where(inArray(employees.id, uniqueEmployeeIds));
        for (const emp of employeesToCheck) {
          if (!allowedCellIds.includes(emp.cellId)) {
            throw new AuthError('অন্য সেলের কর্মকর্তাকে ডিউটি দেয়ার অনুমতি নেই।', 403, 'forbidden');
          }
        }
      }
    }

    return db.transaction(async (tx) => {
      if (validated.originalOrderRef) {
        if (currentUser.role !== 'ADMIN') {
          const existingForOrder = await DutyRepository.findByOrderRef(validated.originalOrderRef, tx);
          const userCellIds = currentUser.cells?.map((c: { id: number }) => c.id) || [];
          for (const d of existingForOrder) {
            const dEmp = await EmployeeRepository.findById(d.employeeId);
            if (dEmp && !userCellIds.includes(dEmp.cellId)) {
              throw new AuthError('অন্য সেলের অফিস আদেশের ডিউটি পরিবর্তনের অনুমতি নেই।', 403, 'forbidden');
            }
          }
        }
        await DutyRepository.deleteDutiesByOrderRef(validated.originalOrderRef, tx);
      }
      if (validated.orderRef && validated.orderRef !== validated.originalOrderRef) {
        if (currentUser.role !== 'ADMIN') {
          const existingForOrder = await DutyRepository.findByOrderRef(validated.orderRef, tx);
          const userCellIds = currentUser.cells?.map((c: { id: number }) => c.id) || [];
          for (const d of existingForOrder) {
            const dEmp = await EmployeeRepository.findById(d.employeeId);
            if (dEmp && !userCellIds.includes(dEmp.cellId)) {
              throw new AuthError('অন্য সেলের অফিস আদেশের ডিউটি পরিবর্তনের অনুমতি নেই।', 403, 'forbidden');
            }
          }
        }
        await DutyRepository.deleteDutiesByOrderRef(validated.orderRef, tx);
      }

      const uniqueDates = Array.from(new Set(validated.assignments.map((a: { date: string }) => a.date)));
      const holidayQueryDates = Array.from(
        new Set([
          ...uniqueDates,
          ...uniqueDates.flatMap((d) => getClosingCandidateDatesWindow(d)),
        ])
      );
      const holidayOverrides = await HolidayRepository.findHolidaysByDates(holidayQueryDates);
      const holidayOverrideMap = new Map(holidayOverrides.map((h) => [h.date, h.isWorkingDay]));

      const checkIsHolidayLocal = (dateStr: string): boolean => {
        const [yr, mo, dy] = dateStr.split('-').map(Number);
        const dateObj = new Date(Date.UTC(yr, mo - 1, dy));
        const dayOfWeek = dateObj.getUTCDay();
        const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
        if (dateStr === '2026-05-23' || dateStr === '2026-10-17') {
          return false;
        }
        const isWorkingDay = holidayOverrideMap.get(dateStr);
        if (isWorkingDay !== undefined) {
          return !isWorkingDay;
        }
        if (ALL_DEFAULT_HOLIDAYS.some(h => h.date === dateStr)) {
          return true;
        }
        return isWeekend;
      };

      const checkIsClosingDayLocal = (dateStr: string): boolean =>
        isBankClosingDay(dateStr, checkIsHolidayLocal);

      const uniqueEmployeeIds = Array.from(new Set(validated.assignments.map((a: { employeeId: number }) => a.employeeId)));
      const allExistingDutiesFromDb = await DutyRepository.findExistingDuties(uniqueEmployeeIds, uniqueDates);
      
      const dutiesToDeleteSet = new Set(validated.dutiesToDelete || []);
      const isUpdateMode = validated.dutiesToDelete !== undefined;
      
      if (isUpdateMode || validated.overwriteConflicts) {
        for (const assignment of validated.assignments) {
          const conflicts = allExistingDutiesFromDb.filter(d =>
            d.employeeId === assignment.employeeId &&
            d.date === assignment.date
          );
          conflicts.forEach(c => dutiesToDeleteSet.add(c.id));
        }
      }

      const allExistingDuties = allExistingDutiesFromDb.filter(d => !dutiesToDeleteSet.has(d.id));

      const employeesList = await db.select().from(employees).where(inArray(employees.id, uniqueEmployeeIds));
      const employeeMap = new Map(employeesList.map(e => [e.id, e]));

      const employeeBankIds = employeesList.map(e => e.bankId).filter((bid): bid is string => Boolean(bid));
      let leaves: (typeof leaveApplications.$inferSelect)[] = [];
      if (employeeBankIds.length > 0) {
        leaves = await db.select().from(leaveApplications).where(inArray(leaveApplications.bankId, employeeBankIds));
      }

      const duplicateConflicts: string[] = [];
      const duplicateDates: string[] = [];
      let conflictingEmployeeName = '';
      const seenBatchKeys = new Set<string>();
      for (const assignment of validated.assignments) {
        const batchKey = `${assignment.employeeId}:${assignment.date}:${assignment.type}`;
        if (seenBatchKeys.has(batchKey)) {
          const emp = employeeMap.get(assignment.employeeId);
          const empName = emp ? emp.name : 'কর্মকর্তা';
          const dutyTypeBn = assignment.type === 'LATE_SITTING' ? 'লেট সিটিং' : assignment.type === 'HOLIDAY' ? 'হলিডে' : 'নাইট শিফট';
          const formattedDate = assignment.date.split('-').reverse().join('-');
          duplicateConflicts.push(`${empName} (${formattedDate} - ${dutyTypeBn})`);
          duplicateDates.push(assignment.date);
          conflictingEmployeeName = empName;
          continue;
        }
        seenBatchKeys.add(batchKey);

        const duplicate = allExistingDuties.find(d => 
          d.employeeId === assignment.employeeId && 
          d.date === assignment.date && 
          d.type === assignment.type
        );
        if (duplicate) {
          const emp = employeeMap.get(assignment.employeeId);
          const empName = emp ? emp.name : 'কর্মকর্তা';
          conflictingEmployeeName = empName;
          const dutyTypeBn = assignment.type === 'LATE_SITTING' ? 'লেট সিটিং' : assignment.type === 'HOLIDAY' ? 'হলিডে' : 'নাইট শিফট';
          const formattedDate = assignment.date.split('-').reverse().join('-');
          duplicateConflicts.push(`${empName} (${formattedDate} - ${dutyTypeBn})`);
          duplicateDates.push(assignment.date);
        }
      }
      if (duplicateConflicts.length > 0) {
        const uniqueConflicts = Array.from(new Set(duplicateConflicts));
        throw new ConflictError(`এই তারিখের মধ্যে কোনো কোনো কর্মকর্তার জন্য ইতিমধ্যে অন্য ডিউটি বা লেট সিটিং বরাদ্দ আছে। ডুপ্লিকেট এন্ট্রি করা সম্ভব নয়।\n\nবিস্তারিত:\n` + uniqueConflicts.map(c => `- ${c}`).join('\n'), {
          conflictType: 'DUTY_DUPLICATE',
          employeeName: conflictingEmployeeName,
          dates: duplicateDates
        });
      }

      const dutiesToInsert: {
        employeeId: number;
        type: 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT';
        date: string;
        description: string | null;
        allowance1: number;
        allowance2: number;
        totalBill: number;
        orderRef: string | null;
      }[] = [];

      for (const assignment of validated.assignments) {
        const emp = employeeMap.get(assignment.employeeId);
        const isHoliday = checkIsHolidayLocal(assignment.date);

        if (assignment.type === 'LATE_SITTING' && isHoliday) {
          throw new AppError('ছুটির দিন বা সাপ্তাহিক ছুটির দিনে লেট সিটিং ডিউটি এন্ট্রি করা যাবে না।', 400, 'late_sitting_on_holiday');
        }

        if (assignment.type === 'LATE_SITTING' && checkIsClosingDayLocal(assignment.date)) {
          throw new AppError(
            getClosingDayLateSittingMessage(assignment.date),
            400,
            'late_sitting_on_closing_day'
          );
        }

        if (assignment.type === 'HOLIDAY' && !isHoliday) {
          throw new AppError('সাধারণ কার্যদিবসে হলিডে ডিউটি এন্ট্রি করা যাবে না।', 400, 'holiday_duty_on_working_day');
        }

        if (assignment.type === 'LATE_SITTING' || assignment.type === 'NIGHT_SHIFT') {
          const conflictingType = assignment.type === 'LATE_SITTING' ? 'NIGHT_SHIFT' : 'LATE_SITTING';
          const dbConflict = allExistingDuties.some(d =>
            d.employeeId === assignment.employeeId &&
            d.date === assignment.date &&
            d.type === conflictingType
          );
          const batchConflict = dutiesToInsert.some(d =>
            d.employeeId === assignment.employeeId &&
            d.date === assignment.date &&
            d.type === conflictingType
          );
          if (dbConflict || batchConflict) {
            throw new ConflictError('একই তারিখে লেট সিটিং এবং নাইট শিফট ডিউটি একসাথে বরাদ্দ করা যাবে না।', {
              conflictType: 'DUTY_DUPLICATE',
              employeeName: emp ? emp.name : undefined,
              dates: [assignment.date]
            });
          }
        }
        if (emp && emp.bankId) {
          const overlappingLeave = leaves.find(l => 
            l.bankId === emp.bankId && 
            l.startDate <= assignment.date && 
            l.endDate >= assignment.date
          );
          if (overlappingLeave) {
            throw new ConflictError('leave_conflict', {
              conflictType: 'LEAVE_OVERLAP',
              employeeName: emp.name,
              dates: [assignment.date],
              existingLeaveStart: overlappingLeave.startDate,
              existingLeaveEnd: overlappingLeave.endDate
            });
          }
        }

        const { allowance1, allowance2, totalBill } = this.calculateAllowances(assignment.type);

        dutiesToInsert.push({
          employeeId: assignment.employeeId,
          type: assignment.type,
          date: assignment.date,
          description: assignment.description || null,
          allowance1,
          allowance2,
          totalBill,
          orderRef: validated.orderRef || null
        });
      }

      if (dutiesToDeleteSet.size > 0) {
        for (const dutyId of dutiesToDeleteSet) {
          const dutyRecord = await DutyRepository.findById(dutyId);
          if (dutyRecord) {
            const emp = await EmployeeRepository.findById(dutyRecord.employeeId);
            const duty = { ...dutyRecord, employee: emp };
            const typeMapBangla: Record<string, string> = {
              'LATE_SITTING': 'লেট সিটিং',
              'HOLIDAY': 'ছুটির দিন',
              'NIGHT_SHIFT': 'নাইট শিফট'
            };
            const deletedBy = currentUser ? currentUser.username : null;
            await tx.insert(trash).values({
              entityType: 'DUTY',
              entityId: dutyId,
              name: `${duty.employee?.name || 'Unknown'} - ${typeMapBangla[duty.type] || duty.type} (${duty.date})`,
              data: JSON.stringify(duty),
              deletedBy
            });
            await DutyRepository.delete(dutyId, tx);
          }
        }
      }

      const inserted = await DutyRepository.createBulk(dutiesToInsert, tx);

      const firstDuty = inserted[0];
      if (firstDuty) {
        const emp = await EmployeeRepository.findById(firstDuty.employeeId);
        const activityDetails = `${currentUser.name} (@${currentUser.username}) ${validated.orderRef ? `নতুন অফিস আদেশ/বিল মেমো সংরক্ষণ` : `নতুন ডিউটি অ্যাসাইনমেন্ট`} করেছেন (${firstDuty.date}, কর্মকর্তা: ${emp?.name || 'Unknown'})।`;
        await logActivity({
          username: currentUser.username,
          action: 'CREATE',
          entityType: 'DUTY',
          entityId: String(firstDuty.id),
          ipAddress: headersInfo.ipAddress,
          userAgent: headersInfo.userAgent,
          details: activityDetails
        });
      }

      return inserted;
    });
  }

  static async updateDuty(currentUser: UserSession | null | undefined, id: number, body: unknown, headersInfo: { ipAddress: string, userAgent: string }) {
    if (!currentUser) {
      throw new AuthError('অনুমতি নেই।', 403, 'unauthorized');
    }

    const validated = dutyUpdateSchema.parse(body);

    const currentDuty = await DutyRepository.findById(id);
    if (!currentDuty) {
      throw new AppError('duty_not_found', 404, 'duty_not_found');
    }

    const emp = await EmployeeRepository.findById(currentDuty.employeeId);
    const targetEmployeeId = validated.employeeId || currentDuty.employeeId;
    const targetEmp = await EmployeeRepository.findById(targetEmployeeId);
    if (!targetEmp) {
      throw new AppError('employee_not_found', 404, 'employee_not_found');
    }

    if (currentUser.role !== 'ADMIN') {
      const userCellIds = currentUser.cells.map((c: { id: number }) => c.id);
      if (!emp || !userCellIds.includes(emp.cellId)) {
        throw new AuthError('অন্য সেলের কর্মকর্তা আপডেট করার অনুমতি নেই।', 403, 'forbidden');
      }
      if (!userCellIds.includes(targetEmp.cellId)) {
        throw new AuthError('অন্য সেলের কর্মকর্তা আপডেট করার অনুমতি নেই।', 403, 'forbidden');
      }
    }

    const targetType = (validated.type || currentDuty.type) as 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT';
    const targetDate = validated.date || currentDuty.date;

    const isHoliday = await this.checkIsHoliday(targetDate);
    if (targetType === 'LATE_SITTING' && isHoliday) {
      throw new AppError('late_sitting_on_holiday', 400, 'late_sitting_on_holiday');
    }
    if (targetType === 'LATE_SITTING' && (await this.checkIsClosingDay(targetDate))) {
      throw new AppError(getClosingDayLateSittingMessage(targetDate), 400, 'late_sitting_on_closing_day');
    }
    if (targetType === 'HOLIDAY' && !isHoliday) {
      throw new AppError('holiday_duty_on_working_day', 400, 'holiday_duty_on_working_day');
    }

    if (targetEmp && targetEmp.bankId) {
      const leaves = await db.select().from(leaveApplications).where(eq(leaveApplications.bankId, targetEmp.bankId));
      const overlappingLeave = leaves.find(l => 
        l.startDate <= targetDate && 
        l.endDate >= targetDate
      );
      if (overlappingLeave) {
        throw new ConflictError('leave_conflict', {
          conflictType: 'LEAVE_OVERLAP',
          employeeName: targetEmp.name,
          dates: [targetDate],
          existingLeaveStart: overlappingLeave.startDate,
          existingLeaveEnd: overlappingLeave.endDate
        });
      }
    }

    if (targetType === 'LATE_SITTING' || targetType === 'NIGHT_SHIFT') {
      const conflictingType = targetType === 'LATE_SITTING' ? 'NIGHT_SHIFT' : 'LATE_SITTING';
      const conflictList = await DutyRepository.findDuplicateDutyForEmployee(targetEmployeeId, targetDate, id);
      const hasConflict = conflictList.some(d => d.type === conflictingType);
      if (hasConflict) {
        throw new ConflictError('late_sitting_night_shift_conflict', {
          conflictType: 'DUTY_DUPLICATE',
          employeeName: targetEmp ? targetEmp.name : undefined,
          dates: [targetDate]
        });
      }
    }

    const duplicateList = await DutyRepository.findDuplicateDutyForEmployee(targetEmployeeId, targetDate, id);
    const duplicate = duplicateList.find(d => d.type === targetType);
    if (duplicate) {
      const empName = targetEmp ? targetEmp.name : 'কর্মকর্তা';
      const dutyTypeBn = targetType === 'LATE_SITTING' ? 'লেট সিটিং' : targetType === 'HOLIDAY' ? 'হলিডে' : 'নাইট শিফট';
      const formattedDate = targetDate.split('-').reverse().join('-');
      throw new ConflictError(`উক্ত কর্মকর্তার জন্য ইতিমধ্যে এই তারিখে ডিউটি বরাদ্দ রয়েছে। ডুপ্লিকেট এন্ট্রি করা সম্ভব নয়।\n\nবিস্তারিত:\n- ${empName} (${formattedDate} - ${dutyTypeBn})`, {
        conflictType: 'DUTY_DUPLICATE',
        employeeName: empName,
        dates: [targetDate]
      });
    }

    const { allowance1, allowance2, totalBill } = this.calculateAllowances(targetType);

    const updatedDuty = await DutyRepository.update(id, {
      employeeId: targetEmployeeId,
      type: targetType,
      date: targetDate,
      description: validated.description !== undefined ? (validated.description || null) : currentDuty.description,
      allowance1,
      allowance2,
      totalBill
    });

    const updatedEmp = await EmployeeRepository.findById(updatedDuty.employeeId);
    const cell = updatedEmp ? (await db.select().from(cells).where(eq(cells.id, updatedEmp.cellId)))[0] : null;

    const updated = {
      ...updatedDuty,
      employee: {
        ...updatedEmp,
        cell
      }
    };

    const typeMapBangla: Record<string, string> = {
      'LATE_SITTING': 'লেট সিটিং',
      'HOLIDAY': 'ছুটির দিন',
      'NIGHT_SHIFT': 'নাইট শিফট'
    };

    await logActivity({
      username: currentUser.username,
      action: 'UPDATE',
      entityType: 'DUTY',
      entityId: String(updated.id),
      ipAddress: headersInfo.ipAddress,
      userAgent: headersInfo.userAgent,
      details: `${currentUser.name} (@${currentUser.username}) কর্মকর্তা "${updated.employee.name}" এর ডিউটি অ্যাসাইনমেন্ট সংশোধন করেছেন (${updated.date}, টাইপ: ${typeMapBangla[updated.type] || updated.type})।`
    });

    return updated;
  }




  static async deleteDuty(currentUser: UserSession | null | undefined, id: number) {
    if (!currentUser) {
      throw new AuthError('অনুমতি নেই।', 403, 'unauthorized');
    }

    const dutyRecord = await DutyRepository.findById(id);
    if (!dutyRecord) {
      throw new AppError('duty_not_found', 404, 'duty_not_found');
    }

    const emp = await EmployeeRepository.findById(dutyRecord.employeeId);
    if (currentUser.role !== 'ADMIN') {
      const userCellIds = currentUser.cells?.map((c: { id: number }) => c.id) || [];
      if (!emp || !userCellIds.includes(emp.cellId)) {
        throw new AuthError('অন্য সেলের কর্মকর্তার ডিউটি মুছে ফেলার অনুমতি নেই।', 403, 'forbidden');
      }
    }

    const duty = {
      ...dutyRecord,
      employee: emp
    };

    const typeMapBangla: Record<string, string> = {
      'LATE_SITTING': 'লেট সিটিং',
      'HOLIDAY': 'ছুটির দিন',
      'NIGHT_SHIFT': 'নাইট শিফট'
    };

    const deletedBy = currentUser ? currentUser.username : null;

    await db.transaction(async (tx) => {
      await tx.insert(trash).values({
        entityType: 'DUTY',
        entityId: id,
        name: `${duty.employee?.name || 'Unknown'} - ${typeMapBangla[duty.type] || duty.type} (${duty.date})`,
        data: JSON.stringify(duty),
        deletedBy
      });

      await DutyRepository.delete(id, tx);
    });

    return { success: true };
  }
}

// Helper query function wrappers for dynamic import resolution
function employeesCellIdHelper() {
  return employees.cellId;
}
function dutiesOrderRefHelper() {
  return duties.orderRef;
}
function gteDutiesDateHelper(val: string) {
  return gte(duties.date, val);
}
function lteDutiesDateHelper(val: string) {
  return lte(duties.date, val);
}
