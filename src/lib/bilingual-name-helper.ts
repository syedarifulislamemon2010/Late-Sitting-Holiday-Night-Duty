import { sql } from 'drizzle-orm';
import type { DbExecutor } from './db';
import logger from './logger';

/**
 * Returns true if the given text contains any Bengali Unicode characters (U+0980..U+09FF).
 */
export function hasBengaliText(value?: string | null): boolean {
  return !!value && /[\u0980-\u09FF]/.test(value);
}

/**
 * Returns true if the given text contains any ASCII Latin letters (A-Z / a-z).
 */
export function hasLatinText(value?: string | null): boolean {
  return !!value && /[A-Za-z]/.test(value);
}

export interface ResolvedUserNameFields {
  nameBn: string;
  nameEn: string;
  primaryScript: 'bn' | 'en';
}

/**
 * Splits a stored User record (`name`, `nameEn`) into Bangla & English fields
 * while detecting which script was the original primary name.
 */
export function resolveUserNameFields(user: {
  name?: string | null;
  nameEn?: string | null;
}): ResolvedUserNameFields {
  const rawName = (user.name || '').trim();
  const rawNameEn = (user.nameEn || '').trim();

  if (hasBengaliText(rawName)) {
    return {
      nameBn: rawName,
      nameEn: rawNameEn,
      primaryScript: 'bn',
    };
  }

  // If the primary `name` is purely English/non-Bengali (e.g., "System Admin"),
  // treat it as the English name and leave the Bangla extra field ready to fill.
  return {
    nameBn: '',
    nameEn: rawNameEn || rawName,
    primaryScript: 'en',
  };
}

/**
 * Normalizes incoming Bangla & English user name inputs into database columns (`name`, `nameEn`).
 * Guarantees `name` (NOT NULL in User schema) always holds a valid non-empty value,
 * preferring Bangla when both scripts exist, and never losing an English-only name.
 */
export function normalizeUserBilingualNames(
  input: { name?: string | null; nameEn?: string | null },
  existing?: { name?: string | null; nameEn?: string | null }
): { name: string; nameEn: string | null } {
  const rawInputBn = typeof input.name === 'string' ? input.name.trim() : undefined;
  const rawInputEn = typeof input.nameEn === 'string' ? input.nameEn.trim() : input.nameEn === null ? '' : undefined;

  const existingResolved = existing
    ? resolveUserNameFields(existing)
    : { nameBn: '', nameEn: '', primaryScript: 'bn' as const };

  let bnCandidate = rawInputBn !== undefined ? rawInputBn : existingResolved.nameBn;
  let enCandidate = rawInputEn !== undefined ? rawInputEn : existingResolved.nameEn;

  // Backward compatibility: if an older caller passed an English name inside `name`
  // with no Bengali script and no separate `nameEn`, preserve it as English.
  if (bnCandidate && !hasBengaliText(bnCandidate) && hasLatinText(bnCandidate) && !enCandidate) {
    enCandidate = bnCandidate;
    bnCandidate = '';
  }

  const finalName = bnCandidate || enCandidate || (existing?.name || '').trim();
  const finalNameEn = enCandidate || (!hasBengaliText(finalName) && hasLatinText(finalName) ? finalName : null);

  return {
    name: finalName,
    nameEn: finalNameEn || null,
  };
}

let userSchemaEnsured = false;

/**
 * Idempotent schema guard ensuring "User"."nameEn" exists before Drizzle queries run,
 * preventing runtime errors if code is deployed prior to running `drizzle-kit push`.
 */
export async function ensureUserNameEnColumn(dbExecutor: DbExecutor): Promise<void> {
  if (userSchemaEnsured) return;
  if (!dbExecutor || typeof dbExecutor.execute !== 'function') {
    userSchemaEnsured = true;
    return;
  }
  try {
    await dbExecutor.execute(sql`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "nameEn" text`);
    userSchemaEnsured = true;
  } catch (err) {
    logger.warn('[Schema Guard] Failed to ensure User.nameEn column:', err);
  }
}
