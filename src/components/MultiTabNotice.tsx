'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { CopyCheck, Layers, X, ArrowLeftCircle } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import {
  MultiTabPeerInfo,
  createMultiTabNoticeMessage,
  shouldSkipMultiTabPrompt,
} from '@/lib/multi-tab-channel';

const CHANNEL_NAME = 'jb_portal_multi_tab_channel';
const TAB_ALLOWED_KEY = 'jb_multi_tab_allowed';

interface TabSignalMessage {
  type: 'PING' | 'PONG' | 'BYE';
  tabId: string;
  pathname: string;
}

export default function MultiTabNotice() {
  const pathname = usePathname();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const [showNotice, setShowNotice] = useState(false);
  const [peerTabs, setPeerTabs] = useState<MultiTabPeerInfo[]>([]);
  const [closeBlockedHint, setCloseBlockedHint] = useState(false);

  const tabIdRef = useRef<string>('');
  const pathnameRef = useRef<string>(pathname || '/dashboard');

  useEffect(() => {
    pathnameRef.current = pathname || '/dashboard';
  }, [pathname]);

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

    const myTabId = tabIdRef.current;
    const channel = new BroadcastChannel(CHANNEL_NAME);
    const alreadyApprovedThisTab = sessionStorage.getItem(TAB_ALLOWED_KEY) === 'true';
    const skipForRoute = shouldSkipMultiTabPrompt(pathnameRef.current);

    const handleMessage = (event: MessageEvent<TabSignalMessage>) => {
      const msg = event.data;
      if (!msg || msg.tabId === myTabId) return;

      if (msg.type === 'PING') {
        if (!shouldSkipMultiTabPrompt(pathnameRef.current)) {
          channel.postMessage({
            type: 'PONG',
            tabId: myTabId,
            pathname: pathnameRef.current,
          } satisfies TabSignalMessage);
        }
      } else if (msg.type === 'PONG') {
        if (shouldSkipMultiTabPrompt(msg.pathname)) return;
        if (sessionStorage.getItem(TAB_ALLOWED_KEY) === 'true' || shouldSkipMultiTabPrompt(pathnameRef.current)) {
          return;
        }
        setPeerTabs((prev) => {
          const withoutSame = prev.filter((p) => p.tabId !== msg.tabId);
          return [...withoutSame, { tabId: msg.tabId, pathname: msg.pathname }];
        });
        setShowNotice(true);
      } else if (msg.type === 'BYE') {
        setPeerTabs((prev) => {
          const next = prev.filter((p) => p.tabId !== msg.tabId);
          if (next.length === 0) {
            setShowNotice(false);
          }
          return next;
        });
      }
    };

    channel.addEventListener('message', handleMessage);

    let pingTimer: ReturnType<typeof setTimeout> | null = null;
    if (!alreadyApprovedThisTab && !skipForRoute) {
      pingTimer = setTimeout(() => {
        channel.postMessage({
          type: 'PING',
          tabId: myTabId,
          pathname: pathnameRef.current,
        } satisfies TabSignalMessage);
      }, 180);
    }

    const handleUnload = () => {
      try {
        channel.postMessage({
          type: 'BYE',
          tabId: myTabId,
          pathname: pathnameRef.current,
        } satisfies TabSignalMessage);
      } catch {}
    };

    window.addEventListener('beforeunload', handleUnload);

    return () => {
      if (pingTimer) clearTimeout(pingTimer);
      window.removeEventListener('beforeunload', handleUnload);
      handleUnload();
      channel.removeEventListener('message', handleMessage);
      channel.close();
    };
  }, []);

  if (!showNotice || shouldSkipMultiTabPrompt(pathname)) {
    return null;
  }

  const handleKeepThisTab = () => {
    try {
      sessionStorage.setItem(TAB_ALLOWED_KEY, 'true');
    } catch {}
    setShowNotice(false);
    setCloseBlockedHint(false);
  };

  const handleCloseDuplicateTab = () => {
    try {
      window.close();
    } catch {}
    // Browsers only allow window.close() on script-opened tabs; show a clear manual hint otherwise
    setTimeout(() => {
      setCloseBlockedHint(true);
    }, 150);
  };

  return (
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

        <p className="text-xs text-amber-700 dark:text-amber-300 font-medium leading-relaxed px-1">
          {isEn
            ? 'Tip: Avoid editing the exact same office order, bill, or application in two tabs at the same time so updates are not overwritten.'
            : 'পরামর্শ: একই অফিস আদেশ, বিল বা ছুটির আবেদন একসাথে দুই ট্যাবে এডিট না করাই উত্তম, এতে শেষের সেভ করা তথ্য আগের পরিবর্তনকে ওভাররাইট করে না।'}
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
  );
}
