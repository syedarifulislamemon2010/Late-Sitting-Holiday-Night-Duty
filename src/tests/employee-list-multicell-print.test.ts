import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';

const {
  mockGetCurrentUser,
  mockCellsFindMany,
  mockUsersFindMany,
  mockAllEmployees,
  mockOwnEmployeeResult,
} = vi.hoisted(() => ({
  mockGetCurrentUser: vi.fn(),
  mockCellsFindMany: vi.fn(),
  mockUsersFindMany: vi.fn(),
  mockAllEmployees: vi.fn(),
  mockOwnEmployeeResult: vi.fn(),
}));

vi.mock('@/lib/auth-wrapper', () => ({
  getCurrentUser: mockGetCurrentUser,
}));

vi.mock('@/lib/rbac-audit', () => ({
  auditRbacRequest: vi.fn(),
}));

vi.mock('@/lib/db', () => {
  let selectCallCount = 0;
  return {
    db: {
      __resetSelectCount: () => {
        selectCallCount = 0;
      },
      select: vi.fn(() => {
        selectCallCount += 1;
        const callNum = selectCallCount;
        return {
          from: vi.fn(() => {
            if (callNum === 1) {
              // ownEmployee lookup: db.select().from(employees).where(...).limit(1)
              return {
                where: vi.fn(() => ({
                  limit: vi.fn(() => Promise.resolve(mockOwnEmployeeResult())),
                })),
              };
            }
            // allEmployeesForExpansion: db.select().from(employees)
            return Promise.resolve(mockAllEmployees());
          }),
        };
      }),
      query: {
        cells: {
          findMany: mockCellsFindMany,
        },
        users: {
          findMany: mockUsersFindMany,
        },
      },
      insert: vi.fn(() => ({
        values: vi.fn(() => ({
          returning: vi.fn(() =>
            Promise.resolve([
              { id: 1, name: 'কর্মকর্তা সেল ডিরেক্টরি রিপোর্ট', filePath: '/uploads/test.html', fileSize: 512 },
            ])
          ),
        })),
      })),
    },
  };
});

import { POST } from '@/app/api/documents/generate-employee-list/route';
import { db } from '@/lib/db';

const CELLS_FIXTURE = [
  {
    id: 1,
    name: 'সফটওয়্যার ও সিস্টেমস সেল',
    employees: [
      {
        id: 101,
        cellId: 1,
        name: 'দেবাশীষ কুমার দে',
        designation: 'সিনিয়র প্রিন্সিপাল অফিসার (এসপিও)',
        bankId: '026799',
        fileNo: 'F-101',
        mobile: '01700000001',
      },
      {
        id: 102,
        cellId: 1,
        name: 'মোঃ রফিকুল ইসলাম',
        designation: 'প্রিন্সিপাল অফিসার (পিও)',
        bankId: '026800',
        fileNo: 'F-102',
        mobile: '01700000002',
      },
    ],
  },
  {
    id: 2,
    name: 'নেটওয়ার্ক ও হার্ডওয়্যার সেল',
    employees: [
      {
        id: 201,
        cellId: 2,
        name: 'সৈয়দ আরিফুল ইসলাম ইমন',
        designation: 'সিনিয়র অফিসার-আইটি (এসও-আইটি)',
        bankId: '026801',
        fileNo: 'F-201',
        mobile: '01700000003',
      },
    ],
  },
  {
    id: 3,
    name: 'ডাটাবেজ সেল',
    employees: [
      {
        id: 301,
        cellId: 3,
        name: 'তানভীর আহমেদ',
        designation: 'অফিসার-আইটি (ও-আইটি)',
        bankId: '026802',
        fileNo: 'F-301',
        mobile: '01700000004',
      },
    ],
  },
];

describe('POST /api/documents/generate-employee-list multi-cell & role rules', () => {
  const createdFiles: string[] = [];

  beforeEach(() => {
    vi.clearAllMocks();
    (db as unknown as { __resetSelectCount: () => void }).__resetSelectCount();
    mockOwnEmployeeResult.mockReturnValue([]);
    mockAllEmployees.mockReturnValue(CELLS_FIXTURE.flatMap((c) => c.employees));
    mockUsersFindMany.mockReturnValue([
      {
        username: '026799',
        cellDuties: JSON.stringify({ '1': 'INCHARGE', '2': 'ADDITIONAL' }),
        userCells: [{ cell: { id: 1, name: 'সফটওয়্যার ও সিস্টেমস সেল' } }, { cell: { id: 2, name: 'নেটওয়ার্ক ও হার্ডওয়্যার সেল' } }],
      },
      {
        username: '026801',
        cellDuties: JSON.stringify({ '2': 'INCHARGE' }),
        userCells: [{ cell: { id: 2, name: 'নেটওয়ার্ক ও হার্ডওয়্যার সেল' } }],
      },
    ]);
  });

  afterEach(() => {
    for (const diskPath of createdFiles) {
      if (fs.existsSync(diskPath)) {
        fs.unlinkSync(diskPath);
      }
    }
    createdFiles.length = 0;
  });

  const readGeneratedHtml = (filePath: string) => {
    const diskPath = path.join(process.cwd(), 'public', filePath);
    createdFiles.push(diskPath);
    expect(fs.existsSync(diskPath)).toBe(true);
    return fs.readFileSync(diskPath, 'utf-8');
  };

  it('prints 2 selected cells together on one document, excludes ADDITIONAL officers, and keeps INCHARGE badge', async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: 1,
      username: 'admin',
      name: 'Admin',
      role: 'ADMIN',
      cells: [],
    });
    mockCellsFindMany.mockResolvedValue([CELLS_FIXTURE[0], CELLS_FIXTURE[1]]);

    const req = new Request('http://localhost/api/documents/generate-employee-list', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cellFilter: 'multi', cellIds: [1, 2] }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);

    const html = readGeneratedHtml(json.filePath);

    // Both selected cells rendered on the same document without cell-level page-break-inside: avoid
    expect(html).toContain('সফটওয়্যার ও সিস্টেমস সেল');
    expect(html).toContain('নেটওয়ার্ক ও হার্ডওয়্যার সেল');
    expect(html).not.toContain('ডাটাবেজ সেল');
    expect(html).not.toContain('<div class="cell-block" style="margin-bottom: 20px; page-break-inside: avoid;">');

    // Columns present: name, designation, bankId, fileNo, mobile
    expect(html).toContain('দেবাশীষ কুমার দে');
    expect(html).toContain('026799');
    expect(html).toContain('F-101');
    expect(html).toContain('০১৭০০০০০০০১');

    // INCHARGE badge present
    expect(html).toContain('ইনচার্জ');

    // ADDITIONAL officer (026799 in cell 2) completely excluded from printed HTML and no ADDITIONAL badge
    expect(html).not.toContain('অতিরিক্ত দায়িত্ব');
    // Cell 2 should only have 1 officer (201), NOT expanded additional 101
    expect(html).toContain('নেটওয়ার্ক ও হার্ডওয়্যার সেল (১ জন কর্মকর্তা)');
  });

  it('preserves exact selected cell order and prevents duplicate entry when Incharge is the same across cells', async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: 1,
      username: 'admin',
      name: 'Admin',
      role: 'ADMIN',
      cells: [],
    });
    // Suppose 026799 is INCHARGE in both cell 1 and cell 2
    mockUsersFindMany.mockReturnValue([
      {
        username: '026799',
        cellDuties: JSON.stringify({ '1': 'INCHARGE', '2': 'INCHARGE' }),
        userCells: [
          { cell: { id: 1, name: 'সফটওয়্যার ও সিস্টেমস সেল' } },
          { cell: { id: 2, name: 'নেটওয়ার্ক ও হার্ডওয়্যার সেল' } },
        ],
      },
    ]);
    // DB returned cells in alphabetical/ID order [1, 2], while user selected [2, 1]
    mockCellsFindMany.mockResolvedValue([CELLS_FIXTURE[0], CELLS_FIXTURE[1]]);

    const req = new Request('http://localhost/api/documents/generate-employee-list', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cellFilter: 'multi', cellIds: [2, 1] }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    const html = readGeneratedHtml(json.filePath);

    // Cell 2 was selected first, so Cell 2 MUST appear before Cell 1 in HTML
    const idxCell2 = html.indexOf('নেটওয়ার্ক ও হার্ডওয়্যার সেল');
    const idxCell1 = html.indexOf('সফটওয়্যার ও সিস্টেমস সেল');
    expect(idxCell2).toBeGreaterThan(-1);
    expect(idxCell1).toBeGreaterThan(-1);
    expect(idxCell2).toBeLessThan(idxCell1);

    // Same Incharge (026799 / দেবাশীষ কুমার দে) must appear ONCE (no duplicate entry in second cell)
    const inchargeOccurrences = html.match(/026799/g) ?? [];
    expect(inchargeOccurrences).toHaveLength(1);
    expect(html).toContain('নেটওয়ার্ক ও হার্ডওয়্যার সেল (২ জন কর্মকর্তা)');
    expect(html).toContain('সফটওয়্যার ও সিস্টেমস সেল (১ জন কর্মকর্তা)');
  });

  it('allows logged-in INCHARGE user to select and print multiple cells', async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: 10,
      username: '026801',
      name: 'সৈয়দ আরিফুল ইসলাম ইমন',
      role: 'USER',
      cells: [{ id: 2, name: 'নেটওয়ার্ক ও হার্ডওয়্যার সেল' }],
      isInchargeOrAdditional: true,
    });
    mockOwnEmployeeResult.mockReturnValue([CELLS_FIXTURE[1].employees[0]]);
    mockCellsFindMany.mockResolvedValue([CELLS_FIXTURE[1], CELLS_FIXTURE[2]]);

    const req = new Request('http://localhost/api/documents/generate-employee-list', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cellFilter: 'multi', cellIds: [2, 3] }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    const html = readGeneratedHtml(json.filePath);
    expect(html).toContain('নেটওয়ার্ক ও হার্ডওয়্যার সেল');
    expect(html).toContain('ডাটাবেজ সেল');
  });

  it('allows logged-in ADDITIONAL duty user to select and print a single or multiple cells', async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: 11,
      username: '026800',
      name: 'মোঃ রফিকুল ইসলাম',
      role: 'USER',
      cells: [{ id: 1, name: 'সফটওয়্যার ও সিস্টেমস সেল' }],
      isInchargeOrAdditional: true,
    });
    mockOwnEmployeeResult.mockReturnValue([CELLS_FIXTURE[0].employees[1]]);
    mockCellsFindMany.mockResolvedValue([CELLS_FIXTURE[2]]);

    const req = new Request('http://localhost/api/documents/generate-employee-list', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cellFilter: '3', cellIds: [3] }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    const html = readGeneratedHtml(json.filePath);
    expect(html).toContain('ডাটাবেজ সেল');
    expect(html).toContain('তানভীর আহমেদ');
  });

  it('restricts regular non-admin, non-incharge, non-additional users to their own cell', async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: 12,
      username: '026802',
      name: 'তানভীর আহমেদ',
      role: 'EMPLOYEE',
      cells: [{ id: 3, name: 'ডাটাবেজ সেল' }],
      isInchargeOrAdditional: false,
    });
    mockOwnEmployeeResult.mockReturnValue([CELLS_FIXTURE[2].employees[0]]);
    mockCellsFindMany.mockResolvedValue([CELLS_FIXTURE[2]]);

    const req = new Request('http://localhost/api/documents/generate-employee-list', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cellFilter: 'multi', cellIds: [1, 2] }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    const html = readGeneratedHtml(json.filePath);
    expect(html).toContain('ডাটাবেজ সেল');
  });
});
