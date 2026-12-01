import { NextRequest, NextResponse } from "next/server";
import { tooManyHits } from "@/lib/memory-limit";
import { searchBrowseCategories } from "@/lib/prompt-store";
import { ipHash } from "@/lib/util";

export async function GET(req: NextRequest) {
  if (tooManyHits(`cat:${ipHash(req)}`, 60, 60_000)) {
    return NextResponse.json({ categories: [] }, { status: 429 });
  }
  const q = (req.nextUrl.searchParams.get("q") || "").trim().slice(0, 80);
  const categories = q.length < 2 ? [] : await searchBrowseCategories(q);
  return NextResponse.json(
    { categories: categories.map((c) => ({ slug: c.slug, name: c.name, emoji: c.emoji, groupName: c.groupName })) },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
