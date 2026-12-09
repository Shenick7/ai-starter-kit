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

export function isGenericBlurb(blurb: string): boolean {
  return /^[\d,]+ prompts for /i.test(blurb.trim());
}

const BRAND = " | AI Starter Kit";

// Owner decision, 9 December 2026: the site positions itself as the
// "World's largest AI prompt library". Counts that follow it are floors.
export const LARGEST_PHRASE = "World's largest AI prompt library";
export const LARGEST_PHRASE_TITLE = "World's Largest AI Prompt Library";
export const LARGEST_PATH = "/largest-ai-prompt-library";

export function homeTitle(c: SeoCounts): string {
  return `${LARGEST_PHRASE_TITLE}: ${c.totalTitle} Prompts`;
}

export function homeDescription(c: SeoCounts): string {
  const core = `${LARGEST_PHRASE}: ${c.total} AI prompts in ${c.cats} categories. ${c.free} are free to copy into ChatGPT, Claude or Gemini, no sign-up.`;
  const extra = " Plus beginner-friendly AI tools.";
  return core.length + extra.length <= 160 ? core + extra : core;
}

export function promptsTitle(c: SeoCounts): string {
  return `${LARGEST_PHRASE_TITLE}: ${c.totalTitle} Prompts`;
}

export function promptsDescription(c: SeoCounts): string {
  const full = `${LARGEST_PHRASE}: ${c.cats} categories of AI prompts. Copy 25 free prompts in each into ChatGPT, Claude or Gemini, or get a 1,000-prompt pack for ₹999. ${c.total} prompts in total.`;
  if (full.length <= 160) return full;
  return `${LARGEST_PHRASE}: ${c.cats} categories of AI prompts. Copy 25 free prompts in each into ChatGPT, Claude or Gemini. ${c.total} prompts in total.`;
}

export function libraryBlurb(c: SeoCounts): string {
  return `${LARGEST_PHRASE}: ${c.total} prompts in ${c.cats} categories, ${c.free} free to copy, plus beginner-friendly AI tools.`;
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

export function worldRecordDescription(c: SeoCounts): string {
  const text = `${c.total} AI prompts in ${c.cats} categories as of ${c.asOf}. Not yet certified by a record body. How the count works.`;
  return text.length <= 160 ? text : `${c.total} AI prompts in ${c.cats} categories as of ${c.asOf}. Not yet certified.`;
}

export function howManyTitle(c: SeoCounts): string {
  return `How many AI prompts are on AI Starter Kit? (${c.total})`;
}

export function howManyDescription(c: SeoCounts): string {
  const cats = c.ok ? c.exact.cats : c.cats;
  const free = c.ok ? c.exact.free : c.free;
  const total = c.ok ? c.exact.total : c.total;
  const text = `Live count of AI prompts on AI Starter Kit: ${total} prompts in ${cats} categories, ${free} free to copy, as of ${c.asOf}. How we count.`;
  return text.length <= 160 ? text : `Live count: ${total} prompts in ${cats} categories, ${free} free to copy, as of ${c.asOf}.`;
}

export function generatorTitle(): string {
  return `Free AI Prompt Generator${BRAND}`;
}

export function generatorDescription(): string {
  return "Pick a role and say what you want: get a ready-to-copy prompt for ChatGPT, Claude or Gemini. Free, no sign-up.";
}

/**
 * Titles, meta descriptions and H1 builders must not assert a ranking,
 * except the owner-approved phrase "World's largest AI prompt library"
 * (9 December 2026). Never use "world record" in titles or meta.
 */
export const BANNED_CLAIM = /\blargest\b|\bbiggest\b|most prompts|#1|no\.?\s?1|\bbest\b|world record/i;

/** Remove the approved phrase before checking a string for other ranking claims. */
export function withoutApprovedPhrase(text: string): string {
  return text.replace(/world'?s largest ai prompt library/gi, "");
}

export const OG_IMAGE = { url: "/prompts/opengraph-image", width: 1200, height: 630 } as const;

export function ogAlt(c: SeoCounts): string {
  return `AI prompt library: ${c.total} prompts in ${c.cats} categories`;
}
