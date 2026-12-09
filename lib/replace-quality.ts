// Category-level checks for a staged replacement, and the free-slot re-pick.
// Pure functions: no database access, and nothing here is called from the
// normal ingest path.
//
// These are the report-only rules from the 8 December 2026 calibration
// (the same free-25-plus-first-100-paid window the audit used). They decide
// whether a finished staged set may be swapped. They never reject a single
// row, so a miss leaves the live category untouched instead of stalling a
// fill the way the row-level gates in #51 did.
//
// Window: the 25 free prompts plus the first 100 paid (125 prompts).
// Fail the swap when ANY of these is true:
//   - 50 or more near-duplicate pairs (3-word masked Jaccard >= 0.5)
//   - any sentence of 6+ words is in 25% or more of the window
//   - a disclaimer line is in 50% or more of the window
//   - 13 or more prompts carry an off-topic disclaimer

import { jaccardExact, normalizeBody, shingles, skeletonText } from "./ingest";

export const REPLACE_TARGET = 1025;
export const REPLACE_FREE = 25;
export const QUALITY_PAID_WINDOW = 100;
export const NEAR_PAIR_MAX = 49; // fewer than 50 pairs
export const SENTENCE_SHARE_MAX = 0.25; // not 25% or more
export const DISCLAIMER_SHARE_MAX = 0.5; // not 50% or more
export const OFF_TOPIC_MAX = 12; // fewer than 13
export const MIN_SENTENCE_WORDS = 6;
export const NEAR_SHINGLE_WORDS = 3;
export const NEAR_JACCARD = 0.5;
export const FREE_SUBJECT_CAP = 6;

const FINANCE_MARKERS = [
  "finance", "finances", "financial", "money", "invest", "investing", "investment",
  "investments", "tax", "taxes", "loan", "loans", "insurance", "crypto", "stock",
  "stocks", "trading", "retirement", "saving", "savings", "budget", "budgeting",
  "bank", "banking", "upi", "mortgage", "mortgages", "pension", "pensions",
];
const LEGAL_MARKERS = [
  "legal", "law", "laws", "court", "courts", "compliance", "government", "govt",
  "scheme", "schemes", "visa", "visas", "passport", "passports", "regulation",
  "regulations", "regulatory", "lawyer", "lawyers",
];
const HEALTH_MARKERS = [
  "health", "healthcare", "medical", "medicine", "doctor", "doctors", "disease",
  "diseases", "diet", "diets", "fitness", "yoga", "ayurveda", "dental", "pregnancy",
  "diabetes", "nutrition", "clinic", "therapy", "wellness", "mental",
];

const FINANCE_DISCLAIMER = ["past returns", "future returns", "financial advice", "investment advice", "capital is at risk"];
const LEGAL_DISCLAIMER = ["legal advice", "check the current rules", "consult a lawyer", "consult a solicitor"];
const HEALTH_DISCLAIMER = ["medical advice", "consult a doctor", "consult a physician", "speak to a doctor", "healthcare professional", "health concern"];
const GENERIC_DISCLAIMER = ["qualified professional", "professional advice", "consult a qualified", "check with a qualified", "seek professional"];

export type AdviceDomain = "finance" | "legal" | "health";

export type QualityRow = { title: string; text: string; free: boolean };

const TITLE_FUNCTION = new Set([
  "a", "an", "the", "for", "and", "or", "of", "to", "in", "on", "with", "from", "by",
  "at", "as", "into", "over", "per", "vs", "via", "than", "then", "that", "this",
  "these", "those", "your", "you", "how", "what", "when", "where", "why", "who",
]);

// Title-case filler. A capital letter alone is not a subject: most titles
// capitalise every word. These are skipped so the cap applies to names and
// subject words (Anjali, Grossmünster, biryani), not to "Plan" or "Guide".
const TITLE_GENERIC = new Set([
  "plan", "plans", "guide", "guides", "tips", "tip", "checklist", "simple", "weekly",
  "daily", "monthly", "basic", "basics", "ideas", "idea", "steps", "step", "easy",
  "best", "help", "list", "lists", "draft", "template", "routine", "practical",
  "complete", "quick", "small", "little", "full", "year", "years", "month", "months",
  "week", "weeks", "day", "days", "time", "ways", "way", "things", "thing", "using",
  "use", "make", "made", "home", "more", "most", "some", "just", "only", "also",
  "after", "before", "about", "into", "under", "again", "first", "next", "last",
  "good", "better", "without", "within", "across", "around", "every", "each",
]);

function tokensOf(slug: string, name: string): string[] {
  return `${slug} ${name}`.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length >= 3);
}

function hasMarker(tokens: string[], markers: string[]): boolean {
  const set = new Set(tokens);
  return markers.some((marker) => set.has(marker));
}

export function categoryDomains(slug: string, name = ""): Set<AdviceDomain> {
  const tokens = tokensOf(slug, name);
  const domains = new Set<AdviceDomain>();
  if (hasMarker(tokens, FINANCE_MARKERS)) domains.add("finance");
  if (hasMarker(tokens, LEGAL_MARKERS)) domains.add("legal");
  if (hasMarker(tokens, HEALTH_MARKERS)) domains.add("health");
  return domains;
}

export function maskTerms(slug: string, name = ""): string[] {
  return [...new Set(tokensOf(slug, name))];
}

function escapeReg(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// 3-word shingles of the slot-and-digit skeleton with the category's own
// name and slug words removed, so "pani puri" and "bhel puri" on one
// template still meet and a prompt that merely names the category does not.
export function maskedTrigrams(body: string, terms: readonly string[]): string[] {
  let skeleton = skeletonText(normalizeBody(body));
  const usable = terms.filter((term) => term.length >= 3);
  if (usable.length && skeleton) {
    const re = new RegExp(`\\b(?:${usable.map(escapeReg).join("|")})\\b`, "g");
    skeleton = skeleton.replace(re, " ").replace(/\s+/g, " ").trim();
  }
  return shingles(skeleton, NEAR_SHINGLE_WORDS);
}

export function countNearPairs(lists: readonly string[][]): number {
  const sets = lists.map((list) => new Set(list));
  let pairs = 0;
  for (let i = 0; i < sets.length; i++) {
    for (let j = i + 1; j < sets.length; j++) {
      if (jaccardExact([...sets[i]], [...sets[j]]) >= NEAR_JACCARD) pairs++;
    }
  }
  return pairs;
}

export function sentencesOf(text: string): string[] {
  const out: string[] = [];
  for (const part of text.split(/[.!?]+/)) {
    const norm = normalizeBody(part);
    if (!norm) continue;
    if (norm.split(" ").filter(Boolean).length < MIN_SENTENCE_WORDS) continue;
    out.push(norm);
  }
  return [...new Set(out)];
}

type DisclaimerHit = { finance: boolean; legal: boolean; health: boolean; generic: boolean };

function disclaimerHit(text: string): DisclaimerHit {
  const norm = normalizeBody(text);
  const has = (phrases: string[]) => phrases.some((phrase) => norm.includes(phrase));
  return {
    finance: has(FINANCE_DISCLAIMER),
    legal: has(LEGAL_DISCLAIMER),
    health: has(HEALTH_DISCLAIMER),
    generic: has(GENERIC_DISCLAIMER),
  };
}

export function isDisclaimer(text: string): boolean {
  const hit = disclaimerHit(text);
  return hit.finance || hit.legal || hit.health || hit.generic;
}

function isOffTopic(text: string, domains: Set<AdviceDomain>): boolean {
  const hit = disclaimerHit(text);
  return (
    (hit.finance && !domains.has("finance")) ||
    (hit.legal && !domains.has("legal")) ||
    (hit.health && !domains.has("health")) ||
    (hit.generic && domains.size === 0)
  );
}

// Integer comparisons so 25% and 50% do not depend on float rounding.
// "25% or more" fails. "fewer than 50" and "fewer than 13" fail at the limit.
function shareAtLeast(count: number, total: number, limit: number): boolean {
  if (total <= 0) return false;
  return count / total >= limit - 1e-12;
}

export type QualityVerdict = {
  ok: boolean;
  reasons: string[];
  pairs: number;
  maxSentenceShare: number;
  disclaimerShare: number;
  offTopic: number;
  window: number;
};

// `rows` is the calibration window (free 25, then the first 100 paid),
// already sliced by the caller. Order does not matter for these counts.
export function evaluateReplacementQuality(slug: string, name: string, rows: QualityRow[]): QualityVerdict {
  const total = rows.length;
  const domains = categoryDomains(slug, name);
  const terms = maskTerms(slug, name);
  const reasons: string[] = [];

  const pairs = countNearPairs(rows.map((row) => maskedTrigrams(row.text, terms)));
  if (pairs > NEAR_PAIR_MAX) {
    reasons.push(`near-duplicate-pairs: ${pairs} (must be fewer than 50)`);
  }

  const sentenceCounts = new Map<string, number>();
  let disclaimerCount = 0;
  let offTopic = 0;
  for (const row of rows) {
    for (const sentence of sentencesOf(row.text)) {
      sentenceCounts.set(sentence, (sentenceCounts.get(sentence) || 0) + 1);
    }
    if (isDisclaimer(row.text)) disclaimerCount++;
    if (isOffTopic(row.text, domains)) offTopic++;
  }
  let maxSentence = 0;
  for (const count of sentenceCounts.values()) if (count > maxSentence) maxSentence = count;
  const maxSentenceShare = total === 0 ? 0 : maxSentence / total;
  if (shareAtLeast(maxSentence, total, SENTENCE_SHARE_MAX)) {
    reasons.push(`repeated-sentence: ${(maxSentenceShare * 100).toFixed(1)}% (must be under 25%)`);
  }
  const disclaimerShare = total === 0 ? 0 : disclaimerCount / total;
  if (shareAtLeast(disclaimerCount, total, DISCLAIMER_SHARE_MAX)) {
    reasons.push(`disclaimer-density: ${(disclaimerShare * 100).toFixed(1)}% (must be under 50%)`);
  }
  if (offTopic > OFF_TOPIC_MAX) {
    reasons.push(`off-topic-disclaimer: ${offTopic} (must be fewer than 13)`);
  }

  return {
    ok: reasons.length === 0 && total > 0,
    reasons,
    pairs,
    maxSentenceShare,
    disclaimerShare,
    offTopic,
    window: total,
  };
}

export type FreeCandidate = {
  id: string;
  title: string;
  sortKey: number;
};

export type FreeChoice = {
  ids: string[];
  capRelaxed: boolean;
};

export function titleWords(title: string): string[] {
  return title.normalize("NFKC").split(/[^A-Za-z0-9\u00C0-\u024F]+/).filter(Boolean);
}

// Capitalised name or subject word, lowercased. Generic title-case words
// are not subjects. A word is counted once per title.
export function subjectWords(title: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const token of titleWords(title)) {
    if (token.length < 4) continue;
    const lower = token.toLowerCase();
    if (TITLE_FUNCTION.has(lower) || TITLE_GENERIC.has(lower)) continue;
    const capitalised = token[0] !== token[0].toLowerCase() && token[0] === token[0].toUpperCase();
    if (!capitalised) continue;
    if (seen.has(lower)) continue;
    seen.add(lower);
    out.push(lower);
  }
  return out;
}

// First two content words of the title, lowercased. Leading articles are
// skipped so "The Weekly Plan" and "Weekly Plan" share a stem.
export function twoWordStem(title: string): string {
  const words = normalizeBody(title).split(" ").filter((word) => word.length >= 2 && !TITLE_FUNCTION.has(word));
  return words.slice(0, 2).join(" ");
}

// Pick 25 ids. Prefer distinct 2-word stems, and do not let one capitalised
// subject word appear in more than FREE_SUBJECT_CAP of the 25. If the
// category cannot fill 25 under that cap, the remaining slots are filled
// and capRelaxed is set; the caller still writes a full free set so the
// public counts stay put.
export function chooseFreeSet(items: FreeCandidate[]): FreeChoice {
  type Rich = FreeCandidate & { stem: string; subjects: string[] };
  const rich: Rich[] = items.map((item) => ({
    ...item,
    stem: twoWordStem(item.title),
    subjects: subjectWords(item.title),
  }));
  const stemFreq = new Map<string, number>();
  const subjFreq = new Map<string, number>();
  for (const item of rich) {
    stemFreq.set(item.stem, (stemFreq.get(item.stem) || 0) + 1);
    for (const subject of item.subjects) subjFreq.set(subject, (subjFreq.get(subject) || 0) + 1);
  }
  const selected: Rich[] = [];
  const taken = new Set<string>();
  const usedStems = new Map<string, number>();
  const usedSubj = new Map<string, number>();
  const fits = (item: Rich) => item.subjects.every((subject) => (usedSubj.get(subject) || 0) < FREE_SUBJECT_CAP);
  const take = (item: Rich) => {
    selected.push(item);
    taken.add(item.id);
    usedStems.set(item.stem, (usedStems.get(item.stem) || 0) + 1);
    for (const subject of item.subjects) usedSubj.set(subject, (usedSubj.get(subject) || 0) + 1);
  };
  const waiting = () => rich.filter((item) => !taken.has(item.id));

  while (selected.length < REPLACE_FREE) {
    const candidates = waiting().filter((item) => fits(item) && (usedStems.get(item.stem) || 0) === 0);
    if (!candidates.length) break;
    candidates.sort((a, b) => {
      const byStem = (stemFreq.get(a.stem) || 0) - (stemFreq.get(b.stem) || 0);
      if (byStem) return byStem;
      const aSub = a.subjects.reduce((max, subject) => Math.max(max, subjFreq.get(subject) || 0), 0);
      const bSub = b.subjects.reduce((max, subject) => Math.max(max, subjFreq.get(subject) || 0), 0);
      if (aSub !== bSub) return aSub - bSub;
      return a.sortKey - b.sortKey || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    });
    take(candidates[0]);
  }
  while (selected.length < REPLACE_FREE) {
    const candidates = waiting().filter((item) => fits(item));
    if (!candidates.length) break;
    candidates.sort((a, b) => {
      const byUsed = (usedStems.get(a.stem) || 0) - (usedStems.get(b.stem) || 0);
      if (byUsed) return byUsed;
      return a.sortKey - b.sortKey || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    });
    take(candidates[0]);
  }
  let capRelaxed = false;
  while (selected.length < REPLACE_FREE) {
    const candidates = waiting();
    if (!candidates.length) break;
    capRelaxed = true;
    candidates.sort((a, b) => a.sortKey - b.sortKey || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    take(candidates[0]);
  }
  return { ids: selected.map((item) => item.id), capRelaxed };
}

export function maxSharedSubject(titles: string[]): number {
  const counts = new Map<string, number>();
  for (const title of titles) {
    for (const subject of subjectWords(title)) counts.set(subject, (counts.get(subject) || 0) + 1);
  }
  let max = 0;
  for (const count of counts.values()) if (count > max) max = count;
  return max;
}

export function distinctStems(titles: string[]): number {
  return new Set(titles.map((title) => twoWordStem(title))).size;
}

// Live prompt_count must not fall. A swap that would publish fewer prompts
// than the category already has is refused, and the transaction rolls back.
export function assertLiveCountHeld(before: number, after: number): void {
  // Equality, not a floor: a swap retires one live set and inserts another
  // of the same size, so the global live total does not move either way.
  if (!Number.isInteger(before) || !Number.isInteger(after) || after !== before || after < REPLACE_TARGET) {
    throw Object.assign(
      new Error(`swap-would-drop-count: live prompts would move from ${before} to ${after}`),
      { code: "swap-would-drop-count" },
    );
  }
}

export function replacementPublicId(category: string, replaceRunId: string, sortKey: number): string {
  const suffix = replaceRunId.replace(/-/g, "").slice(0, 8);
  return `${category}-r${suffix}-${String(sortKey).padStart(5, "0")}`;
}
