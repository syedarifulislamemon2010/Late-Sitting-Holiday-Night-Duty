export interface MultiTabPeerInfo {
  tabId: string;
  pathname: string;
}

export interface MultiTabRouteLabel {
  bn: string;
  en: string;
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

export function shouldSkipMultiTabPrompt(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return IGNORED_PATH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + '/'));
}

export function getMultiTabRouteLabel(pathname: string | null | undefined, lang: 'bn' | 'en' = 'bn'): string {
  if (!pathname) return lang === 'en' ? 'Portal' : 'পোর্টাল';
  if (ROUTE_LABELS[pathname]) {
    return ROUTE_LABELS[pathname][lang];
  }
  const matchedPrefix = Object.keys(ROUTE_LABELS).find(
    (key) => pathname === key || pathname.startsWith(key + '/')
  );
  if (matchedPrefix) {
    return ROUTE_LABELS[matchedPrefix][lang];
  }
  return pathname;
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
      ? `JB Automation Portal is already open in another tab (${joined}). You can keep this tab open for a separate task, or close this duplicate tab to return to your existing tab.`
      : 'JB Automation Portal is already open in another tab. You can keep this tab open for a separate task, or close this duplicate tab to return to your existing tab.';
  }
  return uniqueLabels.length > 0
    ? `পোর্টালটি ইতিমধ্যেই এই ব্রাউজারের অন্য একটি ট্যাবে (${joined}) খোলা আছে। আপনি চাইলে আলাদা কাজের জন্য এই ট্যাবটি চালু রাখতে পারেন, অথবা ডুপ্লিকেট ট্যাবটি বন্ধ করে আগের ট্যাবে কাজ চালিয়ে যেতে পারেন।`
    : 'পোর্টালটি ইতিমধ্যেই এই ব্রাউজারের অন্য একটি ট্যাবে খোলা আছে। আপনি চাইলে আলাদা কাজের জন্য এই ট্যাবটি চালু রাখতে পারেন, অথবা ডুপ্লিকেট ট্যাবটি বন্ধ করে আগের ট্যাবে কাজ চালিয়ে যেতে পারেন।';
}
