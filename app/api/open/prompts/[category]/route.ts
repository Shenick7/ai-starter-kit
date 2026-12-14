import { publicRetryAfter } from "@/lib/public-rate-limit";
import { NextResponse } from "next/server";
import { cachedJsonHeaders, openCorsHeaders, openErrorBody, openErrorHeaders } from "@/lib/open-http";
import { JSON_CACHE_CONTROL } from "@/lib/open-license";
import { loadPromptsFeed } from "@/lib/open-load";

export const maxDuration = 60;

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: openCorsHeaders("GET, OPTIONS") });
}

export async function GET(_req: Request, ctx: { params: Promise<{ category: string }> }) {
  const retry = publicRetryAfter(_req, "open");
  if (retry) return NextResponse.json(openErrorBody("Too many requests. Try again later."), { status: 429, headers: { ...openErrorHeaders(), "Retry-After": String(retry) } });
  const { category } = await ctx.params;
  const loaded = await loadPromptsFeed(category);
  if (!loaded.ok) {
    const error = loaded.status === 404 ? "Category not found." : "The library is busy. Try again.";
    return NextResponse.json(openErrorBody(error), { status: loaded.status, headers: openErrorHeaders() });
  }
  return NextResponse.json(loaded.body, { headers: cachedJsonHeaders(JSON_CACHE_CONTROL) });
}
