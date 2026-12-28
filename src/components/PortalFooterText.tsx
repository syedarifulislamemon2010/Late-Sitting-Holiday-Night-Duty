'use client';

import { useSyncExternalStore } from 'react';
import { toBanglaDigits } from '@/lib/bengali-converter';
import { useLanguage } from '@/context/LanguageContext';

const emptySubscribe = () => () => {};

/**
 * Renders the portal footer label with the current year in Bengali or English digits,
 * updating automatically each calendar year and adapting to the selected UI language.
 */
export function PortalFooterText() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const rawYear = new Date().getFullYear();

  const year = useSyncExternalStore(
    emptySubscribe,
    () => (isEn ? String(rawYear) : toBanglaDigits(rawYear)),
    () => (isEn ? String(rawYear) : toBanglaDigits(rawYear))
  );

  return (
    <span suppressHydrationWarning>
      {isEn ? `Online Banking Department | ${year}` : `অনলাইন ব্যাংকিং ডিপার্টমেন্ট | ${year}`}
    </span>
  );
}
