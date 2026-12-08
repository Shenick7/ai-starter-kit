/**
 * Slugs that static routes under /prompts already own. A future category
 * with one of these slugs would be shadowed. Reported for ingest; not a
 * schema change. None of these slugs are categories in the live sitemap
 * as of 8 Dec 2026.
 */
export const RESERVED_PROMPT_SLUGS = [
  "groups",
  "group",
  "browse",
  "collections",
  "search",
  "how-many-ai-prompts",
  "generator",
] as const;

const PUBLIC_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Unknown, incomplete, or non-lowercase category URLs are real 404s. */
export function categoryStatus(slug: string, found: boolean): 200 | 404 {
  if (!PUBLIC_SLUG.test(slug)) return 404;
  if ((RESERVED_PROMPT_SLUGS as readonly string[]).includes(slug)) return 404;
  return found ? 200 : 404;
}

export function groupPageStatus(groupFound: boolean, page: number, pageCount: number): 200 | 404 {
  if (!groupFound || pageCount < 1) return 404;
  if (!Number.isInteger(page) || page < 1 || page > pageCount) return 404;
  return 200;
}
