import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export const MAX_AUTH_ATTEMPTS = 3;
export const LOCKOUT_SECONDS = 180; // 3 minutos exactos (RN-03)

export interface RateLimitRecord {
  failed_attempts: number;
  locked_until: string | null;
}

export interface RateLimitCheck {
  blocked: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
}

export function evaluateRateLimit(record: RateLimitRecord | null, nowMs: number = Date.now()): RateLimitCheck {
  if (!record) {
    return { blocked: false, retryAfterSeconds: 0, remainingAttempts: MAX_AUTH_ATTEMPTS };
  }

  if (record.locked_until) {
    const lockedUntilMs = Date.parse(record.locked_until);
    if (!Number.isNaN(lockedUntilMs) && lockedUntilMs > nowMs) {
      return {
        blocked: true,
        retryAfterSeconds: Math.ceil((lockedUntilMs - nowMs) / 1000),
        remainingAttempts: 0,
      };
    }
    // El bloqueo expiró: el contador se reinicia limpiamente
    return { blocked: false, retryAfterSeconds: 0, remainingAttempts: MAX_AUTH_ATTEMPTS };
  }

  const remaining = Math.max(0, MAX_AUTH_ATTEMPTS - record.failed_attempts);
  return { blocked: false, retryAfterSeconds: 0, remainingAttempts: remaining };
}

export function computeNextFailureState(
  record: RateLimitRecord | null,
  nowMs: number = Date.now()
): { failed_attempts: number; locked_until: string | null; blocked: boolean; retryAfterSeconds: number; remainingAttempts: number } {
  const prevExpired =
    record?.locked_until !== null &&
    record?.locked_until !== undefined &&
    Date.parse(record.locked_until) <= nowMs;

  const baseCount = !record || prevExpired ? 0 : record.failed_attempts;
  const nextCount = baseCount + 1;

  if (nextCount >= MAX_AUTH_ATTEMPTS) {
    const lockedUntil = new Date(nowMs + LOCKOUT_SECONDS * 1000).toISOString();
    return {
      failed_attempts: nextCount,
      locked_until: lockedUntil,
      blocked: true,
      retryAfterSeconds: LOCKOUT_SECONDS,
      remainingAttempts: 0,
    };
  }

  return {
    failed_attempts: nextCount,
    locked_until: null,
    blocked: false,
    retryAfterSeconds: 0,
    remainingAttempts: MAX_AUTH_ATTEMPTS - nextCount,
  };
}

export function extractClientKey(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = req.headers.get('x-real-ip')?.trim();
  const raw = forwarded || realIp || 'local-dev';
  return 'ip:' + crypto.createHash('sha256').update(raw).digest('hex').slice(0, 24);
}

export function buildRateKeys(req: NextRequest, email?: string): string[] {
  const keys = [extractClientKey(req)];
  if (email) {
    keys.push('email:' + email.trim().toLowerCase());
  }
  return keys;
}

export async function checkRateLimits(keys: string[]): Promise<RateLimitCheck> {
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from('auth_rate_limits')
    .select('rate_key, failed_attempts, locked_until')
    .in('rate_key', keys);

  const nowMs = Date.now();
  let maxRetry = 0;
  let minRemaining = MAX_AUTH_ATTEMPTS;

  for (const row of data ?? []) {
    const res = evaluateRateLimit(row, nowMs);
    if (res.blocked && res.retryAfterSeconds > maxRetry) {
      maxRetry = res.retryAfterSeconds;
    }
    if (res.remainingAttempts < minRemaining) {
      minRemaining = res.remainingAttempts;
    }
  }

  if (maxRetry > 0) {
    return { blocked: true, retryAfterSeconds: maxRetry, remainingAttempts: 0 };
  }
  return { blocked: false, retryAfterSeconds: 0, remainingAttempts: minRemaining };
}

export async function recordAuthFailure(keys: string[]): Promise<RateLimitCheck> {
  const admin = createAdminSupabaseClient();
  const nowMs = Date.now();
  const { data } = await admin
    .from('auth_rate_limits')
    .select('rate_key, failed_attempts, locked_until')
    .in('rate_key', keys);

  const byKey = new Map((data ?? []).map((r) => [r.rate_key, r]));
  let maxRetry = 0;
  let minRemaining = MAX_AUTH_ATTEMPTS;

  for (const key of keys) {
    const next = computeNextFailureState(byKey.get(key) ?? null, nowMs);
    await admin.from('auth_rate_limits').upsert(
      {
        rate_key: key,
        failed_attempts: next.failed_attempts,
        locked_until: next.locked_until,
        updated_at: new Date(nowMs).toISOString(),
      },
      { onConflict: 'rate_key' }
    );
    if (next.blocked && next.retryAfterSeconds > maxRetry) {
      maxRetry = next.retryAfterSeconds;
    }
    if (next.remainingAttempts < minRemaining) {
      minRemaining = next.remainingAttempts;
    }
  }

  return {
    blocked: maxRetry > 0,
    retryAfterSeconds: maxRetry,
    remainingAttempts: maxRetry > 0 ? 0 : minRemaining,
  };
}

export async function clearRateLimits(keys: string[]): Promise<void> {
  const admin = createAdminSupabaseClient();
  await admin.from('auth_rate_limits').delete().in('rate_key', keys);
}
