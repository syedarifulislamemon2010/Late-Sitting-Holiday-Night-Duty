export interface NotificationViewer {
  userId: number;
  username: string;
  employeeId: number | null;
  bankId: string;
  names: string[];
}

export interface NotificationActor {
  username?: string | null;
  userId?: number | null;
  name?: string | null;
}

export interface OrderDutyLike {
  employeeId?: string | number | null;
  bankId?: string | number | null;
  employeeName?: string | null;
  name?: string | null;
}

export interface LunchRecordLike extends OrderDutyLike {
  isExecutive?: boolean;
  presentDays?: number;
  totalBill?: number;
  netPayable?: number;
}

export function stripHonorific(name?: string | null): string {
  if (!name) return '';
  return name
    .replace(/^(জনাবা?|ডাঃ|ড\.)\s+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeOfficerName(name?: string | null): string {
  if (!name) return '';
  return stripHonorific(name)
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function buildNotificationViewer(
  currentUser: { id: number; username: string; name?: string | null; nameEn?: string | null },
  matchedEmployee?: { id: number; name?: string | null; nameEn?: string | null; bankId?: string | null } | null
): NotificationViewer {
  const username = (currentUser.username || '').trim().toLowerCase();
  const bankId = (matchedEmployee?.bankId || currentUser.username || '').trim().toLowerCase();

  const rawNames = [
    currentUser.name,
    currentUser.nameEn,
    matchedEmployee?.name,
    matchedEmployee?.nameEn,
  ];
  const names = Array.from(
    new Set(
      rawNames
        .map((n) => normalizeOfficerName(n))
        .filter((n) => n.length > 0)
    )
  );

  return {
    userId: currentUser.id,
    username,
    employeeId: matchedEmployee?.id ?? null,
    bankId,
    names,
  };
}

export function isActorViewer(actor: NotificationActor, viewer: NotificationViewer): boolean {
  if (actor.userId !== undefined && actor.userId !== null && actor.userId === viewer.userId) {
    return true;
  }

  if (actor.username) {
    const actorUsername = actor.username.trim().toLowerCase();
    if (actorUsername && ((viewer.username && actorUsername === viewer.username) || (viewer.bankId && actorUsername === viewer.bankId))) {
      return true;
    }
  }

  if (actor.name) {
    const actorName = normalizeOfficerName(actor.name);
    if (actorName && viewer.names.includes(actorName)) {
      return true;
    }
  }

  return false;
}

export function matchesDutyRecipient(item: OrderDutyLike, viewer: NotificationViewer): boolean {
  if (item.employeeId !== undefined && item.employeeId !== null && String(item.employeeId).trim() !== '') {
    const idStr = String(item.employeeId).trim().toLowerCase();
    if (viewer.employeeId !== null && idStr === String(viewer.employeeId)) {
      return true;
    }
    if (viewer.bankId && idStr === viewer.bankId) {
      return true;
    }
  }

  if (item.bankId !== undefined && item.bankId !== null && String(item.bankId).trim() !== '') {
    const bankStr = String(item.bankId).trim().toLowerCase();
    if (viewer.bankId && bankStr === viewer.bankId) {
      return true;
    }
  }

  const candidateName = normalizeOfficerName(item.employeeName || item.name);
  if (candidateName && viewer.names.includes(candidateName)) {
    return true;
  }

  return false;
}

export function extractOrderActorFromContent(contentJson?: string | null): NotificationActor {
  if (!contentJson) return {};
  try {
    const parsed = JSON.parse(contentJson);
    if (!parsed || typeof parsed !== 'object') return {};
    return {
      username: typeof parsed.updatedByUsername === 'string'
        ? parsed.updatedByUsername
        : (typeof parsed.createdByUsername === 'string' ? parsed.createdByUsername : null),
      userId: typeof parsed.updatedByUserId === 'number'
        ? parsed.updatedByUserId
        : (typeof parsed.createdByUserId === 'number' ? parsed.createdByUserId : null),
    };
  } catch {
    return {};
  }
}

export function isViewerTargetedByOfficeOrder(
  order: { dutiesJson?: string | null; employeeName?: string | null; contentJson?: string | null },
  viewer: NotificationViewer,
  auditActor?: NotificationActor
): boolean {
  const contentActor = extractOrderActorFromContent(order.contentJson);
  if (isActorViewer(contentActor, viewer)) {
    return false;
  }
  if (auditActor && isActorViewer(auditActor, viewer)) {
    return false;
  }

  let parsedDuties: OrderDutyLike[] | null = null;
  if (order.dutiesJson) {
    try {
      const parsed = JSON.parse(order.dutiesJson);
      if (Array.isArray(parsed)) {
        parsedDuties = parsed;
      }
    } catch {
      parsedDuties = null;
    }
  }

  if (parsedDuties && parsedDuties.length > 0) {
    return parsedDuties.some((duty) => matchesDutyRecipient(duty, viewer));
  }

  // Fallback only when no structured duty entries exist
  const fallbackName = normalizeOfficerName(order.employeeName);
  return Boolean(fallbackName && viewer.names.includes(fallbackName));
}

export function isViewerTargetedByLunchBill(
  bill: { recordsJson?: string | null; generatedBy?: string | null },
  viewer: NotificationViewer,
  auditActor?: NotificationActor
): boolean {
  if (isActorViewer({ name: bill.generatedBy }, viewer)) {
    return false;
  }
  if (auditActor && isActorViewer(auditActor, viewer)) {
    return false;
  }

  if (!bill.recordsJson) return false;
  try {
    const parsed = JSON.parse(bill.recordsJson);
    if (!Array.isArray(parsed)) return false;

    return parsed.some((rec: LunchRecordLike) => {
      if (rec.isExecutive) return false;
      const hasActivity = (rec.presentDays ?? 1) > 0 || (rec.netPayable ?? 0) > 0 || (rec.totalBill ?? 0) > 0;
      if (!hasActivity) return false;
      return matchesDutyRecipient(rec, viewer);
    });
  } catch {
    return false;
  }
}

export function shouldNotifyViewerForLeave(
  leave: { userId?: number | null; bankId?: string | null; applicantName?: string | null; delegateId?: string | null },
  viewer: NotificationViewer
): boolean {
  // Never notify the applicant/creator about their own leave application
  if (leave.userId !== undefined && leave.userId !== null && leave.userId === viewer.userId) {
    return false;
  }
  if (leave.bankId && viewer.bankId && leave.bankId.trim().toLowerCase() === viewer.bankId) {
    return false;
  }
  const applicantNormalized = normalizeOfficerName(leave.applicantName);
  if (applicantNormalized && viewer.names.includes(applicantNormalized)) {
    return false;
  }

  // Only notify the nominated covering officer (delegateId)
  if (!leave.delegateId || String(leave.delegateId).trim() === '') {
    return false;
  }
  const delegateStr = String(leave.delegateId).trim().toLowerCase();
  if (viewer.employeeId !== null && delegateStr === String(viewer.employeeId)) {
    return true;
  }
  if (viewer.bankId && delegateStr === viewer.bankId) {
    return true;
  }
  return false;
}
