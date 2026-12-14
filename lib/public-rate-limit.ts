import { createHmac, randomBytes } from "node:crypto";

// Best-effort per-instance protection; not a distributed quota.
export function makeLimiter(limit: number, windowMs = 60_000, capacity = 10_000) {
  const buckets = new Map<string, { count: number; until: number }>();
  return (key: string, now = Date.now()): number => {
    let b = buckets.get(key);
    if (!b || b.until <= now) {
      if (buckets.size >= capacity) {
        for (const [k, v] of buckets) if (v.until <= now) buckets.delete(k);
        if (buckets.size >= capacity && !buckets.has(key)) return Math.ceil(windowMs / 1000);
      }
      b = { count: 0, until: now + windowMs };
      buckets.set(key, b);
    }
    if (b.count >= limit) return Math.max(1, Math.ceil((b.until - now) / 1000));
    b.count++;
    return 0;
  };
}
const salt = process.env.IP_HASH_SALT || randomBytes(32);
const open = makeLimiter(60);
const mcp = makeLimiter(60);
export function publicRetryAfter(req: Request, scope: "open" | "mcp") {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const key = createHmac("sha256", salt).update(ip).digest("hex");
  return (scope === "open" ? open : mcp)(key);
}
