// Google's limit is 50,000 URLs and 50 MB per sitemap file, and 50,000
// files in one sitemap index. 45,000 leaves room for the XML wrapper.
export const SITEMAP_URL_LIMIT = 45_000;

export function sitemapIdsForCount(urlCount: number): { id: number }[] {
  const count = Math.max(0, Math.floor(urlCount));
  const n = Math.max(1, Math.ceil(count / SITEMAP_URL_LIMIT));
  if (n > 50_000) {
    throw new Error(`Sitemap index would need ${n} files, above the 50,000 file limit.`);
  }
  return Array.from({ length: n }, (_, id) => ({ id }));
}

export function sliceSitemap<T>(urls: T[], id: number): T[] {
  if (!Number.isInteger(id) || id < 0) return [];
  const start = id * SITEMAP_URL_LIMIT;
  return urls.slice(start, start + SITEMAP_URL_LIMIT);
}
