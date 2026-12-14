import { publicRetryAfter } from "@/lib/public-rate-limit";
import { NextRequest, NextResponse } from "next/server";
import { parseLimit, parsePage } from "@/lib/open-feed";
import { cachedJsonHeaders, openCorsHeaders, openErrorBody, openErrorHeaders } from "@/lib/open-http";
import { JSON_CACHE_CONTROL } from "@/lib/open-license";
import { loadCategoriesFeed } from "@/lib/open-load";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: openCorsHeaders("GET, OPTIONS") });
}

export async function GET(req: NextRequest) {
  const retry = publicRetryAfter(req, "open");
  if (retry) return NextResponse.json(openErrorBody("Too many requests. Try again later."), { status: 429, headers: { ...openErrorHeaders(), "Retry-After": String(retry) } });
  const page = parsePage(req.nextUrl.searchParams.get("page"));
  const limit = parseLimit(req.nextUrl.searchParams.get("limit"), 50, 100);
  const loaded = await loadCategoriesFeed(page, limit);
  if (!loaded.ok) {
    return NextResponse.json(openErrorBody("The library is busy. Try again."), {
      status: loaded.status,
      headers: openErrorHeaders(),
    });
  }
  return NextResponse.json(loaded.body, { headers: cachedJsonHeaders(JSON_CACHE_CONTROL) });
}
