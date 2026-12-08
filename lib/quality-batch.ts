// Batch-level quality checks for new ingests and the read-only admin scan.
// Pure functions: no database access. Thresholds are constants so the
// ingest path, the scan, and the methodology page describe the same rules.
//
// Adopted 8 December 2026 after a read-only audit found that about half of
// sampled categories had repeats the slot-and-digit skeleton does not see.

import {
  FUNCTION_WORDS,
  GENERIC_TITLE_WORDS,
  jaccardExact,
  maskTermsFor,
  normalizeBody,
  shingles,
  skeletonText,
} from "./ingest";

// A normalised sentence in more than this share of the prompts is boilerplate.
export const SENTENCE_REPEAT_MAX_SHARE = 0.1;
// A disclaimer or professional-advice line in more than this share is a flood.
// On finance, legal, and health topics the line is on-topic, so the share is
// scored but does not reject; SENTENCE_REPEAT_MAX_SHARE still limits a copied line.
export const DISCLAIMER_MAX_SHARE = 0.2;
// Among the free prompts, one entity or title stem used more than this many times.
export const FREE_ENTITY_MAX_COUNT = 3;
// Among the free prompts, fewer than this many distinct subtopics.
export const FREE_MIN_DISTINCT_SUBTOPICS = 12;
// In-batch (and in-category sample) near-duplicate: 3-word shingles.
export const IN_BATCH_NEAR_DUPLICATE_SHINGLE_WORDS = 3;
export const IN_BATCH_NEAR_DUPLICATE_JACCARD = 0.5;
// Sentences shorter than this are not boilerplate (they are fragments).
export const MIN_SENTENCE_WORDS = 6;
// Posting lists longer than this are walked at both ends. A copied template
// is indexed first, so it sits at the start of the list; the end covers a
// template that appears late. This keeps a 5,000-row batch off an n^2 scan.
export const IN_BATCH_POSTING_WALK = 80;

export const QUALITY_SCAN_DEFAULT_LIMIT = 200;
export const QUALITY_SCAN_MAX_LIMIT = 500;
export const QUALITY_SCAN_BUDGET_MS = 40_000;
export const QUALITY_SCAN_STATEMENT_TIMEOUT = "8s";
export const QUALITY_SCAN_FREE_LIMIT = 25;
export const QUALITY_SCAN_PAID_LIMIT = 100;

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

const FINANCE_DISCLAIMER_PHRASES = [
  "past returns",
  "future returns",
  "financial advice",
  "investment advice",
  "capital is at risk",
];
const LEGAL_DISCLAIMER_PHRASES = [
  "legal advice",
  "check the current rules",
  "consult a lawyer",
  "consult a solicitor",
];
const HEALTH_DISCLAIMER_PHRASES = [
  "medical advice",
  "consult a doctor",
  "consult a physician",
  "speak to a doctor",
  "healthcare professional",
  "health concern",
];
const GENERIC_DISCLAIMER_PHRASES = [
  "qualified professional",
  "professional advice",
  "consult a qualified",
  "check with a qualified",
  "seek professional",
];

const DISCLAIMER_WORD_SKIP = new Set([
  "professional", "qualified", "consult", "advice", "medical", "financial",
  "investment", "returns", "current", "rules", "doctor", "lawyer", "solicitor",
  "physician", "healthcare", "health", "concern",
]);

export type AdviceDomain = "finance" | "legal" | "health";

export type QualityPrompt = {
  title: string;
  text: string;
  subTopic?: string | null;
  free?: boolean;
};

export type QualityScores = {
  prompts_checked: number;
  free_checked: number;
  max_sentence_share: number;
  disclaimer_share: number;
  off_topic_disclaimer_count: number;
  max_entity_count: number;
  distinct_subtopics: number;
  near_duplicate_pairs: number;
};

export type QualityAction = "regenerate" | "fix_free_picks" | "ok";

export type BatchAnalysis = {
  flags: string[];
  scores: QualityScores;
  action: QualityAction;
  // Parallel to the input. Null means the row is not rejected by these checks.
  // Near-duplicate and the free-slot gate are applied by the caller.
  rejectReason: (string | null)[];
  requiresProfessionalLine: boolean;
};

export function parseQualityScanPage(params: { offset?: string | null; limit?: string | null }): { offset: number; limit: number } {
  const offsetRaw = Number(params.offset);
  const limitRaw = Number(params.limit);
  const offset = Number.isFinite(offsetRaw) && offsetRaw > 0 ? Math.floor(offsetRaw) : 0;
  let limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.floor(limitRaw) : QUALITY_SCAN_DEFAULT_LIMIT;
  if (limit > QUALITY_SCAN_MAX_LIMIT) limit = QUALITY_SCAN_MAX_LIMIT;
  return { offset, limit };
}

function tokensOf(slug: string, name: string): string[] {
  return `${slug} ${name}`.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
}

function hasMarker(tokens: string[], markers: string[]): boolean {
  const set = new Set(tokens);
  return markers.some((m) => set.has(m));
}

export function categoryDomains(slug: string, name = ""): Set<AdviceDomain> {
  const tokens = tokensOf(slug, name);
  const domains = new Set<AdviceDomain>();
  if (hasMarker(tokens, FINANCE_MARKERS)) domains.add("finance");
  if (hasMarker(tokens, LEGAL_MARKERS)) domains.add("legal");
  if (hasMarker(tokens, HEALTH_MARKERS)) domains.add("health");
  return domains;
}

// Same idea as checkQuality's PROFESSIONAL_CATEGORIES, plus the domain lists,
// so a health topic that does not literally contain "health" (diabetes, yoga)
// is still a topic where a professional line belongs.
export function categoryAllowsProfessionalLine(slug: string, name = ""): boolean {
  if (categoryDomains(slug, name).size > 0) return true;
  const hay = `${slug} ${name}`.toLowerCase();
  return ["health", "medical", "money", "finance", "invest", "legal", "law", "tax"].some((m) => hay.includes(m));
}

export function sentencesOf(text: string): string[] {
  const out: string[] = [];
  for (const part of text.split(/[.!?]+/)) {
    const norm = normalizeBody(part);
    if (!norm) continue;
    if (norm.split(" ").filter(Boolean).length < MIN_SENTENCE_WORDS) continue;
    out.push(norm);
  }
  return out;
}

type DisclaimerHit = { finance: boolean; legal: boolean; health: boolean; generic: boolean };

export function disclaimerHit(text: string): DisclaimerHit {
  const norm = normalizeBody(text);
  const has = (phrases: string[]) => phrases.some((p) => norm.includes(p));
  return {
    finance: has(FINANCE_DISCLAIMER_PHRASES),
    legal: has(LEGAL_DISCLAIMER_PHRASES),
    health: has(HEALTH_DISCLAIMER_PHRASES),
    generic: has(GENERIC_DISCLAIMER_PHRASES),
  };
}

export function isDisclaimer(text: string): boolean {
  const hit = disclaimerHit(text);
  return hit.finance || hit.legal || hit.health || hit.generic;
}

export function titleStem(title: string, maskTerms: readonly string[]): string {
  const skip = new Set(maskTerms.flatMap((t) => normalizeBody(t).split(" ")));
  const words = normalizeBody(title)
    .split(" ")
    .filter((w) => w.length >= 4 && !FUNCTION_WORDS.has(w) && !GENERIC_TITLE_WORDS.has(w) && !skip.has(w));
  return words.slice(0, 4).join(" ");
}

export function subtopicKey(title: string, subTopic: string | null | undefined, maskTerms: readonly string[]): string {
  const fromField = normalizeBody(subTopic || "");
  const fieldWords = fromField.split(" ").filter((w) => w.length >= 3 && !FUNCTION_WORDS.has(w));
  if (fieldWords.length > 0) return fieldWords.join(" ");
  return titleStem(title, maskTerms);
}

export function entityKeys(title: string, text: string, maskTerms: readonly string[]): string[] {
  const skip = new Set(maskTerms.flatMap((t) => normalizeBody(t).split(" ")));
  const keys = new Set<string>();
  const stem = titleStem(title, maskTerms);
  if (stem) keys.add(`stem:${stem}`);
  const titleWords = normalizeBody(title)
    .split(" ")
    .filter((w) => w.length >= 4 && !FUNCTION_WORDS.has(w) && !GENERIC_TITLE_WORDS.has(w) && !skip.has(w));
  for (const w of titleWords) keys.add(`tok:${w}`);
  // Body tokens are only long distinctive words. Shorter words ("shopping",
  // "children", "practice") repeat inside a real category and are not the
  // repeated-subject failure (a name such as Grossmünster). Title tokens
  // above already catch a subject named in the title.
  const bodyWords = normalizeBody(text)
    .split(" ")
    .filter(
      (w) =>
        w.length >= 10 &&
        !FUNCTION_WORDS.has(w) &&
        !GENERIC_TITLE_WORDS.has(w) &&
        !DISCLAIMER_WORD_SKIP.has(w) &&
        !skip.has(w),
    );
  for (const w of bodyWords) keys.add(`tok:${w}`);
  return [...keys];
}

function roundShare(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function actionFor(flags: string[]): QualityAction {
  const regenerateFlags = ["repeated-sentence", "disclaimer-density", "off-topic-disclaimer", "near-duplicate", "scan-timeout"];
  if (flags.some((f) => regenerateFlags.includes(f))) return "regenerate";
  if (flags.some((f) => f === "repeated-entity" || f === "low-subtopic-diversity")) return "fix_free_picks";
  return "ok";
}

export function analyzePrompts(
  categorySlug: string,
  categoryName: string,
  prompts: QualityPrompt[],
  nearDuplicatePairs = 0,
): BatchAnalysis {
  const n = prompts.length;
  const domains = categoryDomains(categorySlug, categoryName);
  const allowsProfessional = categoryAllowsProfessionalLine(categorySlug, categoryName);
  const mask = maskTermsFor({ categorySlug, categoryName });
  const rejectReason: (string | null)[] = Array(n).fill(null);

  const sentenceCounts = new Map<string, number>();
  const sentenceAt: string[][] = [];
  let disclaimerCount = 0;
  let offTopic = 0;
  for (let i = 0; i < n; i++) {
    const sentences = [...new Set(sentencesOf(prompts[i].text))];
    sentenceAt.push(sentences);
    for (const s of sentences) sentenceCounts.set(s, (sentenceCounts.get(s) || 0) + 1);
    const hit = disclaimerHit(prompts[i].text);
    const any = hit.finance || hit.legal || hit.health || hit.generic;
    if (any) disclaimerCount++;
    const wrong =
      (hit.finance && !domains.has("finance")) ||
      (hit.legal && !domains.has("legal")) ||
      (hit.health && !domains.has("health")) ||
      (hit.generic && domains.size === 0);
    if (wrong) {
      offTopic++;
      rejectReason[i] = "off-topic-disclaimer";
    }
  }

  let maxSentenceShare = 0;
  const hotSentences: { sentence: string; maxKeep: number }[] = [];
  for (const [sentence, count] of sentenceCounts) {
    const share = n === 0 ? 0 : count / n;
    if (share > maxSentenceShare) maxSentenceShare = share;
    if (count >= 2 && share > SENTENCE_REPEAT_MAX_SHARE) {
      hotSentences.push({ sentence, maxKeep: Math.floor(SENTENCE_REPEAT_MAX_SHARE * n + 1e-9) });
    }
  }
  if (hotSentences.length) {
    const kept = new Map<string, number>();
    for (let i = 0; i < n; i++) {
      for (const hot of hotSentences) {
        if (!sentenceAt[i].includes(hot.sentence)) continue;
        const used = kept.get(hot.sentence) || 0;
        if (used < hot.maxKeep) {
          kept.set(hot.sentence, used + 1);
        } else if (!rejectReason[i]) {
          rejectReason[i] = "repeated-sentence";
        }
      }
    }
  }

  const disclaimerShare = n === 0 ? 0 : disclaimerCount / n;
  const densityApplies = !allowsProfessional && disclaimerShare > DISCLAIMER_MAX_SHARE;
  if (densityApplies) {
    const maxKeep = Math.floor(DISCLAIMER_MAX_SHARE * n + 1e-9);
    let kept = 0;
    for (let i = 0; i < n; i++) {
      if (!isDisclaimer(prompts[i].text)) continue;
      if (kept < maxKeep) {
        kept++;
        continue;
      }
      if (!rejectReason[i]) rejectReason[i] = "disclaimer-density";
    }
  }

  const freeIndexes: number[] = [];
  for (let i = 0; i < n; i++) if (prompts[i].free) freeIndexes.push(i);
  const entityCounts = new Map<string, number>();
  const subtopics = new Set<string>();
  for (const i of freeIndexes) {
    const p = prompts[i];
    for (const key of new Set(entityKeys(p.title, p.text, mask))) {
      entityCounts.set(key, (entityCounts.get(key) || 0) + 1);
    }
    const sub = subtopicKey(p.title, p.subTopic, mask);
    if (sub) subtopics.add(sub);
  }
  let maxEntity = 0;
  for (const count of entityCounts.values()) if (count > maxEntity) maxEntity = count;

  const flags: string[] = [];
  if (hotSentences.length) flags.push("repeated-sentence");
  if (densityApplies) flags.push("disclaimer-density");
  if (offTopic > 0) flags.push("off-topic-disclaimer");
  if (maxEntity > FREE_ENTITY_MAX_COUNT) flags.push("repeated-entity");
  if (freeIndexes.length >= FREE_MIN_DISTINCT_SUBTOPICS && subtopics.size < FREE_MIN_DISTINCT_SUBTOPICS) {
    flags.push("low-subtopic-diversity");
  }
  if (nearDuplicatePairs > 0) flags.push("near-duplicate");

  return {
    flags,
    scores: {
      prompts_checked: n,
      free_checked: freeIndexes.length,
      max_sentence_share: roundShare(maxSentenceShare),
      disclaimer_share: roundShare(disclaimerShare),
      off_topic_disclaimer_count: offTopic,
      max_entity_count: maxEntity,
      distinct_subtopics: subtopics.size,
      near_duplicate_pairs: nearDuplicatePairs,
    },
    action: actionFor(flags),
    rejectReason,
    requiresProfessionalLine: allowsProfessional,
  };
}

export type FreeSlotState = {
  entityCounts: Map<string, number>;
  subtopics: Set<string>;
};

export function freeSlotStateFrom(prompts: QualityPrompt[], maskTerms: readonly string[]): FreeSlotState {
  const entityCounts = new Map<string, number>();
  const subtopics = new Set<string>();
  for (const p of prompts) {
    for (const key of new Set(entityKeys(p.title, p.text, maskTerms))) {
      entityCounts.set(key, (entityCounts.get(key) || 0) + 1);
    }
    const sub = subtopicKey(p.title, p.subTopic, maskTerms);
    if (sub) subtopics.add(sub);
  }
  return { entityCounts, subtopics };
}

// Decide whether the prompt about to take sort key `nextSortKey` (1-based,
// 1..25 free) would break the free-set rules. Does not mutate state.
// When the free set already cannot reach FREE_MIN_DISTINCT_SUBTOPICS no
// matter what is added, diversity is not used to block the rest of the fill.
// The scan still flags that category.
export function freeSlotRejectReason(
  state: FreeSlotState,
  prompt: QualityPrompt,
  nextSortKey: number,
  maskTerms: readonly string[],
): "repeated-entity" | "low-subtopic-diversity" | null {
  if (nextSortKey > 25) return null;
  for (const key of entityKeys(prompt.title, prompt.text, maskTerms)) {
    if ((state.entityCounts.get(key) || 0) >= FREE_ENTITY_MAX_COUNT) return "repeated-entity";
  }
  const sub = subtopicKey(prompt.title, prompt.subTopic, maskTerms);
  const slotsLeftIncludingThis = 26 - nextSortKey;
  const remainingAfter = slotsLeftIncludingThis - 1;
  const alreadyImpossible = state.subtopics.size + slotsLeftIncludingThis < FREE_MIN_DISTINCT_SUBTOPICS;
  const isNew = sub.length > 0 && !state.subtopics.has(sub);
  if (!alreadyImpossible && !isNew && state.subtopics.size + remainingAfter < FREE_MIN_DISTINCT_SUBTOPICS) {
    return "low-subtopic-diversity";
  }
  return null;
}

export function acceptFreeSlot(state: FreeSlotState, prompt: QualityPrompt, maskTerms: readonly string[]): void {
  for (const key of new Set(entityKeys(prompt.title, prompt.text, maskTerms))) {
    state.entityCounts.set(key, (state.entityCounts.get(key) || 0) + 1);
  }
  const sub = subtopicKey(prompt.title, prompt.subTopic, maskTerms);
  if (sub) state.subtopics.add(sub);
}

function jaccardSets(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  let inter = 0;
  for (const s of small) if (large.has(s)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

// Later rows that are near-duplicates of an earlier row in the same batch.
// Compared on the caller's shingle lists (3-word masked skeletons at ingest).
export function inBatchNearDuplicateFlags(shingleLists: readonly string[][]): boolean[] {
  const n = shingleLists.length;
  const flagged = Array<boolean>(n).fill(false);
  const sets = shingleLists.map((list) => new Set(list));
  const postings = new Map<string, number[]>();
  const indexed: number[] = [];
  const close = (i: number, j: number) => jaccardSets(sets[i], sets[j]) >= IN_BATCH_NEAR_DUPLICATE_JACCARD;

  for (let i = 0; i < n; i++) {
    let hit = false;
    if (i > 0 && !flagged[i - 1] && close(i, i - 1)) hit = true;
    if (!hit && i > 0 && flagged[i - 1] && indexed.length > 0 && close(i, indexed[indexed.length - 1])) hit = true;
    if (!hit && indexed.length > 0) {
      let rare: number[] | null = null;
      for (const sh of sets[i]) {
        const list = postings.get(sh);
        if (!list) continue;
        if (!rare || list.length < rare.length) rare = list;
      }
      if (rare && rare.length > 0) {
        const walk =
          rare.length > IN_BATCH_POSTING_WALK
            ? rare.slice(0, IN_BATCH_POSTING_WALK / 2).concat(rare.slice(-IN_BATCH_POSTING_WALK / 2))
            : rare;
        const seen = new Set<number>();
        for (const j of walk) {
          if (seen.has(j)) continue;
          seen.add(j);
          if (close(i, j)) {
            hit = true;
            break;
          }
        }
      }
    }
    if (hit) {
      flagged[i] = true;
      continue;
    }
    indexed.push(i);
    for (const sh of sets[i]) {
      let list = postings.get(sh);
      if (!list) {
        list = [];
        postings.set(sh, list);
      }
      list.push(i);
    }
  }
  return flagged;
}

export function countNearDuplicatePairs(shingleLists: readonly string[][]): number {
  const sets = shingleLists.map((list) => new Set(list));
  let pairs = 0;
  for (let i = 0; i < sets.length; i++) {
    for (let j = i + 1; j < sets.length; j++) {
      if (jaccardSets(sets[i], sets[j]) >= IN_BATCH_NEAR_DUPLICATE_JACCARD) pairs++;
    }
  }
  return pairs;
}

// 3-word shingles of the masked skeleton. Shared by ingest and the scan.
export function maskedTrigrams(body: string, maskTerms: readonly string[]): string[] {
  return shingles(skeletonText(normalizeBody(body), maskTerms), IN_BATCH_NEAR_DUPLICATE_SHINGLE_WORDS);
}

export function maskedSkeleton(body: string, maskTerms: readonly string[]): string {
  return skeletonText(normalizeBody(body), maskTerms);
}

// Re-export so callers that score a pair can use the same Jaccard the gate uses.
export { jaccardExact };
