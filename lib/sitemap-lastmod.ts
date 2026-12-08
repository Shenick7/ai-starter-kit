// Pure sitemap date helpers. The route and the data loader both go through
// these so a missing lastmod cannot drop the URL.

export function sitemapLastmod(value: Date | string | null | undefined, fallback: Date): string {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? fallback.toISOString() : value.toISOString();
  }
  if (typeof value === "string" && value) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? fallback.toISOString() : parsed.toISOString();
  }
  return fallback.toISOString();
}

export function categorySitemapEntries(
  siteUrl: string,
  rows: { slug: string; lastmod: Date | string | null | undefined }[],
  fallback: Date,
): { loc: string; lastmod: string }[] {
  return rows.map((row) => ({
    loc: `${siteUrl}/prompts/${row.slug}`,
    lastmod: sitemapLastmod(row.lastmod, fallback),
  }));
}
