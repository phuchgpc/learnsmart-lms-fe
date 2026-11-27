/**
 * Rate limits of integration doc §1 (per tab; reload or `__mock.resetThrottles()` clears them).
 * Returns the seconds to wait when the limit is hit, otherwise null.
 */
const MINUTE = 60_000;

export const LIMITS = {
  login: {limit: 10, windowMs: MINUTE},
  passwordReset: {limit: 5, windowMs: 30 * MINUTE},
  passwordChange: {limit: 5, windowMs: 30 * MINUTE},
  invitation: {limit: 30, windowMs: MINUTE},
  upload: {limit: 30, windowMs: MINUTE},
} as const;

const hits = new Map<string, number[]>();

export function hit(bucket: keyof typeof LIMITS, key = 'ip'): number | null {
  const {limit, windowMs} = LIMITS[bucket];
  const id = `${bucket}:${key}`;
  const now = Date.now();
  const recent = (hits.get(id) ?? []).filter(time => now - time < windowMs);
  if (recent.length >= limit) {
    hits.set(id, recent);
    return Math.ceil((windowMs - (now - (recent[0] as number))) / 1000);
  }
  recent.push(now);
  hits.set(id, recent);
  return null;
}

/* Login lockout (django-axes): 5 wrong passwords for one email → locked 30 minutes. */

const failures = new Map<string, {count: number; lockedUntil: number}>();

export function isLocked(email: string): boolean {
  const entry = failures.get(email);
  return Boolean(entry && entry.lockedUntil > Date.now());
}

export function recordFailure(email: string): void {
  const entry = failures.get(email) ?? {count: 0, lockedUntil: 0};
  entry.count += 1;
  if (entry.count >= 5) {
    entry.lockedUntil = Date.now() + 30 * MINUTE;
    entry.count = 0;
  }
  failures.set(email, entry);
}

export function clearFailures(email: string): void {
  failures.delete(email);
}

export function resetThrottles(): void {
  hits.clear();
  failures.clear();
}
