import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EmployeeService } from '../employee.service';
import { EmployeeRepository } from '@/repositories/employee.repository';
import { getDesignationDetails } from '@/constants/designations';

vi.mock('@/lib/db', () => {
  const queryMock: Record<string, ReturnType<typeof vi.fn>> = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([]),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    then: vi.fn((resolve?: (val: unknown) => unknown) => Promise.resolve([{ id: 1, name: 'Cell 1' }]).then(resolve))
  };
  queryMock.from.mockReturnValue(queryMock);
  queryMock.where.mockReturnValue(queryMock);

  return {
    db: {
      select: vi.fn(() => queryMock),
      insert: vi.fn(() => queryMock),
      values: vi.fn().mockReturnThis(),
      returning: vi.fn().mockResolvedValue([]),
      update: vi.fn(() => queryMock),
      set: vi.fn().mockReturnThis(),
      delete: vi.fn(() => queryMock),
      transaction: vi.fn(async (cb) => cb(queryMock))
    }
  };
});

vi.mock('@/repositories/employee.repository', () => ({
  EmployeeRepository: {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findByBankId: vi.fn(),
    findDuplicate: vi.fn(),
    listAllWithCell: vi.fn(),
    listAll: vi.fn()
  }
}));

vi.mock('@/lib/audit', () => ({
  logActivity: vi.fn().mockResolvedValue(true)
}));

describe('EmployeeService', () => {
  const adminUser = {
    id: 1,
    username: 'admin',
    name: 'System Admin',
    role: 'ADMIN' as const,
    mobile: '01700000000',
    cells: [{ id: 1, name: 'Cell 1' }]
  };

  const regularUser = {
    id: 2,
    username: '12345',
    name: 'Regular Officer',
    role: 'USER' as const,
    mobile: '01711111111',
    cells: [{ id: 1, name: 'Cell 1' }]
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists all employees for admin user', async () => {
    const mockEmployees = [
      { id: 1, name: 'Officer A', designation: 'Senior Principal Officer', cellId: 1, bankId: '020000', fileNo: '1', mobile: null, cell: { id: 1, name: 'Cell A', description: null, createdAt: new Date() }, createdAt: new Date() },
      { id: 2, name: 'Officer B', designation: 'Principal Officer', cellId: 2, bankId: '030000', fileNo: '2', mobile: null, cell: { id: 2, name: 'Cell B', description: null, createdAt: new Date() }, createdAt: new Date() }
    ];
    vi.mocked(EmployeeRepository.listAllWithCell).mockResolvedValue(mockEmployees);

    const result = await EmployeeService.listEmployees(adminUser, false, null);
    expect(result).toHaveLength(2);
    expect(EmployeeRepository.listAllWithCell).toHaveBeenCalled();
  });

  it('filters employees by assigned cells for regular user', async () => {
    const mockEmployees = [
      { id: 1, name: 'Officer A', designation: 'Senior Principal Officer', cellId: 1, bankId: '020000', fileNo: '1', mobile: null, cell: { id: 1, name: 'Cell A', description: null, createdAt: new Date() }, createdAt: new Date() }
    ];
    vi.mocked(EmployeeRepository.listAllWithCell).mockResolvedValue(mockEmployees);

    const result = await EmployeeService.listEmployees(regularUser, false, null);
    expect(result).toHaveLength(1);
    expect(EmployeeRepository.listAllWithCell).toHaveBeenCalled();
  });

  it('validates employee creation data with Zod schema', async () => {
    const invalidBody = {
      name: '', // Invalid empty name
      designation: 'PO',
      cellId: 1
    };

    await expect(
      EmployeeService.createEmployee(adminUser, invalidBody as unknown as Parameters<typeof EmployeeService.createEmployee>[1], { ipAddress: '127.0.0.1', userAgent: 'test' })
    ).rejects.toThrow();
  });

  it('throws not found error when updating a non-existent employee', async () => {
    vi.mocked(EmployeeRepository.findById).mockResolvedValue(null as unknown as typeof import('@/db/schema').employees.$inferSelect);

    await expect(
      EmployeeService.updateEmployee(
        adminUser,
        9999,
        { name: 'Updated Name', designation: 'SPO', cellId: 1 },
        { ipAddress: '127.0.0.1', userAgent: 'test' }
      )
    ).rejects.toThrow();
  });

  it('rejects creating employee if duplicate name or bankId exists', async () => {
    vi.mocked(EmployeeRepository.findDuplicate).mockResolvedValue({
      id: 5,
      name: 'Existing Officer',
      nameEn: null,
      bankId: '12345',
      designation: 'PO',
      designationEn: null,
      fileNo: '12',
      mobile: null,
      cellId: 1,
      userId: null,
      createdAt: new Date()
    } as unknown as typeof import('@/db/schema').employees.$inferSelect);

    await expect(
      EmployeeService.createEmployee(
        adminUser,
        { name: 'Existing Officer', designation: 'PO', bankId: '12345', fileNo: '12', cellId: 1, mobile: '' },
        { ipAddress: '127.0.0.1', userAgent: 'test' }
      )
    ).rejects.toThrow('ডুপ্লিকেট এন্ট্রি গ্রহণযোগ্য নয়');
  });

  it('rejects updating employee if duplicate name or bankId exists on another employee', async () => {
    vi.mocked(EmployeeRepository.findById).mockResolvedValue({
      id: 1,
      name: 'Officer One',
      nameEn: null,
      bankId: '11111',
      designation: 'PO',
      designationEn: null,
      fileNo: '1',
      mobile: null,
      cellId: 1,
      userId: null,
      createdAt: new Date()
    } as unknown as typeof import('@/db/schema').employees.$inferSelect);

    vi.mocked(EmployeeRepository.findDuplicate).mockResolvedValue({
      id: 2,
      name: 'Officer Two',
      nameEn: null,
      bankId: '22222',
      designation: 'PO',
      designationEn: null,
      fileNo: '2',
      mobile: null,
      cellId: 1,
      userId: null,
      createdAt: new Date()
    } as unknown as typeof import('@/db/schema').employees.$inferSelect);

    await expect(
      EmployeeService.updateEmployee(
        adminUser,
        1,
        { bankId: '22222' },
        { ipAddress: '127.0.0.1', userAgent: 'test' }
      )
    ).rejects.toThrow('ডুপ্লিকেট এন্ট্রি গ্রহণযোগ্য নয়');
  });

  it('maps Bangla designations to English full and short forms automatically', () => {
    expect(getDesignationDetails('সিনিয়র প্রিন্সিপাল অফিসার (এসপিও)')).toEqual({
      en: 'Senior Principal Officer',
      short: 'SPO',
    });
    expect(getDesignationDetails('প্রিন্সিপাল অফিসার (পিও)')).toEqual({
      en: 'Principal Officer',
      short: 'PO',
    });
    expect(getDesignationDetails('সিনিয়র অফিসার-আইটি (এসও-আইটি)')).toEqual({
      en: 'Senior Officer-IT',
      short: 'SO-IT',
    });
    expect(getDesignationDetails('অফিসার-আইটি (ও-আইটি)')).toEqual({
      en: 'Officer-IT',
      short: 'O-IT',
    });
  });

  it('allows non-admin officer to add an employee to own cell without fileNo and blocks changing cell', async () => {
    const employeeUser = {
      id: 9,
      username: '026799',
      name: 'অফিসার',
      role: 'EMPLOYEE' as const,
      primaryCellId: 2,
      cells: [{ id: 2, name: 'R22 Cell' }, { id: 3, name: 'Business IT' }],
    };

    vi.mocked(EmployeeRepository.findByBankId).mockResolvedValue({
      id: 50,
      cellId: 2,
      bankId: '026799',
      name: 'অফিসার',
      designation: 'সিনিয়র অফিসার-আইটি (এসও-আইটি)',
    } as unknown as typeof import('@/db/schema').employees.$inferSelect);

    vi.mocked(EmployeeRepository.findDuplicate).mockResolvedValue(null);
    vi.mocked(EmployeeRepository.create).mockResolvedValue({
      id: 51,
      name: 'জনাব নতুন কর্মকর্তা',
      nameEn: 'New Officer',
      designation: 'সিনিয়র অফিসার-আইটি (এসও-আইটি)',
      designationEn: 'Senior Officer-IT',
      designationShort: 'SO-IT',
      bankId: '034305',
      fileNo: null,
      mobile: '',
      cellId: 2,
      userId: null,
      createdAt: new Date(),
    } as unknown as typeof import('@/db/schema').employees.$inferSelect);

    // Allowed in own primary cell (2) without fileNo
    const created = await EmployeeService.createEmployee(
      employeeUser,
      {
        name: 'জনাব নতুন কর্মকর্তা',
        nameEn: 'New Officer',
        designation: 'সিনিয়র অফিসার-আইটি (এসও-আইটি)',
        bankId: '034305',
        fileNo: '',
        mobile: '',
        cellId: 2,
      },
      { ipAddress: '127.0.0.1', userAgent: 'test' }
    );

    expect(created.id).toBe(51);
    expect(EmployeeRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        designationEn: 'Senior Officer-IT',
        designationShort: 'SO-IT',
        fileNo: null,
        cellId: 2,
      })
    );

    // Blocked from adding to another cell (3) even if userCells has cell 3
    await expect(
      EmployeeService.createEmployee(
        employeeUser,
        {
          name: 'অন্য সেলের কর্মকর্তা',
          designation: 'প্রিন্সিপাল অফিসার (পিও)',
          bankId: '034306',
          mobile: '',
          cellId: 3,
        },
        { ipAddress: '127.0.0.1', userAgent: 'test' }
      )
    ).rejects.toThrow('আপনি শুধুমাত্র আপনার নিজের সেলে কর্মকর্তা যোগ করতে পারবেন');
  });
});
