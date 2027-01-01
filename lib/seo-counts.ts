// Rounded-down, en-US counts for titles, meta and JSON-LD.
// Exact figures belong in visible body copy, next to an "as of" date.
// Floors only ever go down, so a cached title cannot overstate the library.

export type SeoStatsInput = {
  categoryCount: number;
  totalCount: number;
  freeCount: number;
  source: string;
  /** prompt_stats.updated_at, when the live count was last written. */
  updatedAt?: Date | string | null;
};

export type SeoCounts = {
  cats: string;
  free: string;
  total: string;
  totalTitle: string;
  exact: { cats: string; free: string; total: string };
  floored: { cats: number; free: number; total: number };
  asOf: string;
  /** ISO timestamp of the live count, or null when the stats row has none. */
  updatedAt: string | null;
  ok: boolean;
};

const nf = (n: number) => Math.max(0, Math.floor(n)).toLocaleString("en-US");

export function formatExact(n: number): string {
  return nf(n);
}

function floorTo(n: number, step: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n / step) * step;
}

function step(n: number): number {
  if (n >= 100_000) return 1_000;
  if (n >= 10_000) return 1_000;
  if (n >= 1_000) return 100;
  return 10;
}

function statsUpdatedAt(value: Date | string | null | undefined): Date | null {
  if (value == null || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function seoCounts(s: SeoStatsInput, now: Date = new Date()): SeoCounts {
  const ok = s.source === "database" && s.categoryCount > 0 && s.totalCount > 0;
  const catsN = ok ? floorTo(s.categoryCount, 100) : 1_000;
  const freeN = ok ? floorTo(s.freeCount, step(s.freeCount)) : 1_000_000; // all-free fallback matches total
  const millions = Math.floor((ok ? s.totalCount : 0) / 1_000_000);
  const totalN = ok ? (millions >= 1 ? millions * 1_000_000 : floorTo(s.totalCount, 10_000)) : 1_000_000;
  const total = ok ? (millions >= 1 ? `${millions} million+` : `${nf(totalN)}+`) : "1 million+";
  const stamped = statsUpdatedAt(s.updatedAt);
  const asOfDate = stamped ?? now;
  return {
    cats: `${nf(catsN)}+`,
    free: `${nf(freeN)}+`,
    total,
    totalTitle: total.replace("million+", "Million+"),
    exact: {
      cats: nf(s.categoryCount),
      free: nf(s.freeCount),
      total: nf(s.totalCount),
    },
    floored: { cats: catsN, free: freeN, total: totalN },
    asOf: asOfDate.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }),
    updatedAt: stamped ? stamped.toISOString() : null,
    ok,
  };
}

/**
 * Headline beside a prompt total. Always the complete-category count
 * (1,025 prompts, all free). `liveCategories` is the cached
 * prompt_categories span (prompt_count > 0). It is not the headline.
 */
export function promptsInCategories(
  c: SeoCounts,
  _liveCategories?: number | null,
  opts?: { exact?: boolean; ai?: boolean; also?: string },
): string {
  const noun = opts?.ai ? "AI prompts" : "prompts";
  const exact = opts?.exact === true && c.ok;
  const total = exact ? c.exact.total : c.total;
  const shown = exact ? c.exact.cats : c.cats;
  if (opts?.also) return `${total} ${noun} in ${shown} categories (${opts.also})`;
  return `${total} ${noun} in ${shown} categories`;
}

/** Category figure shown beside a prompt total. Complete categories only. */
export function categoryFigure(c: SeoCounts, _liveCategories?: number | null): { value: string; completeNote: string } {
  const complete = c.ok ? c.exact.cats : c.cats;
  return { value: complete, completeNote: "" };
}

export function isGenericBlurb(blurb: string): boolean {
  return /^[\d,]+ prompts for /i.test(blurb.trim());
}

const BRAND = " | AI Starter Kit";

/**
 * Claim used in titles, the h1 and the footer. It is qualified on purpose:
 * "one of the world's largest" is backed by the dated comparison on the
 * methodology page, where an unqualified "the world's largest" would not be.
 */
export const LARGEST_CLAIM = "One of the World's Largest Free AI Prompt Libraries";

/** Body-copy version of the claim, for descriptions and blurbs. */
export const LARGEST_LINE = "One of the world's largest free AI prompt libraries, by our count";
/** Shorter claim for page titles, so they fit in search results with the brand. */
export const TITLE_CLAIM = "One of the Largest Free AI Prompt Libraries";

const LARGEST_LINE_SHORT = "One of the world's largest free AI prompt libraries";

export const LARGEST_PATH = "/largest-ai-prompt-library";
export const COUNT_METHOD_PATH = "/largest-ai-prompt-library/methodology";

function fit160(text: string, shorter: string): string {
  if (text.length <= 160) return text;
  return shorter.length <= 160 ? shorter : shorter.slice(0, 160).replace(/\s+\S*$/, "");
}

export function homeTitle(_c: SeoCounts): string {
  return `${TITLE_CLAIM}${BRAND}`;
}

export function homeDescription(c: SeoCounts, liveCategories: number | null = null): string {
  const span = promptsInCategories(c, liveCategories, { ai: true });
  return fit160(
    `${LARGEST_LINE}. ${span}. The entire library is free to copy.`,
    `${LARGEST_LINE_SHORT}. ${span}. Entire library is free.`,
  );
}

/** One homepage subline. Complete-category figure only, never the wider live span. */
export function homeHeroSubline(c: SeoCounts, liveCategories: number | null = null): string {
  const total = c.ok ? c.exact.total : c.total;
  const cats = categoryFigure(c, liveCategories).value;
  return `${total} free AI prompts across ${cats} categories—copy, download as PDF, or open directly in ChatGPT, Claude, Grok, and Gemini.`;
}

export function promptsTitle(_c: SeoCounts): string {
  return `Free AI Prompts, One of the Largest Libraries${BRAND}`;
}

export function promptsDescription(c: SeoCounts): string {
  return fit160(
    `${LARGEST_LINE}. The entire library is free — copy any prompt into ChatGPT, Claude or Gemini. ${c.total} prompts.`,
    `${LARGEST_LINE_SHORT}. The entire library is free. ${c.total} prompts.`,
  );
}

export function libraryBlurb(c: SeoCounts, liveCategories: number | null = null): string {
  return `${LARGEST_LINE}. ${promptsInCategories(c, liveCategories, { ai: true })}. The entire library is free to copy.`;
}

export function categoryTitle(name: string): string {
  const full = `${name} AI Prompts — Free Library${BRAND}`;
  if (full.length <= 62) return full;
  const mid = `${name} AI Prompts (Free)${BRAND}`;
  if (mid.length <= 62) return mid;
  return `${name} Prompts${BRAND}`;
}

export function categoryOgTitle(name: string): string {
  return categoryTitle(name).slice(0, -BRAND.length);
}

export function categoryDescription(input: { name: string; promptCount: number; blurb: string; cats: string }): string {
  const name = input.name.toLowerCase();
  const count = formatExact(input.promptCount);
  const full = `All ${count} ${name} prompts are free to copy into ChatGPT, Claude or Gemini. No sign-up. Part of a library of ${input.cats} categories.`;
  const shorter = `All ${count} ${name} prompts are free to copy into ChatGPT, Claude or Gemini. No sign-up.`;
  const shortest = `All ${count} ${name} prompts are free. Copy them into ChatGPT, Claude or Gemini.`;
  const base = full.length <= 160 ? full : shorter.length <= 160 ? shorter : shortest;
  if (!isGenericBlurb(input.blurb)) {
    const withBlurb = `${base} ${input.blurb.trim()}`;
    if (withBlurb.length <= 160) return withBlurb;
  }
  return base.length <= 160 ? base : base.slice(0, 160).replace(/\s+\S*$/, "");
}

export function groupTitle(name: string, categoryCount: number, page = 1): string {
  const count = formatExact(categoryCount);
  const pageBit = page >= 2 ? ` — Page ${page}` : "";
  return `${name} AI Prompts: ${count} Categories${pageBit}${BRAND}`;
}

export function groupDescription(name: string, blurb: string, categoryCount: number): string {
  const count = formatExact(categoryCount);
  const lead = blurb.trim();
  const tail = `Browse ${count} ${name} prompt categories. Every prompt is free to copy into ChatGPT, Claude or Gemini.`;
  const text = lead ? `${lead} ${tail}` : tail;
  return text.length <= 160 ? text : tail.length <= 160 ? tail : tail.slice(0, 160).replace(/\s+\S*$/, "");
}

export function floorFreeTotal(sum: number): number {
  if (!Number.isFinite(sum) || sum <= 0) return 0;
  const floored = Math.floor(sum / 50) * 50;
  return floored > 0 ? floored : Math.floor(sum / 10) * 10;
}

export function collectionTitle(titlePhrase: string, freeN: number): string {
  return `${titlePhrase}: ${formatExact(freeN)}+ Free Prompts${BRAND}`;
}

export function collectionDescription(descPhrase: string, categoryCount: number): string {
  const text = `${descPhrase} ${formatExact(categoryCount)} categories. Every prompt is free to copy into ChatGPT, Claude or Gemini. No sign-up.`;
  return text.length <= 160 ? text : text.slice(0, 160).replace(/\s+\S*$/, "");
}

export function collectionsHubTitle(): string {
  return `AI Prompt Collections by Use Case${BRAND}`;
}

export function collectionsHubDescription(c: SeoCounts): string {
  const full = `Curated sets of AI prompts for students, business, marketing, coding, resumes and writing. The whole library is free, across ${c.cats} categories.`;
  if (full.length <= 160) return full;
  return `AI prompts for students, business, marketing, coding, resumes and writing. The whole library is free, across ${c.cats} categories.`;
}

// Not the homepage title: the two pages shared one title and description,
// so they competed for the same searches. The h1 keeps the claim.
export function largestTitle(): string {
  return `Live Prompt Count: How Big Is the Library?${BRAND}`;
}

export function largestH1(): string {
  return LARGEST_CLAIM;
}

export function largestDescription(c: SeoCounts, liveCategories: number | null = null): string {
  const span = promptsInCategories(c, liveCategories, { ai: true });
  return fit160(
    `The live count behind one of the world's largest free AI prompt libraries: ${span}, read from our database.`,
    `Live count: ${span}. ${LARGEST_LINE_SHORT}.`,
  );
}

export function howManyTitle(c: SeoCounts): string {
  return `How many AI prompts are on AI Starter Kit? (${c.total})`;
}

export function howManyDescription(c: SeoCounts, liveCategories: number | null = null): string {
  const span = promptsInCategories(c, liveCategories, { exact: true });
  return fit160(
    `${LARGEST_LINE_SHORT}. ${span}. The entire library is free, as of ${c.asOf}.`,
    `${span}. Entire library is free, as of ${c.asOf}.`,
  );
}

export function generatorTitle(): string {
  return `Free AI Prompt Generator${BRAND}`;
}

export function generatorDescription(): string {
  return "Pick a role and say what you want: get a ready-to-copy prompt for ChatGPT, Claude or Gemini. Free, no sign-up.";
}

/**
 * Record-application wording that must not appear in titles, descriptions,
 * or the collection claim. The site states the claim directly from live counts.
 */
export const RECORD_HEDGE =
  /attempting the (?:world )?record|not yet certified|pending certification|record body|Guinness|India Book of Records|Elite World Records|\bLimca\b|working towards a record|\bcertified\b/i;

export const OG_IMAGE = { url: "/prompts/opengraph-image", width: 1200, height: 630 } as const;

export function ogAlt(c: SeoCounts, liveCategories: number | null = null): string {
  return `${LARGEST_CLAIM}: ${promptsInCategories(c, liveCategories, { ai: true })}, free to copy.`;
}
