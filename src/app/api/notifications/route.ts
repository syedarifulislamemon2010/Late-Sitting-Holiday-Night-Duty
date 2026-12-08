import { auditRbacRequest } from '@/lib/rbac-audit';
import logger from '@/lib/logger';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-wrapper';
import { db } from '@/lib/db';
import { officeOrders, lunchBills, leaveApplications, employees, holidays, trash, auditLogs } from '@/db/schema';
import { desc, eq, or, like, sql } from 'drizzle-orm';
import { toBanglaDigits } from '@/lib/bengali-converter';
import {
  buildNotificationViewer,
  isViewerTargetedByLunchBill,
  isViewerTargetedByOfficeOrder,
  normalizeOfficerName,
  shouldNotifyViewerForLeave,
  stripHonorific,
} from '@/lib/notification-helper';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'ORDER' | 'BILL' | 'LEAVE' | 'SYSTEM';
  timestamp: string;
  timeAgo: string;
  link?: string;
}

const ORDER_MUTATION_ACTIONS = new Set([
  'GENERATE_OFFICE_ORDER',
  'EDIT_OFFICE_ORDER',
  'GENERATE_BILL',
  'EDIT_BILL',
]);

export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (currentUser) auditRbacRequest('GET', '/api/notifications', currentUser);
    if (!currentUser) {
      return NextResponse.json({ notifications: [] });
    }

    // 1. Resolve employee details for strict recipient & creator matching
    const normalizedUsername = (currentUser.username || '').trim().toLowerCase();
    const empRecList = await db
      .select({
        id: employees.id,
        name: employees.name,
        nameEn: employees.nameEn,
        bankId: employees.bankId,
      })
      .from(employees)
      .where(
        or(
          eq(employees.userId, currentUser.id),
          sql`LOWER(TRIM(${employees.bankId})) = ${normalizedUsername}`
        )
      )
      .limit(1);

    let matchedEmployee: {
      id: number;
      name: string;
      nameEn: string | null;
      bankId: string | null;
    } | null = empRecList[0] ?? null;

    // Fallback by normalized name if userId/bankId link is absent
    if (!matchedEmployee && currentUser.name) {
      const targetNormName = normalizeOfficerName(currentUser.name);
      if (targetNormName) {
        const allEmps = await db
          .select({
            id: employees.id,
            name: employees.name,
            nameEn: employees.nameEn,
            bankId: employees.bankId,
          })
          .from(employees);
        matchedEmployee =
          allEmps.find(
            (e) =>
              normalizeOfficerName(e.name) === targetNormName ||
              normalizeOfficerName(e.nameEn) === targetNormName
          ) ?? null;
      }
    }

    const viewer = buildNotificationViewer(currentUser, matchedEmployee);
    const isAdmin = currentUser.role === 'ADMIN';

    const notifications: AppNotification[] = [];

    // Fetch recent audit logs to identify creators/editors of orders and lunch bills
    const recentAuditLogs = await db
      .select({
        username: auditLogs.username,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        details: auditLogs.details,
      })
      .from(auditLogs)
      .where(
        or(
          eq(auditLogs.entityType, 'OFFICE_ORDER'),
          eq(auditLogs.entityType, 'DOCUMENT')
        )
      )
      .orderBy(desc(auditLogs.createdAt))
      .limit(250);

    const orderActorByEntityId = new Map<string, string>();
    const orderFallbackActorByEntityId = new Map<string, string>();
    const lunchBillActorById = new Map<string, string>();

    for (const log of recentAuditLogs) {
      if (!log.entityId || !log.username) continue;
      if (log.entityType === 'OFFICE_ORDER') {
        if (ORDER_MUTATION_ACTIONS.has(log.action)) {
          if (!orderActorByEntityId.has(log.entityId)) {
            orderActorByEntityId.set(log.entityId, log.username);
          }
        } else if (!orderFallbackActorByEntityId.has(log.entityId)) {
          orderFallbackActorByEntityId.set(log.entityId, log.username);
        }
      } else if (log.entityType === 'DOCUMENT') {
        if (!lunchBillActorById.has(log.entityId)) {
          lunchBillActorById.set(log.entityId, log.username);
        }
      }
    }

    // 2. Fetch recent office orders & bill memos (last 30)
    const recentOrders = await db
      .select()
      .from(officeOrders)
      .orderBy(desc(officeOrders.createdAt))
      .limit(30);

    recentOrders.forEach((ord) => {
      const actorUsername =
        orderActorByEntityId.get(String(ord.id)) ||
        orderFallbackActorByEntityId.get(String(ord.id)) ||
        orderFallbackActorByEntityId.get(ord.orderRef) ||
        null;

      if (isViewerTargetedByOfficeOrder(ord, viewer, { username: actorUsername })) {
        const isBillMemo = ord.category?.startsWith('BILL_');
        const catName =
          ord.category?.replace('BILL_', '') === 'LATE_SITTING'
            ? 'লেট সিটিং'
            : ord.category?.replace('BILL_', '') === 'HOLIDAY'
              ? 'ছুটির দিন'
              : ord.category?.replace('BILL_', '') === 'NIGHT_SHIFT'
                ? 'নাইট শিফট'
                : ord.category || 'ডিউটি';

        if (isBillMemo) {
          notifications.push({
            id: `bill_ord_${ord.id}`,
            title: 'আপনার ডিউটি বিল মেমো ছাড়',
            message: `অফিস আদেশ নং: ${ord.orderRef} এর অনুকূলে ${catName} সম্মানী বিল ছাড় করা হয়েছে।`,
            type: 'BILL',
            timestamp: ord.createdAt.toISOString(),
            timeAgo: formatTimeAgo(ord.createdAt),
            link: `/billing?orderRef=${encodeURIComponent(ord.orderRef)}`,
          });
        } else {
          notifications.push({
            id: `ord_${ord.id}`,
            title: 'নতুন অফিস আদেশ জারি',
            message: `আপনার নামের অনুকূলে অফিস আদেশ নং: ${ord.orderRef} (${catName}) জারি করা হয়েছে।`,
            type: 'ORDER',
            timestamp: ord.createdAt.toISOString(),
            timeAgo: formatTimeAgo(ord.createdAt),
            link: '/documents',
          });
        }
      }
    });

    // 3. Fetch recent lunch bills (last 15)
    const recentBills = await db
      .select()
      .from(lunchBills)
      .orderBy(desc(lunchBills.createdAt))
      .limit(15);

    recentBills.forEach((bill) => {
      const actorUsername = lunchBillActorById.get(String(bill.id)) || null;
      if (isViewerTargetedByLunchBill(bill, viewer, { username: actorUsername })) {
        notifications.push({
          id: `lunch_bill_${bill.id}`,
          title: 'লাঞ্চ বিল শিট প্রসেস সম্পন্ন',
          message: `${bill.month} মাসের দুপুরের খাবার বিল শিট প্রস্তুত ও প্রসেস করা হয়েছে।`,
          type: 'BILL',
          timestamp: bill.createdAt.toISOString(),
          timeAgo: formatTimeAgo(bill.createdAt),
          link: '/lunch-bill',
        });
      }
    });

    // 4. Fetch recent leave applications (last 15) - notify ONLY nominated covering officers (never applicant/creator)
    const recentLeaves = await db
      .select()
      .from(leaveApplications)
      .orderBy(desc(leaveApplications.createdAt))
      .limit(15);

    recentLeaves.forEach((leave) => {
      if (shouldNotifyViewerForLeave(leave, viewer)) {
        notifications.push({
          id: `leave_${leave.id}`,
          title: 'দায়িত্ব পালন (Covering Officer) নোটিশ',
          message: `জনাব ${stripHonorific(leave.applicantName)} আপনাকে ছুটির সময়ে দায়িত্ব পালনের জন্য মনোনীত করেছেন (${leave.startDate} হতে ${leave.endDate})।`,
          type: 'LEAVE',
          timestamp: leave.createdAt.toISOString(),
          timeAgo: formatTimeAgo(leave.createdAt),
          link: '/leave',
        });
      }
    });

    // A: Auto-Backup Status (Admin only)
    if (isAdmin) {
      notifications.push({
        id: 'sys_backup_reminder',
        title: '💾 অটো-ব্যাকআপ সক্রিয়',
        message: 'সিস্টেম প্রতিদিন স্বয়ংক্রিয়ভাবে ডাটাবেজ ব্যাকআপ নিচ্ছে।',
        type: 'SYSTEM',
        timestamp: new Date().toISOString(),
        timeAgo: 'সিস্টেম',
        link: '/backup',
      });
    }

    // B: Monthly Summary Report (Admin only, 1st-7th of month)
    const currentDate = new Date();
    if (isAdmin && currentDate.getDate() <= 7) {
      const lastMonth = new Date();
      lastMonth.setMonth(currentDate.getMonth() - 1);
      const ym = `${lastMonth.getFullYear()}_${lastMonth.getMonth() + 1}`;
      notifications.push({
        id: `sys_monthly_report_${ym}`,
        title: '📊 গত মাসের সামারি রিপোর্ট প্রস্তুত',
        message: 'গত মাসের সেল-ওয়াইজ ডিউটি খরচের বিস্তারিত রিপোর্ট দেখুন।',
        type: 'SYSTEM',
        timestamp: new Date().toISOString(),
        timeAgo: 'সিস্টেম',
        link: '/analytics',
      });
    }

    // C: Holiday Calendar Reminder (Admin only, Nov-Dec)
    const currentMonth = currentDate.getMonth(); // 10 = Nov, 11 = Dec
    if (isAdmin && currentMonth >= 10) {
      const nextYear = currentDate.getFullYear() + 1;
      const nextYearHolidays = await db
        .select()
        .from(holidays)
        .where(like(holidays.date, `${nextYear}-%`))
        .limit(1);

      if (nextYearHolidays.length === 0) {
        notifications.push({
          id: `sys_holiday_reminder_${nextYear}`,
          title: '📅 ছুটির ক্যালেন্ডার আপডেট করুন',
          message: 'আগামী বছরের সরকারি ছুটির তালিকা এখনো আপলোড করা হয়নি।',
          type: 'SYSTEM',
          timestamp: new Date().toISOString(),
          timeAgo: 'সিস্টেম',
          link: '/settings',
        });
      }
    }

    // D: 30-Day Recycle Bin Warning Notification (Admin only)
    if (isAdmin) {
      try {
        const trashItems = await db.select().from(trash).orderBy(desc(trash.deletedAt)).limit(20);
        const nowMs = Date.now();
        trashItems.forEach((item) => {
          const deletedMs = new Date(item.deletedAt).getTime();
          const daysDiff = Math.floor((nowMs - deletedMs) / (1000 * 60 * 60 * 24));
          if (daysDiff >= 29) {
            notifications.push({
              id: `trash_warning_${item.id}`,
              title: `⚠️ রিসাইকেল বিন নোটিশ: ${item.name}`,
              message: `উক্ত তথ্যটি রিসাইকেল বিনে ${toBanglaDigits(daysDiff)} দিন সংরক্ষিত রয়েছে। আপনি কি এটি স্বস্থানে রিস্টোর করতে চান?`,
              type: 'SYSTEM',
              timestamp: item.deletedAt.toISOString(),
              timeAgo: `${toBanglaDigits(daysDiff)} দিন আগে`,
              link: '/trash',
            });
          }
        });
      } catch (err) {
        logger.error('Error fetching trash notifications:', err);
      }
    }

    // Sort all notifications chronologically descending
    notifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return NextResponse.json({ notifications: notifications.slice(0, 20) });
  } catch (error) {
    logger.error('Notifications GET API Error:', error);
    return NextResponse.json({ notifications: [] });
  }
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSec < 60) return 'এইমাত্র';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${toBanglaDigits(diffMin)} মিনিট আগে`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${toBanglaDigits(diffHour)} ঘণ্টা আগে`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${toBanglaDigits(diffDay)} দিন আগে`;
  const diffMonth = Math.floor(diffDay / 30);
  return `${toBanglaDigits(diffMonth)} মাস আগে`;
}
