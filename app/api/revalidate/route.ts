import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";

export const dynamic = "force-dynamic";

// Revalidates the public prompt caches after a data load (import, retire,
// refill). Protected by REVALIDATE_SECRET (Bearer). The secret is not in
// this repo; create it as an environment variable (needs Shenick's OK)
// before this endpoint can be used.
const PROMPT_TAGS = [
  "prompt-stats",
  "prompt-groups",
  "prompt-group-page",
  "prompt-category-search",
  "prompt-search",
  "prompt-category",
  "prompt-preview",
  "prompt-sitemap",
];

export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET || "";
  const auth = req.headers.get("authorization") || "";
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  // expire: 0 drops each tagged entry at once, so the next request after a
  // data load sees fresh data instead of one more stale render.
  for (const tag of PROMPT_TAGS) revalidateTag(tag, { expire: 0 });
  revalidatePath("/prompts");
  revalidatePath("/largest-ai-prompt-library");
  revalidatePath("/largest-ai-prompt-library/methodology");
  revalidatePath("/");
  return NextResponse.json({ ok: true, tags: PROMPT_TAGS });
}
