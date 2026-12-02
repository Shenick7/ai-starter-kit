import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

// POST /api/revalidate — refresh the prompt caches after a daily load.
// Protected by REVALIDATE_SECRET (an environment variable; creating it needs
// Shenick's OK first — it is NOT set by this PR). Call it once after each
// daily load, not once per batch.
//   curl -X POST https://aikitstart.com/api/revalidate \
//     -H "Authorization: Bearer $REVALIDATE_SECRET" \
//     -H "Content-Type: application/json" -d '{}'
// Body (optional): { "tags": ["prompt-stats", ...] } — a subset of the
// allowed tags below. Default: all prompt tags.
// The homepage and /world-record read getPromptStats() directly (60s
// in-memory memo, 300s page revalidate), so their paths are revalidated
// here too; the /prompts caches are tag-based (see the unstable_cache
// calls in app/prompts/page.tsx and app/prompts/[category]/page.tsx).

const ALLOWED_TAGS = ["prompt-stats", "prompt-groups", "prompt-category", "prompt-preview"] as const;
const PATHS = ["/", "/prompts", "/world-record"];

function secretMatches(provided: string | undefined): boolean {
  const expected = process.env.REVALIDATE_SECRET || "";
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization") || "";
  const headerSecret = auth.startsWith("Bearer ") ? auth.slice(7) : undefined;
  let bodySecret: string | undefined;
  let bodyTags: unknown;
  try {
    const body = (await req.json().catch(() => ({}))) as { secret?: unknown; tags?: unknown };
    if (typeof body.secret === "string") bodySecret = body.secret;
    bodyTags = body.tags;
  } catch {
    // Empty or non-JSON body is fine; the header secret is enough.
  }
  if (!secretMatches(headerSecret ?? bodySecret)) {
    return NextResponse.json({ error: "bad revalidate secret" }, { status: 401 });
  }
  const tags: string[] =
    Array.isArray(bodyTags) && bodyTags.length > 0
      ? bodyTags.filter((t): t is string => typeof t === "string" && (ALLOWED_TAGS as readonly string[]).includes(t))
      : [...ALLOWED_TAGS];
  if (tags.length === 0) {
    return NextResponse.json({ error: "no valid tags" }, { status: 400 });
  }
  // Next.js 16: revalidateTag requires a cacheLife profile as the second
  // argument. "max" is the recommended profile — stale content is served
  // while the fresh data loads in the background (the old behaviour).
  for (const tag of tags) revalidateTag(tag, "max");
  // Next.js 16 requires the second argument ("page" | "layout").
  for (const path of PATHS) revalidatePath(path, "page");
  return NextResponse.json({ revalidated: true, tags, paths: PATHS });
}
