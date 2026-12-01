/**
 * Best-effort, per-process fixed-window rate limiter.
 *
 * Good enough to stop a single client from running up the AI bill on one
 * server. For multi-instance deployments, swap in a shared store (Redis, KV).
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 10_000) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    }
    return { ok: true, retryAfter: 0 };
  }
  bucket.count++;
  return { ok: bucket.count <= limit, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
}

/**
 * The caller's address, for rate-limit keys. Cloudflare sets CF-Connecting-IP
 * to the real client address and replaces any value the client sent.
 * X-Forwarded-For and X-Real-IP are never used: a client can put any value
 * there and get a fresh rate-limit bucket on every request.
 */
export function clientKey(req: Request): string {
  return req.headers.get("cf-connecting-ip")?.trim().slice(0, 64) || "local";
}
