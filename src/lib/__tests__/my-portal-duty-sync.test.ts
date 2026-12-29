import { describe, it, expect } from 'vitest';
import {
  extractIsoDatesFromOrderEntry,
  matchesPortalEmployeeEntry,
  mergePortalDutiesWithOrdersAndBills,
  computeMonthlyLedgerFromDuties,
} from '../my-portal-duty-sync';

describe('my-portal-duty-sync', () => {
  const baharTarget = {
    id: 42,
    name: 'জনাব মোঃ বাহার উদ্দীন',
    nameEn: 'Md. Bahar Uddin',
    bankId: '026850',
  };

  it('extracts and normalizes ISO dates from both Bangla datesFormatted and YYYY-MM-DD dates array', () => {
    const fromBill = extractIsoDatesFromOrderEntry({
      datesFormatted: '১৫-১২-২০২৬, ১-১২-২০২৬',
    });
    expect(fromBill).toEqual(['2026-12-01', '2026-12-15']);

    const fromOrder = extractIsoDatesFromOrderEntry({
      dates: ['2026-12-15', '2026-12-20'],
    });
    expect(fromOrder).toEqual(['2026-12-15', '2026-12-20']);
  });

  it('matches employee entries by zero-padded bankId, stripped bankId, numeric DB id, or cleaned Bangla name', () => {
    expect(matchesPortalEmployeeEntry({ employeeId: '26850' }, [baharTarget])).toBe(true);
    expect(matchesPortalEmployeeEntry({ employeeId: '026850' }, [baharTarget])).toBe(true);
    expect(matchesPortalEmployeeEntry({ employeeId: 42 }, [baharTarget])).toBe(true);
    expect(matchesPortalEmployeeEntry({ employeeName: 'মোঃ বাহার উদ্দীন' }, [baharTarget])).toBe(true);
    expect(matchesPortalEmployeeEntry({ employeeName: 'অন্য কর্মকর্তা', employeeId: '999999' }, [baharTarget])).toBe(false);
  });

  it('includes a duty on 2026-12-15 from an Office Order even when missing from dbDuties table', () => {
    const merged = mergePortalDutiesWithOrdersAndBills({
      primaryEmployeeId: 42,
      targets: [baharTarget],
      dbDuties: [],
      officeOrders: [
        {
          id: 10,
          orderRef: '9103/ডেভ/বাহার/লেট-সিটিং/অফিস-নির্দেশ/২০২৬/১২৩',
          orderDate: '2026-12-14',
          category: 'LATE_SITTING',
          dutiesJson: JSON.stringify([
            {
              employeeId: 42,
              employeeName: 'জনাব মোঃ বাহার উদ্দীন',
              dates: ['2026-12-15'],
            },
          ]),
        },
      ],
    });

    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({
      date: '2026-12-15',
      type: 'LATE_SITTING',
      allowance1: 100,
      allowance2: 200,
      totalBill: 300,
      orderRef: '9103/ডেভ/বাহার/লেট-সিটিং/অফিস-নির্দেশ/২০২৬/১২৩',
      orderDate: null,
      source: 'OFFICE_ORDER',
    });
  });

  it('includes a duty from a Bill Memo without duplicating existing dbDuties and updates monthly ledger', () => {
    const merged = mergePortalDutiesWithOrdersAndBills({
      primaryEmployeeId: 42,
      targets: [baharTarget],
      dbDuties: [
        {
          id: 501,
          employeeId: 42,
          type: 'LATE_SITTING',
          date: '2026-12-15',
          allowance1: 100,
          allowance2: 200,
          totalBill: 300,
          orderRef: null,
        },
      ],
      officeOrders: [
        {
          id: 11,
          orderRef: '9103/ডেভ/বাহার/লেট-সিটিং/অফিস-নির্দেশ/২০২৬/১২৩/বিল',
          orderDate: '2026-12-28',
          category: 'BILL_LATE_SITTING',
          dutiesJson: JSON.stringify([
            {
              employeeId: '26850',
              employeeName: 'মোঃ বাহার উদ্দীন',
              datesFormatted: '১৫-১২-২০২৬, ১৬-১২-২০২৬',
            },
          ]),
        },
      ],
    });

    expect(merged).toHaveLength(2);
    expect(merged.map((d) => d.date)).toEqual(['2026-12-16', '2026-12-15']);
    const dec15 = merged.find((d) => d.date === '2026-12-15');
    expect(dec15?.id).toBe(501);
    expect(dec15?.orderDate).toBe('2026-12-28');
    expect(dec15?.orderRef).toContain('/বিল');

    const ledger = computeMonthlyLedgerFromDuties(merged);
    expect(ledger).toEqual([
      { month: '2026-12', allowance1: 200, allowance2: 400, totalBill: 600 },
    ]);
  });

  it('preserves multiple duty types on the same date (e.g., HOLIDAY + NIGHT_SHIFT)', () => {
    const merged = mergePortalDutiesWithOrdersAndBills({
      primaryEmployeeId: 42,
      targets: [baharTarget],
      dbDuties: [
        { id: 1, employeeId: 42, type: 'HOLIDAY', date: '2026-12-16', allowance1: 250, allowance2: 250, totalBill: 500 },
        { id: 2, employeeId: 42, type: 'NIGHT_SHIFT', date: '2026-12-16', allowance1: 600, allowance2: 400, totalBill: 1000 },
      ],
      officeOrders: [],
    });

    expect(merged).toHaveLength(2);
    expect(merged.map((d) => d.type)).toEqual(['HOLIDAY', 'NIGHT_SHIFT']);
  });
});
