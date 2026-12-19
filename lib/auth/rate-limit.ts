type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/** In-memory limiter. Fine for one app instance (this PC, or one Railway service). */
export function rateLimit(key: string, limit = 10, windowMs = 15 * 60 * 1000): { ok: boolean } {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (current.count >= limit) {
    return { ok: false };
  }
  current.count += 1;
  return { ok: true };
}

export function resetRateLimits(): void {
  buckets.clear();
}
