'use client';

import { useSyncExternalStore } from 'react';
import { toBanglaDigits } from '@/lib/bengali-converter';

const emptySubscribe = () => () => {};

/**
 * Renders the portal footer label with the current year in Bengali digits
 * (e.g., "অনলাইন ব্যাংকিং ডিপার্টমেন্ট | ২০২৬"), updating automatically each calendar year.
 */
export function PortalFooterText() {
  const year = useSyncExternalStore(
    emptySubscribe,
    () => toBanglaDigits(new Date().getFullYear()),
    () => toBanglaDigits(new Date().getFullYear())
  );

  return (
    <span suppressHydrationWarning>
      অনলাইন ব্যাংকিং ডিপার্টমেন্ট | {year}
    </span>
  );
}
