// Per-instance limit. On Vercel each running function has its own map, so this
// slows a burst against one instance. It does not need Redis. Form routes that
// must survive a cold start still use the database limiter in lib/ratelimit.ts.

const buckets = new Map<string, number[]>();

export function tooManyHits(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    buckets.set(key, recent);
    return true;
  }
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > 5000) {
    const oldest = buckets.keys().next().value;
    if (oldest) buckets.delete(oldest);
  }
  return false;
}
