import { NextRequest, NextResponse } from "next/server";
import { parseLimit } from "@/lib/open-feed";
import { cachedJsonHeaders, openCorsHeaders, openErrorBody, openErrorHeaders } from "@/lib/open-http";
import { SEARCH_CACHE_CONTROL } from "@/lib/open-license";
import { loadSearchFeed } from "@/lib/open-load";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: openCorsHeaders("GET, OPTIONS") });
}

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("q") || "";
  const limit = parseLimit(req.nextUrl.searchParams.get("limit"), 20, 50);
  const loaded = await loadSearchFeed(query, limit);
  if (!loaded.ok) {
    return NextResponse.json(openErrorBody("The library is busy. Try again."), {
      status: loaded.status,
      headers: openErrorHeaders(),
    });
  }
  return NextResponse.json(loaded.body, { headers: cachedJsonHeaders(SEARCH_CACHE_CONTROL) });
}
