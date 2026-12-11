// Public category pages show every prompt, 50 at a time.
// Page 1 is /prompts/[slug] (cached HTML, no query string).
// Later pages are /prompts/[slug]/p/[page], also cached.
// ?page=2 redirects there so the query form does not render the whole category.

export const PROMPT_PAGE_SIZE = 50;

export function categoryPageCount(promptCount: number, pageSize = PROMPT_PAGE_SIZE): number {
  if (!Number.isFinite(promptCount) || promptCount <= 0) return 1;
  return Math.max(1, Math.ceil(promptCount / pageSize));
}

export function categoryPageOffset(page: number, pageSize = PROMPT_PAGE_SIZE): number {
  const safe = Number.isInteger(page) && page > 0 ? page : 1;
  return (safe - 1) * pageSize;
}

/** 1 when raw is empty. null when the token is not a canonical page number. */
export function parsePromptPage(raw: string | undefined | null): number | null {
  if (raw == null || raw === "") return 1;
  if (!/^[1-9]\d{0,3}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= 9999 ? n : null;
}

export function categoryPromptHref(slug: string, page: number): string {
  if (!Number.isInteger(page) || page <= 1) return `/prompts/${slug}`;
  return `/prompts/${slug}/p/${page}`;
}

/**
 * How many pages the pager should announce.
 * A short last page (or the fallback file, which only holds the old free
 * sample) must not advertise empty pages past the rows we actually returned.
 */
export function visiblePageCount(input: {
  promptCount: number;
  page: number;
  promptsOnPage: number;
  hasNext: boolean;
  pageSize?: number;
}): number {
  const page = Number.isInteger(input.page) && input.page > 0 ? input.page : 1;
  const size = input.pageSize ?? PROMPT_PAGE_SIZE;
  if (!input.hasNext && input.promptsOnPage < size) return page;
  return Math.max(categoryPageCount(input.promptCount, size), page + (input.hasNext ? 1 : 0));
}
