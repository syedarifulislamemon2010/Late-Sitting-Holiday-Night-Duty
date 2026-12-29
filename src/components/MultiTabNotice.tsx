'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  CopyCheck,
  Layers,
  X,
  ArrowLeftCircle,
  Lock,
  AlertTriangle,
  ArrowRight,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import {
  MultiTabPeerInfo,
  RemoteInputClaim,
  createMultiTabNoticeMessage,
  findConflictingRemoteClaim,
  getMultiTabRouteLabel,
  getEarlierSameRoutePeer,
  normalizeClaimValue,
  normalizeRoutePath,
  shouldExcludeFieldFromOverwriteGuard,
  shouldSkipMultiTabPrompt,
} from '@/lib/multi-tab-channel';

const CHANNEL_NAME = 'jb_portal_multi_tab_channel';
const TAB_ALLOWED_KEY = 'jb_multi_tab_allowed';
const SAME_PAGE_REMINDER_SECONDS = 10;

type TabSignalMessage =
  | { type: 'PING' | 'PONG' | 'ROUTE_CHANGE' | 'BYE'; tabId: string; pathname: string; enteredRouteAt: number }
  | {
      type: 'INPUT_CLAIM';
      tabId: string;
      pathname: string;
      fieldKey: string;
      normalizedValue: string;
      isPassword: boolean;
      updatedAt: number;
    }
  | { type: 'INPUT_RELEASE'; tabId: string; fieldKey?: string };

function getElementFieldKey(el: HTMLElement): string {
  const inputEl = el as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  const idOrName = inputEl.id || inputEl.name;
  if (idOrName) return idOrName;
  const placeholder = 'placeholder' in inputEl ? inputEl.placeholder : '';
  if (placeholder) return placeholder.slice(0, 40);
  const aria = el.getAttribute('aria-label') || '';
  if (aria) return aria.slice(0, 40);
  return el.tagName.toLowerCase();
}

export default function MultiTabNotice() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, formatNumber } = useLanguage();
  const isEn = lang === 'en';

  const normalizedRoute = normalizeRoutePath(pathname);

  const [showGeneralNotice, setShowGeneralNotice] = useState(false);
  const [peerTabs, setPeerTabs] = useState<MultiTabPeerInfo[]>([]);
  const [closeBlockedHint, setCloseBlockedHint] = useState(false);
  const [secondsToSwitch, setSecondsToSwitch] = useState(SAME_PAGE_REMINDER_SECONDS);
  const [reminderCycleCount, setReminderCycleCount] = useState(0);
  const [overwriteAlert, setOverwriteAlert] = useState<{ route: string; ts: number } | null>(null);

  const [tabIdentity, setTabIdentity] = useState<{ tabId: string; enteredRouteAt: number } | null>(null);

  const tabIdRef = useRef<string>('');
  const routeRef = useRef<string>(normalizedRoute);
  const enteredRouteAtRef = useRef<number>(0);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const remoteClaimsRef = useRef<RemoteInputClaim[]>([]);

  // Same-page lock triggers automatically whenever an earlier tab is open on the exact same route
  const lockingPeer = tabIdentity
    ? getEarlierSameRoutePeer(
        {
          tabId: tabIdentity.tabId,
          pathname: normalizedRoute,
          enteredRouteAt: tabIdentity.enteredRouteAt,
        },
        peerTabs
      )
    : null;
  const isSamePageLocked = !shouldSkipMultiTabPrompt(normalizedRoute) && lockingPeer !== null;

  // Broadcast route change whenever user navigates to a new page in this tab
  useEffect(() => {
    const prevRoute = routeRef.current;
    if (prevRoute !== normalizedRoute || enteredRouteAtRef.current === 0) {
      const now = Date.now();
      routeRef.current = normalizedRoute;
      enteredRouteAtRef.current = now;
      if (tabIdRef.current) {
        queueMicrotask(() => {
          setTabIdentity({ tabId: tabIdRef.current, enteredRouteAt: now });
        });
      }
      // Release previous page's input claims on route navigation
      if (channelRef.current && tabIdRef.current) {
        try {
          channelRef.current.postMessage({
            type: 'INPUT_RELEASE',
            tabId: tabIdRef.current,
          } satisfies TabSignalMessage);
          channelRef.current.postMessage({
            type: 'ROUTE_CHANGE',
            tabId: tabIdRef.current,
            pathname: normalizedRoute,
            enteredRouteAt: now,
          } satisfies TabSignalMessage);
        } catch {}
      }
      queueMicrotask(() => {
        setCloseBlockedHint(false);
        setSecondsToSwitch(SAME_PAGE_REMINDER_SECONDS);
        setReminderCycleCount(0);
      });
    }
  }, [normalizedRoute]);

  // Core BroadcastChannel multi-tab awareness + Same-Page Lock coordination
  useEffect(() => {
    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
      return;
    }

    if (!tabIdRef.current) {
      tabIdRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }
    if (enteredRouteAtRef.current === 0) {
      enteredRouteAtRef.current = Date.now();
    }

    const myTabId = tabIdRef.current;
    queueMicrotask(() => {
      setTabIdentity({ tabId: myTabId, enteredRouteAt: enteredRouteAtRef.current });
    });
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = channel;

    const handleMessage = (event: MessageEvent<TabSignalMessage>) => {
      const msg = event.data;
      if (!msg || msg.tabId === myTabId) return;

      if (msg.type === 'PING') {
        setPeerTabs((prev) => {
          const rest = prev.filter((p) => p.tabId !== msg.tabId);
          return [...rest, { tabId: msg.tabId, pathname: msg.pathname, enteredRouteAt: msg.enteredRouteAt }];
        });
        if (!shouldSkipMultiTabPrompt(routeRef.current)) {
          channel.postMessage({
            type: 'PONG',
            tabId: myTabId,
            pathname: routeRef.current,
            enteredRouteAt: enteredRouteAtRef.current,
          } satisfies TabSignalMessage);
        }
      } else if (msg.type === 'PONG' || msg.type === 'ROUTE_CHANGE') {
        if (shouldSkipMultiTabPrompt(msg.pathname)) {
          setPeerTabs((prev) => prev.filter((p) => p.tabId !== msg.tabId));
          return;
        }
        setPeerTabs((prev) => {
          const rest = prev.filter((p) => p.tabId !== msg.tabId);
          return [...rest, { tabId: msg.tabId, pathname: msg.pathname, enteredRouteAt: msg.enteredRouteAt }];
        });

        const approved = sessionStorage.getItem(TAB_ALLOWED_KEY) === 'true';
        if (
          msg.type === 'PONG' &&
          !approved &&
          !shouldSkipMultiTabPrompt(routeRef.current) &&
          normalizeRoutePath(msg.pathname) !== routeRef.current
        ) {
          setShowGeneralNotice(true);
        }
      } else if (msg.type === 'BYE') {
        setPeerTabs((prev) => {
          const next = prev.filter((p) => p.tabId !== msg.tabId);
          if (next.length === 0) {
            setShowGeneralNotice(false);
          }
          return next;
        });
        remoteClaimsRef.current = remoteClaimsRef.current.filter((c) => c.tabId !== msg.tabId);
      } else if (msg.type === 'INPUT_CLAIM') {
        const rest = remoteClaimsRef.current.filter(
          (c) => !(c.tabId === msg.tabId && c.fieldKey === msg.fieldKey)
        );
        if (msg.isPassword || msg.normalizedValue.length >= 2) {
          remoteClaimsRef.current = [
            ...rest,
            {
              tabId: msg.tabId,
              pathname: msg.pathname,
              fieldKey: msg.fieldKey,
              normalizedValue: msg.normalizedValue,
              isPassword: msg.isPassword,
              updatedAt: msg.updatedAt,
            },
          ];
        } else {
          remoteClaimsRef.current = rest;
        }
      } else if (msg.type === 'INPUT_RELEASE') {
        remoteClaimsRef.current = msg.fieldKey
          ? remoteClaimsRef.current.filter((c) => !(c.tabId === msg.tabId && c.fieldKey === msg.fieldKey))
          : remoteClaimsRef.current.filter((c) => c.tabId !== msg.tabId);
      }
    };

    channel.addEventListener('message', handleMessage);

    const pingTimer = setTimeout(() => {
      if (!shouldSkipMultiTabPrompt(routeRef.current)) {
        channel.postMessage({
          type: 'PING',
          tabId: myTabId,
          pathname: routeRef.current,
          enteredRouteAt: enteredRouteAtRef.current,
        } satisfies TabSignalMessage);
      }
    }, 150);

    const handleUnload = () => {
      try {
        channel.postMessage({
          type: 'BYE',
          tabId: myTabId,
          pathname: routeRef.current,
          enteredRouteAt: enteredRouteAtRef.current,
        } satisfies TabSignalMessage);
      } catch {}
    };

    window.addEventListener('beforeunload', handleUnload);

    return () => {
      clearTimeout(pingTimer);
      window.removeEventListener('beforeunload', handleUnload);
      handleUnload();
      channel.removeEventListener('message', handleMessage);
      channel.close();
      channelRef.current = null;
    };
  }, []);

  // 10-second reminder cycle while locked on the same page (NO logout!)
  useEffect(() => {
    if (!isSamePageLocked) {
      return;
    }

    const interval = setInterval(() => {
      setSecondsToSwitch((prev) => {
        if (prev <= 1) {
          setReminderCycleCount((c) => c + 1);
          return SAME_PAGE_REMINDER_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isSamePageLocked]);

  // Live Input Overwrite Protection across tabs (capture phase on document)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isInsideMainContent = (target: EventTarget | null): target is HTMLElement => {
      if (!(target instanceof HTMLElement)) return false;
      const mainEl = document.getElementById('main-content');
      return mainEl ? mainEl.contains(target) : true;
    };

    const getDescriptor = (el: HTMLElement) => {
      const input = el as HTMLInputElement;
      return {
        type: input.type || el.tagName.toLowerCase(),
        name: input.name,
        id: input.id,
        placeholder: 'placeholder' in input ? input.placeholder : undefined,
        ariaLabel: el.getAttribute('aria-label') || undefined,
        readOnly: 'readOnly' in input ? Boolean(input.readOnly) : false,
        disabled: 'disabled' in input ? Boolean(input.disabled) : false,
      };
    };

    const extractValue = (el: HTMLElement): string => {
      if (el instanceof HTMLInputElement) {
        if (el.type === 'checkbox' || el.type === 'radio') {
          return el.checked ? (el.value || 'checked') : '';
        }
        return el.value || '';
      }
      if (el instanceof HTMLSelectElement) {
        return el.value || '';
      }
      if (el instanceof HTMLTextAreaElement) {
        return el.value || '';
      }
      return '';
    };

    const checkAndBlockIfConflict = (el: HTMLElement, candidateValue: string, event: Event): boolean => {
      if (shouldSkipMultiTabPrompt(routeRef.current)) return false;
      const desc = getDescriptor(el);
      if (shouldExcludeFieldFromOverwriteGuard(desc)) return false;

      const fieldKey = getElementFieldKey(el);
      const isPassword = desc.type === 'password';
      const conflict = findConflictingRemoteClaim({
        myTabId: tabIdRef.current,
        myPathname: routeRef.current,
        fieldKey,
        value: candidateValue,
        isPassword,
        remoteClaims: remoteClaimsRef.current,
      });

      if (conflict) {
        event.preventDefault();
        event.stopPropagation();
        if ('stopImmediatePropagation' in event) {
          (event as Event).stopImmediatePropagation();
        }
        setOverwriteAlert({ route: conflict.pathname, ts: Date.now() });
        return true;
      }
      return false;
    };

    const publishClaim = (el: HTMLElement, value: string) => {
      if (!channelRef.current || !tabIdRef.current) return;
      if (shouldSkipMultiTabPrompt(routeRef.current)) return;
      const desc = getDescriptor(el);
      if (shouldExcludeFieldFromOverwriteGuard(desc)) return;

      const fieldKey = getElementFieldKey(el);
      const isPassword = desc.type === 'password';
      const normalizedValue = normalizeClaimValue(value, isPassword);

      try {
        if (!isPassword && normalizedValue.length < 2) {
          channelRef.current.postMessage({
            type: 'INPUT_RELEASE',
            tabId: tabIdRef.current,
            fieldKey,
          } satisfies TabSignalMessage);
        } else {
          channelRef.current.postMessage({
            type: 'INPUT_CLAIM',
            tabId: tabIdRef.current,
            pathname: routeRef.current,
            fieldKey,
            normalizedValue,
            isPassword,
            updatedAt: Date.now(),
          } satisfies TabSignalMessage);
        }
      } catch {}
    };

    const handleBeforeInput = (e: InputEvent) => {
      if (!isInsideMainContent(e.target)) return;
      const el = e.target;
      if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return;

      const current = el.value || '';
      const selStart = el.selectionStart ?? current.length;
      const selEnd = el.selectionEnd ?? current.length;
      const inserted = e.data ?? '';
      const nextVal = e.inputType.startsWith('delete')
        ? current.slice(0, Math.max(0, selStart - (selStart === selEnd ? 1 : 0))) + current.slice(selEnd)
        : current.slice(0, selStart) + inserted + current.slice(selEnd);

      checkAndBlockIfConflict(el, nextVal, e);
    };

    const handleInputOrChange = (e: Event) => {
      if (!isInsideMainContent(e.target)) return;
      const el = e.target;
      if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement)) {
        return;
      }
      const val = extractValue(el);
      const blocked = checkAndBlockIfConflict(el, val, e);
      if (!blocked) {
        publishClaim(el, val);
      }
    };

    const handleSubmit = (e: Event) => {
      if (!isInsideMainContent(e.target)) return;
      if (isSamePageLocked) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const form = e.target;
      if (form instanceof HTMLFormElement) {
        const fields = Array.from(form.elements);
        for (const field of fields) {
          if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) {
            const val = extractValue(field);
            if (checkAndBlockIfConflict(field, val, e)) {
              return;
            }
          }
        }
        // Clear claims after form submission succeeds
        if (channelRef.current && tabIdRef.current) {
          try {
            channelRef.current.postMessage({
              type: 'INPUT_RELEASE',
              tabId: tabIdRef.current,
            } satisfies TabSignalMessage);
          } catch {}
        }
      }
    };

    document.addEventListener('beforeinput', handleBeforeInput, true);
    document.addEventListener('change', handleInputOrChange, true);
    document.addEventListener('input', handleInputOrChange, true);
    document.addEventListener('submit', handleSubmit, true);

    return () => {
      document.removeEventListener('beforeinput', handleBeforeInput, true);
      document.removeEventListener('change', handleInputOrChange, true);
      document.removeEventListener('input', handleInputOrChange, true);
      document.removeEventListener('submit', handleSubmit, true);
    };
  }, [isSamePageLocked]);

  // Auto-dismiss live overwrite toast after 6 seconds
  useEffect(() => {
    if (!overwriteAlert) return;
    const t = setTimeout(() => setOverwriteAlert(null), 6000);
    return () => clearTimeout(t);
  }, [overwriteAlert]);

  const handleKeepThisTab = () => {
    try {
      sessionStorage.setItem(TAB_ALLOWED_KEY, 'true');
    } catch {}
    setShowGeneralNotice(false);
    setCloseBlockedHint(false);
  };

  const handleCloseDuplicateTab = () => {
    try {
      window.close();
    } catch {}
    setTimeout(() => {
      setCloseBlockedHint(true);
    }, 150);
  };

  const handleNavigateDifferentPage = (targetPath: string) => {
    try {
      sessionStorage.setItem(TAB_ALLOWED_KEY, 'true');
    } catch {}
    setShowGeneralNotice(false);
    router.push(targetPath);
  };

  if (shouldSkipMultiTabPrompt(normalizedRoute)) {
    return null;
  }

  const alternateRoutes = [
    { href: '/dashboard', label: isEn ? 'Dashboard' : 'ড্যাশবোর্ড' },
    { href: '/employees', label: isEn ? 'Employees' : 'কর্মকর্তাবৃন্দ' },
    { href: '/leave', label: isEn ? 'Leave' : 'ছুটির আবেদন' },
    { href: '/documents', label: isEn ? 'Documents' : 'আর্কাইভ' },
  ].filter((r) => r.href !== normalizedRoute);

  return (
    <>
      {/* 1. Live Input Overwrite Protection Toast */}
      {overwriteAlert && (
        <div
          role="alert"
          className="no-print fixed top-16 right-4 z-[9998] max-w-md bg-rose-50 dark:bg-rose-950/95 border-2 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-100 rounded-2xl shadow-2xl p-4 flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-200 font-sans"
        >
          <ShieldAlert size={20} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs leading-relaxed space-y-1">
            <p className="font-extrabold">
              {isEn ? 'Duplicate / Overwrite Input Blocked' : 'ডুপ্লিকেট / ওভাররাইট ইনপুট প্রতিরোধ করা হয়েছে'}
            </p>
            <p className="font-medium text-rose-800 dark:text-rose-200">
              {isEn
                ? `This input is already active in another tab (${getMultiTabRouteLabel(overwriteAlert.route, 'en')}). It was not accepted here to avoid overwriting.`
                : `ইতিমধ্যেই অন্য ট্যাবে (${getMultiTabRouteLabel(overwriteAlert.route, 'bn')}) এটি ইনপুট হিসেবে দেওয়া আছে। তথ্য ওভাররাইট এড়াতে এখানে ইনপুটটি গ্রহণ করা হয়নি।`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOverwriteAlert(null)}
            aria-label={isEn ? 'Close warning' : 'সতর্কবার্তা বন্ধ করুন'}
            className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-200 p-1 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* 2. Strict Non-Logout Same-Page Lock Overlay (Read-only lock while another earlier tab holds this exact route) */}
      {isSamePageLocked && lockingPeer && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="same-page-lock-title"
          className="no-print fixed inset-0 z-[9995] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4 animate-in fade-in duration-200 font-sans"
        >
          <div
            key={reminderCycleCount}
            className={`w-full max-w-lg bg-white dark:bg-slate-900 border-2 ${
              reminderCycleCount > 0
                ? 'border-rose-400 dark:border-rose-700'
                : 'border-amber-300 dark:border-amber-700/80'
            } rounded-2xl shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Lock size={22} />
                </div>
                <div>
                  <h3 id="same-page-lock-title" className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                    {isEn ? 'Same Page Locked (Active in Another Tab)' : 'একই পেজ লক করা হয়েছে (অন্য ট্যাবে চালু আছে)'}
                  </h3>
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-400 mt-0.5">
                    {getMultiTabRouteLabel(normalizedRoute, lang)}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed space-y-2">
              <p className="font-semibold flex items-start gap-2">
                <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'You cannot edit or stay active on the exact same page in two tabs simultaneously, so data cannot be overwritten. Please switch to a different page or close this duplicate tab.'
                    : 'ভিন্ন ট্যাবে একই পেজে কাজ করলে তথ্য ওভাররাইট হওয়ার ঝুঁকি থাকে—তাই লগআউট না করে এই ট্যাবটি লক রাখা হয়েছে। কাজ করতে অনুগ্রহ করে ভিন্ন পেজে যান অথবা এই ট্যাবটি বন্ধ করে প্রথম ট্যাবে ফিরে যান।'}
                </span>
              </p>
            </div>

            {/* 10-second gentle reminder counter (re-alerts without logging out) */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Clock size={14} className="text-amber-600 dark:text-amber-400" />
                {reminderCycleCount > 0
                  ? isEn
                    ? `Reminder #${reminderCycleCount + 1}: Please move to a different page (Session kept safe, no logout).`
                    : `পুনঃসতর্কতা #${formatNumber(reminderCycleCount + 1)}: অনুগ্রহ করে ভিন্ন পেজে যান (সেশন লগআউট করা হয়নি)।`
                  : isEn
                  ? 'Please switch to another page within 10s'
                  : 'অনুগ্রহ করে ১০ সেকেন্ডের মধ্যে ভিন্ন পেজে যান'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 font-mono">
                {formatNumber(secondsToSwitch)}s
              </span>
            </div>

            {/* Switch to a different page buttons */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {isEn ? 'Open a different page in this tab:' : 'এই ট্যাবে ভিন্ন কোনো পেজে যান:'}
              </p>
              <div className="flex flex-wrap gap-2">
                {alternateRoutes.map((r) => (
                  <button
                    key={r.href}
                    type="button"
                    onClick={() => handleNavigateDifferentPage(r.href)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800 text-xs font-bold cursor-pointer transition-colors"
                  >
                    <span>{r.label}</span>
                    <ArrowRight size={12} />
                  </button>
                ))}
              </div>
            </div>

            {closeBlockedHint && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-800 dark:text-rose-300">
                {isEn
                  ? 'Browser security prevented auto-closing this tab. Please click the × on the top tab bar to return to your original tab.'
                  : 'ব্রাউজারের নিরাপত্তার কারণে ট্যাবটি স্বয়ংক্রিয়ভাবে বন্ধ করা যায়নি। অনুগ্রহ করে উপরের ট্যাব বারের × চিহ্নে ক্লিক করে বন্ধ করুন এবং প্রথম ট্যাবে ফিরে যান।'}
              </div>
            )}

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={handleCloseDuplicateTab}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-slate-200 text-white dark:text-slate-900 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeftCircle size={14} />
                <span>{isEn ? 'Close This Duplicate Tab' : 'ডুপ্লিকেট ট্যাব বন্ধ করুন'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Non-Blocking Notice when opened on a DIFFERENT page */}
      {!isSamePageLocked && showGeneralNotice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="multi-tab-notice-title"
          className="no-print fixed inset-0 z-[9990] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4 animate-in fade-in duration-200 font-sans"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-800/70 rounded-2xl shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Layers size={22} />
                </div>
                <div>
                  <h3
                    id="multi-tab-notice-title"
                    className="text-base font-extrabold text-slate-900 dark:text-slate-100 leading-snug"
                  >
                    {isEn ? 'Portal Open in Another Tab' : 'পোর্টালটি অন্য ট্যাবে ইতিমধ্যে খোলা আছে'}
                  </h3>
                  <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
                    {isEn ? 'Multi-Tab Workspace Notice' : 'মাল্টি-ট্যাব ওয়ার্কস্পেস সতর্কতা'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleKeepThisTab}
                aria-label={isEn ? 'Keep this tab open and close notice' : 'এই ট্যাব চালু রেখে নোটিশ বন্ধ করুন'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 rounded-xl p-3.5">
              {createMultiTabNoticeMessage(peerTabs, lang)}
            </p>

            {closeBlockedHint && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-800 dark:text-amber-300">
                {isEn
                  ? 'Your browser prevented closing this tab automatically. Please close this tab manually from the top tab bar and switch back to your other tab.'
                  : 'ব্রাউজারের নিরাপত্তার কারণে ট্যাবটি স্বয়ংক্রিয়ভাবে বন্ধ করা যায়নি। অনুগ্রহ করে উপরের ট্যাব বারের × চিহ্নে ক্লিক করে এই ট্যাবটি বন্ধ করুন এবং আগের ট্যাবে ফিরে যান।'}
              </div>
            )}

            <div className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCloseDuplicateTab}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeftCircle size={14} />
                <span>{isEn ? 'Close This Tab' : 'এই ট্যাব বন্ধ করুন'}</span>
              </button>

              <button
                type="button"
                onClick={handleKeepThisTab}
                autoFocus
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md shadow-indigo-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CopyCheck size={14} />
                <span>{isEn ? 'Keep This Tab (Separate Task)' : 'আলাদা কাজের জন্য চালু রাখুন'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
