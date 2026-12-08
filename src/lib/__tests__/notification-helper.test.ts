import { describe, it, expect } from 'vitest';
import {
  buildNotificationViewer,
  isViewerTargetedByLunchBill,
  isViewerTargetedByOfficeOrder,
  shouldNotifyViewerForLeave,
} from '../notification-helper';

describe('notification-helper targeting and self-exclusion', () => {
  const debashish = buildNotificationViewer(
    { id: 1, username: '018001', name: 'দেবাশীষ কুমার দে' },
    { id: 10, name: 'জনাব দেবাশীষ কুমার দে', nameEn: 'Debashish Kumar Dey', bankId: '018001' }
  );

  const imon = buildNotificationViewer(
    { id: 2, username: '026795', name: 'সৈয়দ আরিফুল ইসলাম ইমন' },
    { id: 11, name: 'জনাব সৈয়দ আরিফুল ইসলাম ইমন', nameEn: 'Syed Ariful Islam Imon', bankId: '026795' }
  );

  const karim = buildNotificationViewer(
    { id: 3, username: '028166', name: 'করিম উদ্দিন' },
    { id: 12, name: 'জনাব করিম উদ্দিন', nameEn: 'Karim Uddin', bankId: '028166' }
  );

  describe('Office Orders & Bill Memos', () => {
    it('excludes the creator even if their name/ID is in the duties list or signingOfficer', () => {
      const orderByDebashish = {
        employeeName: 'জনাব দেবাশীষ কুমার দে',
        dutiesJson: JSON.stringify([
          { employeeId: 10, employeeName: 'জনাব দেবাশীষ কুমার দে' },
          { employeeId: 11, employeeName: 'জনাব সৈয়দ আরিফুল ইসলাম ইমন' },
        ]),
        contentJson: JSON.stringify({
          signingOfficer: 'জনাব দেবাশীষ কুমার দে',
          createdByUsername: '018001',
          updatedByUsername: '018001',
        }),
      };

      expect(isViewerTargetedByOfficeOrder(orderByDebashish, debashish)).toBe(false);
      expect(isViewerTargetedByOfficeOrder(orderByDebashish, imon)).toBe(true);
      expect(isViewerTargetedByOfficeOrder(orderByDebashish, karim)).toBe(false);
    });

    it('notifies Debashish when Imon creates an order/bill that includes Debashish, and excludes Imon and unlisted users', () => {
      const billByImon = {
        employeeName: 'জনাব দেবাশীষ কুমার দে',
        dutiesJson: JSON.stringify([
          { employeeId: '018001', employeeName: 'জনাব দেবাশীষ কুমার দে' },
          { employeeId: '026795', employeeName: 'জনাব সৈয়দ আরিফুল ইসলাম ইমন' },
        ]),
        contentJson: JSON.stringify({
          createdByUsername: '026795',
          updatedByUsername: '026795',
        }),
      };

      expect(isViewerTargetedByOfficeOrder(billByImon, imon)).toBe(false);
      expect(isViewerTargetedByOfficeOrder(billByImon, debashish)).toBe(true);
      expect(isViewerTargetedByOfficeOrder(billByImon, karim)).toBe(false);
    });

    it('does NOT notify Debashish when Imon creates an order/bill without Debashish in duties, even if Debashish is signingOfficer', () => {
      const orderByImonWithoutDebashish = {
        employeeName: 'জনাব করিম উদ্দিন',
        dutiesJson: JSON.stringify([
          { employeeId: 12, employeeName: 'জনাব করিম উদ্দিন' },
        ]),
        contentJson: JSON.stringify({
          signingOfficer: 'জনাব দেবাশীষ কুমার দে',
        }),
      };

      expect(
        isViewerTargetedByOfficeOrder(orderByImonWithoutDebashish, debashish, { username: '026795' })
      ).toBe(false);
      expect(
        isViewerTargetedByOfficeOrder(orderByImonWithoutDebashish, karim, { username: '026795' })
      ).toBe(true);
      expect(
        isViewerTargetedByOfficeOrder(orderByImonWithoutDebashish, imon, { username: '026795' })
      ).toBe(false);
    });
  });

  describe('Lunch Bills', () => {
    it('excludes creator and unlisted/zero-activity officers while notifying billed officers', () => {
      const lunchBill = {
        generatedBy: 'দেবাশীষ কুমার দে',
        recordsJson: JSON.stringify([
          { employeeId: 10, employeeName: 'জনাব দেবাশীষ কুমার দে', bankId: '018001', presentDays: 20, netPayable: 2000 },
          { employeeId: 11, employeeName: 'জনাব সৈয়দ আরিফুল ইসলাম ইমন', bankId: '026795', presentDays: 18, netPayable: 1800 },
          { employeeId: 12, employeeName: 'জনাব করিম উদ্দিন', bankId: '028166', presentDays: 0, totalBill: 0, netPayable: 0 },
        ]),
      };

      expect(isViewerTargetedByLunchBill(lunchBill, debashish, { username: '018001' })).toBe(false);
      expect(isViewerTargetedByLunchBill(lunchBill, imon, { username: '018001' })).toBe(true);
      expect(isViewerTargetedByLunchBill(lunchBill, karim, { username: '018001' })).toBe(false);
    });
  });

  describe('Leave Applications', () => {
    it('never notifies applicant and only notifies the nominated covering officer', () => {
      const leaveByImon = {
        userId: 2,
        bankId: '026795',
        applicantName: 'সৈয়দ আরিফুল ইসলাম ইমন',
        delegateId: '10', // Debashish's employeeId
      };

      expect(shouldNotifyViewerForLeave(leaveByImon, imon)).toBe(false);
      expect(shouldNotifyViewerForLeave(leaveByImon, debashish)).toBe(true);
      expect(shouldNotifyViewerForLeave(leaveByImon, karim)).toBe(false);
    });
  });
});
