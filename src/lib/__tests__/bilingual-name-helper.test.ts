import { describe, it, expect } from 'vitest';
import {
  hasBengaliText,
  hasLatinText,
  resolveUserNameFields,
  normalizeUserBilingualNames,
} from '../bilingual-name-helper';

describe('bilingual-name-helper', () => {
  it('detects Bengali and Latin scripts accurately', () => {
    expect(hasBengaliText('জনাব দেবাশীষ কুমার দে')).toBe(true);
    expect(hasBengaliText('System Admin')).toBe(false);
    expect(hasLatinText('System Admin')).toBe(true);
    expect(hasLatinText('দেবাশীষ কুমার দে')).toBe(false);
  });

  it('resolves Bangla-primary users with an extra English field', () => {
    expect(resolveUserNameFields({ name: 'জনাব মোঃ মারুফ হোসেন', nameEn: null })).toEqual({
      nameBn: 'জনাব মোঃ মারুফ হোসেন',
      nameEn: '',
      primaryScript: 'bn',
    });

    expect(
      resolveUserNameFields({ name: 'জনাব মোঃ মারুফ হোসেন', nameEn: 'Md. Maruf Hossain' })
    ).toEqual({
      nameBn: 'জনাব মোঃ মারুফ হোসেন',
      nameEn: 'Md. Maruf Hossain',
      primaryScript: 'bn',
    });
  });

  it('resolves English-primary users with an extra Bangla field ready to fill', () => {
    expect(resolveUserNameFields({ name: 'System Admin', nameEn: null })).toEqual({
      nameBn: '',
      nameEn: 'System Admin',
      primaryScript: 'en',
    });

    expect(resolveUserNameFields({ name: 'System Admin', nameEn: 'System Admin' })).toEqual({
      nameBn: '',
      nameEn: 'System Admin',
      primaryScript: 'en',
    });
  });

  it('normalizes saving Bangla + extra English name cleanly', () => {
    expect(
      normalizeUserBilingualNames({
        name: 'জনাব দেবাশীষ কুমার দে',
        nameEn: 'Debashish Kumar Dey',
      })
    ).toEqual({
      name: 'জনাব দেবাশীষ কুমার দে',
      nameEn: 'Debashish Kumar Dey',
    });
  });

  it('normalizes saving English-only user and later adding extra Bangla name', () => {
    // Creating / updating an English-only user
    expect(
      normalizeUserBilingualNames({
        name: '',
        nameEn: 'System Admin',
      })
    ).toEqual({
      name: 'System Admin',
      nameEn: 'System Admin',
    });

    // Adding Bangla name afterwards keeps both intact
    expect(
      normalizeUserBilingualNames(
        { name: 'সিস্টেম অ্যাডমিন', nameEn: 'System Admin' },
        { name: 'System Admin', nameEn: 'System Admin' }
      )
    ).toEqual({
      name: 'সিস্টেম অ্যাডমিন',
      nameEn: 'System Admin',
    });
  });
});
