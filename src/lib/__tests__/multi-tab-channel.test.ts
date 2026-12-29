import { describe, it, expect } from 'vitest';
import {
  shouldSkipMultiTabPrompt,
  getMultiTabRouteLabel,
  createMultiTabNoticeMessage,
  getEarlierSameRoutePeer,
  shouldExcludeFieldFromOverwriteGuard,
  findConflictingRemoteClaim,
} from '../multi-tab-channel';

describe('multi-tab-channel helpers', () => {
  it('skips multi-tab prompt and same-page lock on document preview and login routes', () => {
    expect(shouldSkipMultiTabPrompt('/documents/preview')).toBe(true);
    expect(shouldSkipMultiTabPrompt('/login')).toBe(true);
    expect(shouldSkipMultiTabPrompt('/dashboard')).toBe(false);
    expect(shouldSkipMultiTabPrompt('/roster')).toBe(false);
  });

  it('resolves readable route labels in both Bangla and English', () => {
    expect(getMultiTabRouteLabel('/roster', 'bn')).toBe('লেট হলি নাইট অর্ডার');
    expect(getMultiTabRouteLabel('/roster', 'en')).toBe('Duty Orders & Roster');
    expect(getMultiTabRouteLabel('/custom/path', 'en')).toBe('/custom/path');
  });

  it('builds informative non-blocking multi-tab messages with active peer routes', () => {
    const bnMsg = createMultiTabNoticeMessage(
      [
        { tabId: 't1', pathname: '/roster', enteredRouteAt: 100 },
        { tabId: 't2', pathname: '/billing', enteredRouteAt: 200 },
      ],
      'bn'
    );
    expect(bnMsg).toContain('লেট হলি নাইট অর্ডার');
    expect(bnMsg).toContain('বিল প্রস্তুতকরণ');

    const enMsg = createMultiTabNoticeMessage([{ tabId: 't1', pathname: '/leave', enteredRouteAt: 100 }], 'en');
    expect(enMsg).toContain('Leave Applications');
  });

  it('locks newer tab on the exact same route while keeping the original owner tab unlocked', () => {
    const ownerTab = { tabId: 'tab-a', pathname: '/roster', enteredRouteAt: 1000 };
    const duplicateTab = { tabId: 'tab-b', pathname: '/roster/', enteredRouteAt: 2000 };
    const differentPageTab = { tabId: 'tab-c', pathname: '/leave', enteredRouteAt: 3000 };

    expect(getEarlierSameRoutePeer(ownerTab, [duplicateTab, differentPageTab])).toBeNull();
    expect(getEarlierSameRoutePeer(duplicateTab, [ownerTab, differentPageTab])?.tabId).toBe('tab-a');
    expect(getEarlierSameRoutePeer(differentPageTab, [ownerTab, duplicateTab])).toBeNull();
  });

  it('excludes global search/filter controls from input overwrite protection', () => {
    expect(shouldExcludeFieldFromOverwriteGuard({ type: 'search', placeholder: 'Search' })).toBe(true);
    expect(shouldExcludeFieldFromOverwriteGuard({ type: 'text', placeholder: 'কর্মকর্তার নাম দিয়ে খুঁজুন...' })).toBe(true);
    expect(shouldExcludeFieldFromOverwriteGuard({ type: 'text', id: 'bankId', placeholder: '026799' })).toBe(false);
    expect(shouldExcludeFieldFromOverwriteGuard({ type: 'text', id: 'readonly_x', readOnly: true })).toBe(true);
  });

  it('detects duplicate live inputs from another tab to prevent overwrites without leaking password values', () => {
    const now = 10_000;
    const claims = [
      {
        tabId: 'tab-1',
        pathname: '/leave',
        fieldKey: 'bankId',
        normalizedValue: '026799',
        isPassword: false,
        updatedAt: now - 1000,
      },
      {
        tabId: 'tab-1',
        pathname: '/leave',
        fieldKey: 'pwd',
        normalizedValue: '',
        isPassword: true,
        updatedAt: now - 500,
      },
    ];

    const duplicate = findConflictingRemoteClaim({
      myTabId: 'tab-2',
      myPathname: '/my-portal',
      fieldKey: 'bankId',
      value: ' 026799 ',
      remoteClaims: claims,
      now,
    });
    expect(duplicate?.tabId).toBe('tab-1');

    const nonDuplicate = findConflictingRemoteClaim({
      myTabId: 'tab-2',
      myPathname: '/my-portal',
      fieldKey: 'bankId',
      value: '034269',
      remoteClaims: claims,
      now,
    });
    expect(nonDuplicate).toBeNull();

    const sameTabIgnored = findConflictingRemoteClaim({
      myTabId: 'tab-1',
      myPathname: '/leave',
      fieldKey: 'bankId',
      value: '026799',
      remoteClaims: claims,
      now,
    });
    expect(sameTabIgnored).toBeNull();
  });
});
