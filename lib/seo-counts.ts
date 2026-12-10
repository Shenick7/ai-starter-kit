// Rounded-down, en-US counts for titles, meta and JSON-LD.
// Exact figures belong in visible body copy, next to an "as of" date.
// Floors only ever go down, so a cached title cannot overstate the library.

export type SeoStatsInput = {
  categoryCount: number;
  totalCount: number;
  freeCount: number;
  source: string;
};

export type SeoCounts = {
  cats: string;
  free: string;
  total: string;
  totalTitle: string;
  exact: { cats: string; free: string; total: string };
  floored: { cats: number; free: number; total: number };
  asOf: string;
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

export function seoCounts(s: SeoStatsInput, now: Date = new Date()): SeoCounts {
  const ok = s.source === "database" && s.categoryCount > 0 && s.totalCount > 0;
  const catsN = ok ? floorTo(s.categoryCount, 100) : 1_000;
  const freeN = ok ? floorTo(s.freeCount, step(s.freeCount)) : 25_000;
  const millions = Math.floor((ok ? s.totalCount : 0) / 1_000_000);
  const totalN = ok ? (millions >= 1 ? millions * 1_000_000 : floorTo(s.totalCount, 10_000)) : 1_000_000;
  const total = ok ? (millions >= 1 ? `${millions} million+` : `${nf(totalN)}+`) : "1 million+";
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
    asOf: now.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }),
    ok,
  };
}

/**
 * Categories that hold live prompts, when that count is known and the
 * library figures themselves came from the database. Null hides the extra
 * number (timeout, production build, or a fallback catalogue).
 */
export function liveCategorySpan(c: SeoCounts, liveCategories: number | null): number | null {
  if (!c.ok || liveCategories == null || !Number.isFinite(liveCategories) || liveCategories < 0) return null;
  return Math.floor(liveCategories);
}

/**
 * "10,509,070 prompts in 10,263 categories (10,201 complete)" when the live
 * span is known. Otherwise the existing complete-category wording.
 */
export function promptsInCategories(
  c: SeoCounts,
  liveCategories: number | null,
  opts?: { exact?: boolean; ai?: boolean; also?: string },
): string {
  const noun = opts?.ai ? "AI prompts" : "prompts";
  const exact = opts?.exact === true && c.ok;
  const total = exact ? c.exact.total : c.total;
  const shown = exact ? c.exact.cats : c.cats;
  const live = liveCategorySpan(c, liveCategories);
  if (live != null) {
    const extra = opts?.also ? `, ${opts.also}` : "";
    return `${total} ${noun} in ${formatExact(live)} categories (${c.exact.cats} complete${extra})`;
  }
  return `${total} ${noun} in ${shown} categories`;
}

/** Category figure shown beside a prompt total. The note is empty when the live span is unknown. */
export function categoryFigure(c: SeoCounts, liveCategories: number | null): { value: string; completeNote: string } {
  const complete = c.ok ? c.exact.cats : c.cats;
  const live = liveCategorySpan(c, liveCategories);
  if (live != null) return { value: formatExact(live), completeNote: ` (${complete} complete)` };
  return { value: complete, completeNote: "" };
}

export function isGenericBlurb(blurb: string): boolean {
  return /^[\d,]+ prompts for /i.test(blurb.trim());
}

const BRAND = " | AI Starter Kit";

export const LARGEST_PATH = "/largest-ai-prompt-library";

export function homeTitle(c: SeoCounts): string {
  return `${c.totalTitle} AI Prompts & Beginner AI Tools${BRAND}`;
}

export function homeDescription(c: SeoCounts, liveCategories: number | null = null): string {
  const core = `Browse ${promptsInCategories(c, liveCategories, { ai: true })} on one site. ${c.free} are free to copy into ChatGPT, Claude or Gemini, no sign-up.`;
  const extra = " Plus beginner-friendly AI tools.";
  return core.length + extra.length <= 160 ? core + extra : core;
}

export function promptsTitle(c: SeoCounts): string {
  return `Free AI Prompt Library: ${c.totalTitle} Prompts${BRAND}`;
}

export function promptsDescription(c: SeoCounts): string {
  const full = `Browse ${c.cats} categories of AI prompts. Copy 25 free prompts in each into ChatGPT, Claude or Gemini, or get a 1,000-prompt pack for ₹999. ${c.total} prompts in total.`;
  if (full.length <= 160) return full;
  return `Browse ${c.cats} categories of AI prompts. Copy 25 free prompts in each into ChatGPT, Claude or Gemini. ${c.total} prompts in total.`;
}

export function libraryBlurb(c: SeoCounts, liveCategories: number | null = null): string {
  return `A free AI prompt library: ${promptsInCategories(c, liveCategories)}, ${c.free} free to copy, plus beginner-friendly AI tools.`;
}

export function categoryTitle(name: string): string {
  const full = `${name} AI Prompts: 25 Free ChatGPT Prompts${BRAND}`;
  if (full.length <= 62) return full;
  const mid = `${name} AI Prompts (25 Free)${BRAND}`;
  if (mid.length <= 62) return mid;
  return `${name} Prompts${BRAND}`;
}

export function categoryOgTitle(name: string): string {
  return categoryTitle(name).slice(0, -BRAND.length);
}

export function categoryDescription(input: { name: string; promptCount: number; blurb: string; cats: string }): string {
  const name = input.name.toLowerCase();
  const count = formatExact(input.promptCount);
  const full = `25 free ${name} prompts to copy into ChatGPT, Claude or Gemini, no sign-up. ${count} prompts in this category; the 1,000-prompt pack is ₹999. Part of a library of ${input.cats} categories.`;
  const shorter = `25 free ${name} prompts to copy into ChatGPT, Claude or Gemini, no sign-up. ${count} prompts in this category; the 1,000-prompt pack is ₹999.`;
  const shortest = `25 free ${name} prompts for ChatGPT, Claude or Gemini. ${count} prompts in this category.`;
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
  const tail = `Browse ${count} ${name} prompt categories with 25 free prompts in each, ready to copy into ChatGPT, Claude or Gemini.`;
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
  const text = `${descPhrase} ${formatExact(categoryCount)} categories, 25 free prompts in each, ready to copy into ChatGPT, Claude or Gemini. No sign-up.`;
  return text.length <= 160 ? text : text.slice(0, 160).replace(/\s+\S*$/, "");
}

export function collectionsHubTitle(): string {
  return `AI Prompt Collections by Use Case${BRAND}`;
}

export function collectionsHubDescription(c: SeoCounts): string {
  const full = `Curated sets of AI prompts for students, business, marketing, coding, resumes and writing. ${c.free} free prompts across ${c.cats} categories, ready to copy into ChatGPT, Claude or Gemini.`;
  if (full.length <= 160) return full;
  return `AI prompts for students, business, marketing, coding, resumes and writing. ${c.free} free prompts across ${c.cats} categories.`;
}

export function worldRecordTitle(c: SeoCounts): string {
  return `${c.totalTitle} AI Prompts in One Collection${BRAND}`;
}

export function worldRecordH1(c: SeoCounts): string {
  return `${c.total} AI prompts in one collection`;
}

export function worldRecordDescription(c: SeoCounts, liveCategories: number | null = null): string {
  const span = promptsInCategories(c, liveCategories, { ai: true });
  const text = `${span} as of ${c.asOf}. Not yet certified by a record body. How the count works.`;
  return text.length <= 160 ? text : `${span} as of ${c.asOf}. Not yet certified.`;
}

export function howManyTitle(c: SeoCounts): string {
  return `How many AI prompts are on AI Starter Kit? (${c.total})`;
}

export function howManyDescription(c: SeoCounts, liveCategories: number | null = null): string {
  const free = c.ok ? c.exact.free : c.free;
  const span = promptsInCategories(c, liveCategories, { exact: true });
  const text = `Live count of AI prompts on AI Starter Kit: ${span}, ${free} free to copy, as of ${c.asOf}. How we count.`;
  return text.length <= 160 ? text : `Live count: ${span}, ${free} free to copy, as of ${c.asOf}.`;
}

export function generatorTitle(): string {
  return `Free AI Prompt Generator${BRAND}`;
}

export function generatorDescription(): string {
  return "Pick a role and say what you want: get a ready-to-copy prompt for ChatGPT, Claude or Gemini. Free, no sign-up.";
}

/** Titles, meta descriptions and H1 builders must not assert a ranking. */
export const BANNED_CLAIM = /world'?s largest|\blargest\b|\bbiggest\b|most prompts|#1|no\.?\s?1|\bbest\b/i;

export const OG_IMAGE = { url: "/prompts/opengraph-image", width: 1200, height: 630 } as const;

export function ogAlt(c: SeoCounts, liveCategories: number | null = null): string {
  return `AI prompt library: ${promptsInCategories(c, liveCategories)}`;
}
