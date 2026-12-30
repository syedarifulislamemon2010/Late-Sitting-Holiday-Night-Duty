export interface MultiTabPeerInfo {
  tabId: string;
  pathname: string;
  enteredRouteAt: number;
}

export interface MultiTabRouteLabel {
  bn: string;
  en: string;
}

export interface RemoteInputClaim {
  tabId: string;
  pathname: string;
  fieldKey: string;
  normalizedValue: string;
  isPassword?: boolean;
  updatedAt: number;
}

export interface FieldDescriptor {
  type?: string;
  name?: string;
  id?: string;
  placeholder?: string;
  ariaLabel?: string;
  readOnly?: boolean;
  disabled?: boolean;
}

const ROUTE_LABELS: Record<string, MultiTabRouteLabel> = {
  '/dashboard': { bn: 'ড্যাশবোর্ড', en: 'Dashboard' },
  '/analytics': { bn: 'অ্যানালিটিক্স', en: 'Analytics' },
  '/roster': { bn: 'লেট হলি নাইট অর্ডার', en: 'Duty Orders & Roster' },
  '/billing': { bn: 'বিল প্রস্তুতকরণ', en: 'Bill Preparation' },
  '/lunch-bill': { bn: 'লাঞ্চ বিল শিট', en: 'Lunch Allowance Bills' },
  '/closing-bill': { bn: 'ক্লোজিং বিল শিট', en: 'Closing Bill Statements' },
  '/leave': { bn: 'ছুটির আবেদন', en: 'Leave Applications' },
  '/hardware-requisition': { bn: 'হার্ডওয়্যার রিকুইজিশন', en: 'Hardware Requisitions' },
  '/taz-committee-form': { bn: 'TAZ কমিটি ফরম', en: 'TAZ Committee Form' },
  '/training-bill': { bn: 'ট্রেইনিং বিল ফরম', en: 'Training Bill Form' },
  '/documents': { bn: 'আর্কাইভ ও বিল বিবরণী', en: 'Documents & Archive' },
  '/employees': { bn: 'কর্মকর্তাবৃন্দ', en: 'Employees Directory' },
  '/cells': { bn: 'সেল ইউনিটসমূহ', en: 'Cell Units' },
  '/executive': { bn: 'নির্বাহী প্যানেল', en: 'Executive Panel' },
  '/users': { bn: 'ব্যবহারকারী ও সেল সেটিংস', en: 'Users & Settings' },
  '/audit': { bn: 'অডিট লগ', en: 'Audit Log' },
  '/backup': { bn: 'ডাটাবেস ব্যাকআপ', en: 'Database Backup' },
  '/trash': { bn: 'রিসাইকেল বিন', en: 'Recycle Bin' },
  '/my-portal': { bn: 'আমার পোর্টাল', en: 'My Portal' },
  '/help': { bn: 'সাহায্য ও নির্দেশিকা', en: 'Help & Guide' },
};

const IGNORED_PATH_PREFIXES = ['/documents/preview', '/login'];

export function normalizeRoutePath(pathname: string | null | undefined): string {
  if (!pathname) return '/dashboard';
  const trimmed = pathname.trim();
  if (trimmed === '/' || trimmed === '') return '/dashboard';
  return trimmed.length > 1 && trimmed.endsWith('/') ? trimmed.slice(0, -1) : trimmed;
}

export function shouldSkipMultiTabPrompt(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const norm = normalizeRoutePath(pathname);
  return IGNORED_PATH_PREFIXES.some((prefix) => norm === prefix || norm.startsWith(prefix + '/'));
}

export function getMultiTabRouteLabel(pathname: string | null | undefined, lang: 'bn' | 'en' = 'bn'): string {
  if (!pathname) return lang === 'en' ? 'Portal' : 'পোর্টাল';
  const norm = normalizeRoutePath(pathname);
  if (ROUTE_LABELS[norm]) {
    return ROUTE_LABELS[norm][lang];
  }
  const matchedPrefix = Object.keys(ROUTE_LABELS).find(
    (key) => norm === key || norm.startsWith(key + '/')
  );
  if (matchedPrefix) {
    return ROUTE_LABELS[matchedPrefix][lang];
  }
  return norm;
}

export function getEarlierSameRoutePeer(
  myTab: { tabId: string; pathname: string; enteredRouteAt: number },
  peers: MultiTabPeerInfo[]
): MultiTabPeerInfo | null {
  const myRoute = normalizeRoutePath(myTab.pathname);
  if (shouldSkipMultiTabPrompt(myRoute)) return null;

  const sameRoutePeers = peers
    .filter((p) => p.tabId !== myTab.tabId && normalizeRoutePath(p.pathname) === myRoute)
    .sort((a, b) => {
      if (a.enteredRouteAt !== b.enteredRouteAt) {
        return a.enteredRouteAt - b.enteredRouteAt;
      }
      return a.tabId.localeCompare(b.tabId);
    });

  const earliest = sameRoutePeers[0];
  if (!earliest) return null;

  const isPeerEarlier =
    earliest.enteredRouteAt < myTab.enteredRouteAt ||
    (earliest.enteredRouteAt === myTab.enteredRouteAt && earliest.tabId < myTab.tabId);

  return isPeerEarlier ? earliest : null;
}

export function shouldExcludeFieldFromOverwriteGuard(desc: FieldDescriptor): boolean {
  if (desc.readOnly || desc.disabled) return true;
  const type = (desc.type || '').toLowerCase().trim();
  if (type === 'search' || type === 'hidden' || type === 'submit' || type === 'button' || type === 'reset') {
    return true;
  }

  const combinedHints = `${desc.name || ''} ${desc.id || ''} ${desc.placeholder || ''} ${desc.ariaLabel || ''}`.toLowerCase();
  if (/search|filter|query|সার্চ|অনুসন্ধান|খুঁজুন|ফিল্টার/.test(combinedHints)) {
    return true;
  }
  return false;
}

export function normalizeClaimValue(value: string | null | undefined, isPassword = false): string {
  if (isPassword) return '';
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function findConflictingRemoteClaim(params: {
  myTabId: string;
  myPathname: string;
  fieldKey: string;
  value: string;
  isPassword?: boolean;
  remoteClaims: RemoteInputClaim[];
  now?: number;
  maxAgeMs?: number;
}): RemoteInputClaim | null {
  const {
    myTabId,
    myPathname,
    fieldKey,
    value,
    isPassword = false,
    remoteClaims,
    now = Date.now(),
    maxAgeMs = 10 * 60 * 1000,
  } = params;

  const normField = fieldKey.trim().toLowerCase();
  const normVal = normalizeClaimValue(value, isPassword);
  const myRoute = normalizeRoutePath(myPathname);

  if (!normField) return null;
  if (!isPassword && normVal.length < 2) return null;

  for (const claim of remoteClaims) {
    if (claim.tabId === myTabId) continue;
    if (now - claim.updatedAt > maxAgeMs) continue;

    const claimField = claim.fieldKey.trim().toLowerCase();
    const claimRoute = normalizeRoutePath(claim.pathname);

    if (isPassword) {
      if (claim.isPassword && claimRoute === myRoute && claimField === normField) {
        return claim;
      }
      continue;
    }

    if (claim.isPassword) continue;
    if (!claim.normalizedValue || claim.normalizedValue.length < 2) continue;

    // 1. Exact duplicate field + exact same input value across any tab
    if (claimField === normField && claim.normalizedValue === normVal) {
      return claim;
    }

    // 2. Identical meaningful identifier/ref/date value (>= 4 chars) entered in two form tabs
    if (
      normVal.length >= 4 &&
      claim.normalizedValue === normVal &&
      normField !== '' &&
      claimField !== ''
    ) {
      return claim;
    }
  }

  return null;
}

export function createMultiTabNoticeMessage(
  peers: MultiTabPeerInfo[],
  lang: 'bn' | 'en' = 'bn'
): string {
  const uniqueLabels = Array.from(
    new Set(peers.map((p) => getMultiTabRouteLabel(p.pathname, lang)).filter(Boolean))
  );
  const joined = uniqueLabels.join(', ');
  if (lang === 'en') {
    return uniqueLabels.length > 0
      ? `JB Automation Portal is already open in another tab (${joined}). You can keep this tab open for a different task, or close this duplicate tab.`
      : 'JB Automation Portal is already open in another tab. You can keep this tab open for a different task, or close this duplicate tab.';
  }
  return uniqueLabels.length > 0
    ? `পোর্টালটি ইতিমধ্যেই এই ব্রাউজারের অন্য একটি ট্যাবে (${joined}) খোলা আছে। ভিন্ন কাজের জন্য এই ট্যাবটি চালু রাখতে পারেন, অথবা ডুপ্লিকেট ট্যাবটি বন্ধ করে আগের ট্যাবে ফিরে যেতে পারেন।`
    : 'পোর্টালটি ইতিমধ্যেই এই ব্রাউজারের অন্য একটি ট্যাবে খোলা আছে। ভিন্ন কাজের জন্য এই ট্যাবটি চালু রাখতে পারেন, অথবা ডুপ্লিকেট ট্যাবটি বন্ধ করে আগের ট্যাবে ফিরে যেতে পারেন।';
}
