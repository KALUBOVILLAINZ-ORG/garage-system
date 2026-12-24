/**
 * Small in-memory fixed-window rate limiter for API guards.
 * Per-process only: a real multi-instance deployment needs a shared
 * store or reverse-proxy limiting. Honest scaffolding, not a WAF.
 */
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): { allowed: boolean; retryAfterSeconds: number } {
  if (buckets.size > 10_000) buckets.clear(); // bound memory under flood
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (bucket.count >= limit) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function clientKey(request: Request, scope: string): string {
  // X-Forwarded-For is attacker-controlled unless a trusted reverse
  // proxy overwrites it. Trusting it by default lets one attacker mint
  // unlimited rate-limit identities (and lock out victims). Only honour
  // it with TRUST_PROXY=1 behind such a proxy.
  if (process.env.TRUST_PROXY === '1') {
    const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    if (forwarded && /^[0-9a-fA-F.:]{3,45}$/.test(forwarded)) return `${scope}:${forwarded}`;
  }
  return `${scope}:local`;
}

/**
 * Failure lockout with exponential backoff for login/track: after
 * `threshold` failures the key is locked for baseMs, doubling each
 * further failure up to maxMs. Success clears the counter.
 */
type FailBucket = { failures: number; lockedUntil: number };
const failBuckets = new Map<string, FailBucket>();

export function lockoutStatus(
  key: string,
  now = Date.now(),
): { locked: boolean; retryAfterSeconds: number } {
  const bucket = failBuckets.get(key);
  if (!bucket || bucket.lockedUntil <= now) {
    return { locked: false, retryAfterSeconds: 0 };
  }
  return { locked: true, retryAfterSeconds: Math.ceil((bucket.lockedUntil - now) / 1000) };
}

export function recordFailure(
  key: string,
  threshold = 5,
  baseMs = 30_000,
  maxMs = 15 * 60_000,
  now = Date.now(),
): void {
  if (failBuckets.size > 10_000) failBuckets.clear();
  const bucket = failBuckets.get(key) ?? { failures: 0, lockedUntil: 0 };
  bucket.failures += 1;
  if (bucket.failures >= threshold) {
    const backoff = Math.min(maxMs, baseMs * 2 ** (bucket.failures - threshold));
    bucket.lockedUntil = now + backoff;
  }
  failBuckets.set(key, bucket);
}

export function recordSuccess(key: string): void {
  failBuckets.delete(key);
}
