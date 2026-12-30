import { pgTable, serial, text, integer, numeric, boolean, timestamp, uniqueIndex, index, primaryKey } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ==========================================
// 1. CELL MODEL
// ==========================================
export const cells = pgTable('Cell', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description'),
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
});

// ==========================================
// 2. USER MODEL
// ==========================================
export const users = pgTable('User', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  password: text('password').notNull(),
  name: text('name').notNull(),
  nameEn: text('nameEn'),
  role: text('role').default('USER').notNull(), // 'ADMIN' or 'USER'
  mobile: text('mobile'),
  cellDuties: text('cellDuties'),
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
});

// ==========================================
// IMPLICIT MANY-TO-MANY RELATION TABLE FOR USER-CELL
// Prisma uses '_UserCells' with 'A' (Cell id) and 'B' (User id)
// Cell (C) comes first alphabetically, User (U) comes second.
// ==========================================
export const userCells = pgTable('_UserCells', {
  A: integer('A').notNull().references(() => cells.id, { onDelete: 'cascade' }),
  B: integer('B').notNull().references(() => users.id, { onDelete: 'cascade' }),
}, (table) => {
  return {
    pk: primaryKey({ columns: [table.A, table.B] }),
    idxA: index('_UserCells_AB_unique').on(table.A, table.B),
    idxB: index('_UserCells_B_index').on(table.B),
  };
});

// ==========================================
// 3. EMPLOYEE MODEL
// ==========================================
export const employees = pgTable('Employee', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  nameEn: text('nameEn'),
  designation: text('designation').notNull(),
  designationEn: text('designationEn'),
  designationShort: text('designationShort'),
  bankId: text('bankId'),
  fileNo: text('fileNo'),
  fileNoBn: text('fileNoBn'),
  mobile: text('mobile'),
  cellId: integer('cellId').notNull().references(() => cells.id, { onDelete: 'restrict' }),
  userId: integer('userId').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
}, (table) => {
  return {
    cellIdIdx: index('Employee_cellId_idx').on(table.cellId),
    bankIdIdx: index('Employee_bankId_idx').on(table.bankId),
    userIdIdx: index('Employee_userId_idx').on(table.userId),
  };
});

// ==========================================
// 4. DUTY MODEL
// ==========================================
export const duties = pgTable('Duty', {
  id: serial('id').primaryKey(),
  employeeId: integer('employeeId').notNull().references(() => employees.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // LATE_SITTING, HOLIDAY, NIGHT_SHIFT
  date: text('date').notNull(), // YYYY-MM-DD
  description: text('description'),
  allowance1: numeric('allowance1', { precision: 12, scale: 2, mode: 'number' }).notNull(),
  allowance2: numeric('allowance2', { precision: 12, scale: 2, mode: 'number' }).notNull(),
  totalBill: numeric('totalBill', { precision: 12, scale: 2, mode: 'number' }).notNull(),
  orderRef: text('orderRef'),
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
}, (table) => {
  return {
    orderRefIdx: index('Duty_orderRef_idx').on(table.orderRef),
    employeeIdIdx: index('Duty_employeeId_idx').on(table.employeeId),
    dateIdx: index('Duty_date_idx').on(table.date),
    typeIdx: index('Duty_type_idx').on(table.type),
    empDateIdx: index('idx_duties_emp_date').on(table.employeeId, table.date),
    dateTypeIdx: index('idx_duties_date_type').on(table.date, table.type),
    empTypeDateIdx: index('idx_duties_emp_type_date').on(table.employeeId, table.type, table.date),
  };
});

// ==========================================
// 5. DOCUMENT MODEL
// ==========================================
export const documents = pgTable('Document', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  filePath: text('filePath').notNull(),
  fileSize: integer('fileSize').notNull(),
  uploadedAt: timestamp('uploadedAt', { mode: 'date' }).defaultNow().notNull(),
});

// ==========================================
// 6. OFFICE ORDER MODEL
// ==========================================
export const officeOrders = pgTable('OfficeOrder', {
  id: serial('id').primaryKey(),
  orderRef: text('orderRef').notNull().unique(),
  orderDate: text('orderDate').notNull(),
  category: text('category').notNull(),
  employeeName: text('employeeName').notNull(),
  cellName: text('cellName'),
  dutiesJson: text('dutiesJson').notNull(),
  contentJson: text('contentJson'),
  status: text('status').default('Printed').notNull(),
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
}, (table) => {
  return {
    orderRefIdx: index('OfficeOrder_orderRef_idx').on(table.orderRef),
  };
});

// ==========================================
// 7. HOLIDAY MODEL
// ==========================================
export const holidays = pgTable('Holiday', {
  id: serial('id').primaryKey(),
  date: text('date').notNull().unique(), // YYYY-MM-DD
  name: text('name').notNull(),
  isWorkingDay: boolean('isWorkingDay').default(false).notNull(),
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
});

// ==========================================
// 8. EXECUTIVE MODEL
// ==========================================
export const executives = pgTable('Executive', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  designation: text('designation').notNull(), // মহাব্যবস্থাপক (জিএম), উপ-মহাব্যবস্থাপক (ডিজিএম), সহকারী মহাব্যবস্থাপক (এজিএম)
  phone: text('phone'),
  email: text('email'),
  bankId: text('bankId'),
  fileNo: text('fileNo'),
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
});

// ==========================================
// 9. TRASH MODEL
// ==========================================
export const trash = pgTable('Trash', {
  id: serial('id').primaryKey(),
  entityType: text('entityType').notNull(), // EMPLOYEE, CELL, DUTY, EXECUTIVE, DOCUMENT
  entityId: integer('entityId').notNull(),
  name: text('name').notNull(),
  data: text('data').notNull(), // Serialized JSON
  deletedBy: text('deletedBy'),
  deletedAt: timestamp('deletedAt', { mode: 'date' }).defaultNow().notNull(),
});

// ==========================================
// 10. LEAVE APPLICATION MODEL
// ==========================================
export const leaveApplications = pgTable('LeaveApplication', {
  id: serial('id').primaryKey(),
  leaveType: text('leaveType').notNull(), // "CASUAL", "POST_FACTO", "STATION_LEAVE"
  startDate: text('startDate').notNull(), // YYYY-MM-DD
  endDate: text('endDate').notNull(), // YYYY-MM-DD
  applicationDate: text('applicationDate').notNull(), // YYYY-MM-DD
  applicantName: text('applicantName').notNull(),
  designation: text('designation').notNull(),
  bankId: text('bankId').notNull(),
  fileNo: text('fileNo'),
  cellName: text('cellName').notNull(),
  leaveLocation: text('leaveLocation').notNull(),
  mobileNo: text('mobileNo').notNull(),
  selectedDistrict: text('selectedDistrict'),
  delegateId: text('delegateId'),
  casualTotal: integer('casualTotal').notNull(),
  casualUsed: integer('casualUsed').notNull(),
  ordinaryTotal: integer('ordinaryTotal').notNull(),
  ordinaryUsed: integer('ordinaryUsed').notNull(),
  specialTotal: integer('specialTotal').notNull(),
  specialUsed: integer('specialUsed').notNull(),
  userId: integer('userId').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
}, (table) => {
  return {
    userIdIdx: index('LeaveApplication_userId_idx').on(table.userId),
    startDateIdx: index('LeaveApplication_startDate_idx').on(table.startDate),
    endDateIdx: index('LeaveApplication_endDate_idx').on(table.endDate),
    bankIdIdx: index('LeaveApplication_bankId_idx').on(table.bankId),
  };
});

// ==========================================
// 11. LUNCH BILL MODEL
// ==========================================
export const lunchBills = pgTable('LunchBill', {
  id: serial('id').primaryKey(),
  month: text('month').notNull(), // YYYY-MM
  cellId: integer('cellId').notNull().references(() => cells.id, { onDelete: 'cascade' }),
  workingDays: integer('workingDays').notNull(),
  recordsJson: text('recordsJson').notNull(),
  generatedBy: text('generatedBy').notNull(),
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updatedAt', { mode: 'date' }).defaultNow().notNull(),
}, (table) => {
  return {
    monthCellIdUnique: uniqueIndex('LunchBill_month_cellId_key').on(table.month, table.cellId),
    cellMonthIdx: index('idx_lunch_bills_cell_month').on(table.cellId, table.month),
  };
});


// ==========================================
// 12. MANUAL DOCUMENT MODEL
// ==========================================
export const manualDocuments = pgTable('ManualDocument', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  filePath: text('filePath').notNull(),
  fileSize: integer('fileSize').notNull(),
  fileType: text('fileType').notNull(), // 'pdf', 'docx', 'xlsx', 'png', etc.
  uploadedBy: text('uploadedBy'),
  isVisibleToUsers: boolean('isVisibleToUsers').default(false).notNull(),
  uploadedAt: timestamp('uploadedAt', { mode: 'date' }).defaultNow().notNull(),
});

// ==========================================
// 13. AUDIT LOG MODEL
// ==========================================
export const auditLogs = pgTable('AuditLog', {
  id: serial('id').primaryKey(),
  username: text('username').notNull(),
  action: text('action').notNull(),
  entityType: text('entityType'),
  entityId: text('entityId'),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  details: text('details').notNull(),
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
}, (table) => {
  return {
    usernameIdx: index('AuditLog_username_idx').on(table.username),
    createdAtIdx: index('AuditLog_createdAt_idx').on(table.createdAt),
  };
});


// ==========================================
// 14. HARDWARE REQUISITION MODEL
// ==========================================
export const hardwareRequisitions = pgTable('HardwareRequisition', {
  id: serial('id').primaryKey(),
  requesterUserId: integer('requesterUserId').notNull().references(() => users.id, { onDelete: 'cascade' }),
  cellName: text('cellName').notNull(),
  hardwareType: text('hardwareType').notNull(), // 'UPS'
  upsAction: text('upsAction'), // 'REPAIR' | 'NEW_SUPPLY'
  subjectLine: text('subjectLine').notNull(),
  requisitionDate: text('requisitionDate').notNull(), // YYYY-MM-DD
  mode: text('mode').notNull(), // 'INDIVIDUAL' | 'MULTIPLE'
  status: text('status').default('Submitted').notNull(),
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updatedAt', { mode: 'date' }).defaultNow().notNull(),
});

export const hardwareRequisitionItems = pgTable('HardwareRequisitionItem', {
  id: serial('id').primaryKey(),
  requisitionId: integer('requisitionId').notNull().references(() => hardwareRequisitions.id, { onDelete: 'cascade' }),
  serialNo: text('serialNo').notNull(), // e.g. "০১", "০২"
  officerUserId: integer('officerUserId').references(() => users.id, { onDelete: 'set null' }),
  officerNameSnapshot: text('officerNameSnapshot').notNull(),
  officerDesignationSnapshot: text('officerDesignationSnapshot').notNull(),
  hardwareLabel: text('hardwareLabel').notNull(), // e.g. "ইউপিএস মেরামত"
});


// ==========================================
// DRIZZLE RELATIONSHIPS
// ==========================================

export const cellsRelations = relations(cells, ({ many }) => ({
  employees: many(employees),
  lunchBills: many(lunchBills),
  userCells: many(userCells),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  leaveApplications: many(leaveApplications),
  tazCommitteeForms: many(tazCommitteeForms),
  userCells: many(userCells),
  employee: one(employees),
}));

export const userCellsRelations = relations(userCells, ({ one }) => ({
  cell: one(cells, { fields: [userCells.A], references: [cells.id] }),
  user: one(users, { fields: [userCells.B], references: [users.id] }),
}));

export const employeesRelations = relations(employees, ({ one, many }) => ({
  cell: one(cells, { fields: [employees.cellId], references: [cells.id] }),
  user: one(users, { fields: [employees.userId], references: [users.id] }),
  duties: many(duties),
}));

export const dutiesRelations = relations(duties, ({ one }) => ({
  employee: one(employees, { fields: [duties.employeeId], references: [employees.id] }),
}));

export const leaveApplicationsRelations = relations(leaveApplications, ({ one }) => ({
  user: one(users, { fields: [leaveApplications.userId], references: [users.id] }),
}));

export const lunchBillsRelations = relations(lunchBills, ({ one }) => ({
  cell: one(cells, { fields: [lunchBills.cellId], references: [cells.id] }),
}));

export const hardwareRequisitionsRelations = relations(hardwareRequisitions, ({ one, many }) => ({
  requester: one(users, { fields: [hardwareRequisitions.requesterUserId], references: [users.id] }),
  items: many(hardwareRequisitionItems),
}));

export const hardwareRequisitionItemsRelations = relations(hardwareRequisitionItems, ({ one }) => ({
  requisition: one(hardwareRequisitions, { fields: [hardwareRequisitionItems.requisitionId], references: [hardwareRequisitions.id] }),
  officer: one(users, { fields: [hardwareRequisitionItems.officerUserId], references: [users.id] }),
}));

// ==========================================
// 15. TAZ COMMITTEE FORM MODEL
// ==========================================
export const tazCommitteeForms = pgTable('TazCommitteeForm', {
  id: serial('id').primaryKey(),
  requesterUserId: integer('requesterUserId').notNull().references(() => users.id, { onDelete: 'cascade' }),
  formDate: text('formDate').notNull(), // YYYY-MM-DD
  ref: text('ref'),
  pacsId: text('pacsId'),
  title: text('title'),
  purpose: text('purpose'),
  applicationName: text('applicationName'),
  routineDetails: text('routineDetails'),
  subroutineDetails: text('subroutineDetails'),
  versionInfo: text('versionInfo'),
  needBackendAccess: text('needBackendAccess').default('No').notNull(),
  needCoreFtpAccess: text('needCoreFtpAccess').default('No').notNull(),
  needBrowserAccess: text('needBrowserAccess').default('No').notNull(),
  browserPortChange: text('browserPortChange').default('No').notNull(),
  duringTxHour: text('duringTxHour').default('No').notNull(),
  numTeamMembers: integer('numTeamMembers').default(1).notNull(),
  approxScheduleStart: text('approxScheduleStart'),
  approxScheduleEnd: text('approxScheduleEnd'),
  execScheduleStart: text('execScheduleStart'),
  execScheduleEnd: text('execScheduleEnd'),
  impact: text('impact'),
  requesterName: text('requesterName'),
  requesterDesignation: text('requesterDesignation'),
  requesterOrganization: text('requesterOrganization'),
  implementersJson: text('implementersJson').notNull(), // JSON string representing array of { name, designation, organization }
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updatedAt', { mode: 'date' }).defaultNow().notNull(),
}, (table) => {
  return {
    requesterUserIdIdx: index('TazCommitteeForm_requesterUserId_idx').on(table.requesterUserId),
    formDateIdx: index('TazCommitteeForm_formDate_idx').on(table.formDate),
  };
});

export const tazCommitteeFormsRelations = relations(tazCommitteeForms, ({ one }) => ({
  requester: one(users, { fields: [tazCommitteeForms.requesterUserId], references: [users.id] }),
}));

// ==========================================
// 16. LOGIN ATTEMPT MODEL (Brute-Force Lockout)
// ==========================================
export const loginAttempts = pgTable('LoginAttempt', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  username: text('username').notNull(),
  ipAddress: text('ipAddress').notNull(),
  count: integer('count').default(1).notNull(),
  lockedUntil: timestamp('lockedUntil', { mode: 'date' }),
  updatedAt: timestamp('updatedAt', { mode: 'date' }).defaultNow().notNull(),
}, (table) => {
  return {
    keyIdx: index('idx_login_attempt_key').on(table.key),
    lockedIdx: index('idx_login_attempt_locked').on(table.lockedUntil),
  };
});

// ==========================================
// 17. TRAINING BILL MODEL
// ==========================================
export const trainingBills = pgTable('TrainingBill', {
  id: serial('id').primaryKey(),
  requesterUserId: integer('requesterUserId').notNull().references(() => users.id, { onDelete: 'cascade' }),
  trainingMode: text('trainingMode').default('OFFLINE').notNull(), // 'OFFLINE' | 'ONLINE'
  trainingScope: text('trainingScope').default('DEPARTMENTAL').notNull(), // 'DEPARTMENTAL' | 'NON_DEPARTMENTAL'
  departmentName: text('departmentName').notNull(),
  locationType: text('locationType').default('HEAD_OFFICE').notNull(), // 'HEAD_OFFICE' | 'OTHER'
  customLocation: text('customLocation'),
  trainingTopic: text('trainingTopic').notNull(),
  refNo: text('refNo').notNull(),
  refDate: text('refDate').notNull(), // YYYY-MM-DD
  durationMode: text('durationMode').default('SINGLE').notNull(), // 'SINGLE' | 'MULTIPLE'
  startDate: text('startDate').notNull(), // YYYY-MM-DD
  endDate: text('endDate').notNull(), // YYYY-MM-DD
  workingDays: integer('workingDays').default(1).notNull(),
  expenseType: text('expenseType').default('CONVEYANCE').notNull(), // 'CONVEYANCE' | 'OTHER'
  customExpenseLabel: text('customExpenseLabel'),
  dailyRate: integer('dailyRate').default(400).notNull(),
  totalAmount: integer('totalAmount').default(400).notNull(),
  signatureDate: text('signatureDate').notNull(), // YYYY-MM-DD
  applicantName: text('applicantName').notNull(),
  applicantDesignation: text('applicantDesignation').notNull(),
  applicantBankId: text('applicantBankId').notNull(),
  applicantFileNo: text('applicantFileNo'),
  subjectLine: text('subjectLine').notNull(),
  status: text('status').default('Submitted').notNull(),
  createdAt: timestamp('createdAt', { mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updatedAt', { mode: 'date' }).defaultNow().notNull(),
}, (table) => {
  return {
    requesterUserIdIdx: index('TrainingBill_requesterUserId_idx').on(table.requesterUserId),
    signatureDateIdx: index('TrainingBill_signatureDate_idx').on(table.signatureDate),
  };
});

export const trainingBillsRelations = relations(trainingBills, ({ one }) => ({
  requester: one(users, { fields: [trainingBills.requesterUserId], references: [users.id] }),
}));
