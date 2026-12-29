import { describe, it, expect } from 'vitest';
import {
  shouldSkipMultiTabPrompt,
  getMultiTabRouteLabel,
  createMultiTabNoticeMessage,
} from '../multi-tab-channel';

describe('multi-tab-channel helpers', () => {
  it('skips multi-tab prompt on document preview and login routes', () => {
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
      [{ tabId: 't1', pathname: '/roster' }, { tabId: 't2', pathname: '/billing' }],
      'bn'
    );
    expect(bnMsg).toContain('লেট হলি নাইট অর্ডার');
    expect(bnMsg).toContain('বিল প্রস্তুতকরণ');

    const enMsg = createMultiTabNoticeMessage([{ tabId: 't1', pathname: '/leave' }], 'en');
    expect(enMsg).toContain('Leave Applications');
  });
});
