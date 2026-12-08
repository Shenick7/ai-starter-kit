// SSL for a postgres connection: Neon needs TLS ("require"); a local
// throwaway Postgres (localhost, used by the migration test) has no TLS.
export function dbSslFor(url: string): false | "require" {
  return url.includes("localhost") || url.includes("127.0.0.1") ? false : "require";
}

// Shared ingest helpers: normalisation, hashing, MinHash/LSH, and the
// quality floor (publishing brief sections 2 and 3). Used by the ingest
// worker (scripts/ingest-worker.ts) and the backfill (scripts/backfill-hashes.ts).
// Pure functions only — no database access here, so the logic is the same
// for new prompts and for the backfill of existing rows.

import { createHash } from "node:crypto";

export type IngestRow = {
  category: string;
  title: string;
  text: string;
  useCase?: string | null;
  subTopic?: string | null;
};

export const MIN_BODY_WORDS = 25;
export const MAX_BODY_WORDS = 60;
export const MIN_TITLE_WORDS = 3;
export const MAX_TITLE_WORDS = 15;
export const MAX_SLOTS = 3;
export const MINHASH_VALUES = 20;
export const LSH_BANDS = 10;
export const LSH_BAND_SIZE = 2;
export const NEAR_DUPLICATE_JACCARD = 0.5;
// Gate (adopted 3 Dec 2026, Grok decision on Issue #15 comment 7366419012):
// exact Jaccard of the 5-word skeleton shingle sets, computed only for
// pairs that share an LSH band (E2 in the third Jaccard check). Reject at
// >= 0.5. Never raise it above 0.7.
export const NEAR_DUPLICATE_JACCARD_MAX = 0.7;
// Re-score pre-filter: an LSH candidate is only re-scored by exact Jaccard
// if its 20-value MinHash estimate is at least this high. Candidates are
// re-scored highest-estimate first, capped at NEAR_DUPLICATE_RESCORE_CAP
// per new row.
export const NEAR_DUPLICATE_RESCORE_ESTIMATE = 0.2;
export const NEAR_DUPLICATE_RESCORE_CAP = 200;

export function wordCount(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return text.trim() === "" ? 0 : words.length;
}

// Normalise the body (brief section 3): Unicode NFKC, lowercase, collapse
// whitespace, strip punctuation and emoji. Square brackets are kept — the
// skeleton step needs them to find the [slots].
export function normalizeBody(body: string): string {
  const collapsed = body.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
  return collapsed.replace(/[\p{P}\p{S}]/gu, (ch) => (ch === "[" || ch === "]" ? ch : "")).replace(/\s+/g, " ").trim();
}

// Words that carry no topic. Never masked as a category, slug, or subtopic
// token, and never treated as an entity.
export const FUNCTION_WORDS = new Set([
  "a", "an", "the", "and", "or", "of", "for", "to", "in", "on", "with", "from",
  "by", "at", "as", "into", "over", "per", "via", "vs", "your", "you", "our",
  "their", "its", "this", "that", "these", "those", "are", "was", "were", "have",
  "has", "will", "can", "not", "but", "who", "all", "any", "each", "how", "what",
  "when", "where", "why", "which", "than", "then", "them", "they", "been", "being",
]);

// Title words that name the output shape, not the subject. Masking them would
// collapse unrelated prompts that merely share a format ("weekly plan").
export const GENERIC_TITLE_WORDS = new Set([
  "plan", "plans", "guide", "guides", "checklist", "checklists", "simple", "weekly",
  "daily", "tips", "ideas", "steps", "list", "lists", "draft", "template", "script",
  "email", "letter", "short", "best", "easy", "home", "make", "write", "create",
  "explain", "show", "give", "help", "using", "based", "about", "quick", "basic",
  "complete", "practical", "beginner", "family", "people", "person", "india",
  "indian", "city", "local", "online", "free", "small", "large", "long", "note",
  "notes", "overview", "introduction", "example", "examples", "routine", "schedule",
  "menu", "budget", "questions", "question", "strategy", "caption", "message",
  "speech", "agenda", "review", "analysis", "comparison", "outline", "summary",
  "report", "proposal", "itinerary", "workout", "recipe", "recipes", "story",
  "advice", "general", "information", "please", "kindly", "need", "want", "like",
  "just", "also", "more", "other", "another", "first", "second", "next", "last",
  "many", "much", "very", "today", "week", "weeks", "month", "year", "time",
  "thing", "things", "item", "items", "step", "part", "parts", "area", "type",
  "good", "right", "full", "half", "whole", "before", "after", "during", "while",
  "within", "under", "without", "again", "only", "here", "there", "across",
]);

// Cap so a long title cannot blank the skeleton down to nothing.
export const MAX_TITLE_MASK_TOKENS = 6;

export type MaskTermInput = {
  categorySlug?: string | null;
  categoryName?: string | null;
  subTopic?: string | null;
  title?: string | null;
};

// Terms whose removal makes a category-name swap or a subtopic swap share a
// skeleton. Slug hyphens are turned into spaces first: normalizeBody strips
// punctuation, so "north-indian-food" would otherwise become one token.
export function maskTermsFor(parts: MaskTermInput): string[] {
  const terms = new Set<string>();
  const add = (raw: string | null | undefined, mode: "category" | "subtopic" | "title") => {
    const norm = normalizeBody((raw || "").replace(/[-_]+/g, " "));
    if (!norm) return;
    const words = norm.split(" ").filter(Boolean);
    if (mode !== "title" && words.length >= 2) terms.add(words.join(" "));
    const picked: string[] = [];
    const minLen = mode === "title" ? 4 : 3;
    for (const w of words) {
      if (w.length < minLen) continue;
      if (FUNCTION_WORDS.has(w)) continue;
      if (mode === "title" && GENERIC_TITLE_WORDS.has(w)) continue;
      picked.push(w);
    }
    if (mode === "title") {
      picked.sort((a, b) => b.length - a.length);
      for (const w of picked.slice(0, MAX_TITLE_MASK_TOKENS)) terms.add(w);
    } else {
      for (const w of picked) terms.add(w);
    }
  };
  add(parts.categorySlug, "category");
  add(parts.categoryName, "category");
  add(parts.subTopic, "subtopic");
  add(parts.title, "title");
  return [...terms];
}

// Skeleton: the normalised body with the text inside every [ ] replaced by
// [] and every digit replaced by #. From 8 December 2026, new ingests also
// pass maskTermsFor() so the category name, its slug words, and obvious
// subtopic tokens are replaced by [] too. A swapped topic word then shares
// a skeleton. Callers that omit maskTerms keep the older mask (slots and
// digits only), which is what prompts counted before that date used.
export function skeletonText(normalised: string, maskTerms: readonly string[] = []): string {
  const slotted = normalised.replace(/\[[^\]]*\]/g, "[]").replace(/[0-9]/g, "#");
  if (maskTerms.length === 0) return slotted;
  const phrases = [...new Set(maskTerms.map((t) => t.trim().toLowerCase()).filter((t) => t.length >= 3))].sort(
    (a, b) => b.length - a.length,
  );
  const words = slotted.split(" ").filter((w) => w.length > 0);
  const used = Array<boolean>(words.length).fill(false);
  for (const phrase of phrases) {
    const pw = phrase.split(" ").filter(Boolean);
    if (pw.length === 0) continue;
    for (let i = 0; i + pw.length <= words.length; i++) {
      let ok = true;
      for (let k = 0; k < pw.length; k++) {
        if (used[i + k] || words[i + k] !== pw[k]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      for (let k = 0; k < pw.length; k++) used[i + k] = true;
    }
  }
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    if (!used[i]) out.push(words[i]);
    else if (i === 0 || !used[i - 1]) out.push("[]");
  }
  return out.join(" ");
}

export function contentHash(normalised: string): Buffer {
  return createHash("sha256").update(normalised, "utf8").digest();
}

export function skeletonHash(skeleton: string): Buffer {
  return createHash("sha256").update(skeleton, "utf8").digest();
}

export function shingles(text: string, n = 5): string[] {
  const words = text.split(" ").filter(Boolean);
  if (words.length < n) return words.length ? [words.join(" ")] : [];
  const out: string[] = [];
  for (let i = 0; i + n <= words.length; i++) out.push(words.slice(i, i + n).join(" "));
  return out;
}

// FNV-1a 64-bit, deterministic and fast. The seed varies the hash function
// so one shingle set yields 20 independent MinHash values.
const FNV_OFFSET = 0xcbf29ce484222325n;
const FNV_PRIME = 0x100000001b3n;
const MASK64 = (1n << 64n) - 1n;

export function fnv1a64(value: string, seed = 0): bigint {
  let h = FNV_OFFSET ^ BigInt(seed);
  const bytes = new TextEncoder().encode(value);
  for (const b of bytes) {
    h ^= BigInt(b);
    h = (h * FNV_PRIME) & MASK64;
  }
  // Postgres bigint is SIGNED (-2^63..2^63-1), but FNV-1a is unsigned
  // (0..2^64-1). Convert to signed 64-bit here, in the one place the hash
  // is produced, so every minhash value and LSH bucket fits in a bigint
  // column. Without this, about half of all values fail with
  // "bigint out of range".
  return BigInt.asIntN(64, h);
}

export function minhashSignature(shingleList: string[], numHashes = MINHASH_VALUES): bigint[] {
  if (shingleList.length === 0) return Array<bigint>(numHashes).fill(0n);
  const sig: bigint[] = [];
  for (let s = 0; s < numHashes; s++) {
    let min: bigint | null = null;
    for (const sh of shingleList) {
      const h = fnv1a64(sh, s);
      if (min === null || h < min) min = h;
    }
    sig.push(min ?? 0n);
  }
  return sig;
}

// 10 bands of 2 consecutive MinHash values. Two prompts that share any band
// are near-duplicate candidates; their Jaccard similarity is then estimated
// from the full 20-value signatures.
export function lshBands(signature: bigint[]): { band: number; bucket: bigint }[] {
  const out: { band: number; bucket: bigint }[] = [];
  for (let b = 0; b < LSH_BANDS; b++) {
    const a = signature[b * LSH_BAND_SIZE] ?? 0n;
    const c = signature[b * LSH_BAND_SIZE + 1] ?? 0n;
    out.push({ band: b, bucket: fnv1a64(`${a.toString()}:${c.toString()}`, b) });
  }
  return out;
}

// Fraction of the 20 MinHash positions that agree — the Jaccard estimate.
export function jaccardEstimate(a: bigint[], b: bigint[]): number {
  const n = Math.min(a.length, b.length);
  if (n === 0) return 0;
  let same = 0;
  for (let i = 0; i < n; i++) if (a[i] === b[i]) same++;
  return same / n;
}

// Exact Jaccard similarity of two 5-word skeleton shingle sets:
// |A ∩ B| / |A ∪ B| over the shingle strings (sets, so a repeated shingle
// counts once). This is the E2 estimator in the third Jaccard check.
export function jaccardExact(a: string[], b: string[]): number {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size === 0 && setB.size === 0) return 0;
  let inter = 0;
  for (const s of setA) if (setB.has(s)) inter++;
  return inter / (setA.size + setB.size - inter);
}

// E2 near-duplicate gate: a new prompt is a near-duplicate if any LSH
// candidate (a prompt sharing an LSH band with it) has exact Jaccard >=
// NEAR_DUPLICATE_JACCARD on the 5-word skeleton shingle sets. Candidates
// are pre-filtered by MinHash estimate >= NEAR_DUPLICATE_RESCORE_ESTIMATE
// (the estimate is cheap; exact Jaccard needs the candidate body), the
// highest estimates first, capped at NEAR_DUPLICATE_RESCORE_CAP per new
// row. `shingles` is a lazy getter so a candidate body is only shingled
// if it passes the estimate filter.
export type NearDuplicateCandidate = {
  sig: bigint[];
  shingles: () => string[];
};

export function isNearDuplicate(
  newSig: bigint[],
  newShingles: string[],
  candidates: NearDuplicateCandidate[],
): boolean {
  const scored: { est: number; shingles: () => string[] }[] = [];
  for (const c of candidates) {
    const est = jaccardEstimate(newSig, c.sig);
    if (est >= NEAR_DUPLICATE_RESCORE_ESTIMATE) scored.push({ est, shingles: c.shingles });
  }
  scored.sort((a, b) => b.est - a.est);
  for (const s of scored.slice(0, NEAR_DUPLICATE_RESCORE_CAP)) {
    if (jaccardExact(newShingles, s.shingles()) >= NEAR_DUPLICATE_JACCARD) return true;
  }
  return false;
}

export function extractSlots(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\[([^\]]*)\]/g)) out.push(m[1].trim());
  return out;
}

const FILLER_PHRASES = [
  "as an ai",
  "in today's fast-paced world",
  "in todays fast-paced world",
  "lorem",
  "tbd",
  "etc.",
];

const GUARANTEE_PHRASES = [
  "guaranteed",
  "guarantee",
  "100% result",
  "100% results",
  "assured success",
  "will definitely",
  "sure-shot",
  "sure shot",
];

// Output words: the prompt must ask for one specific output and name the
// format or length. A prompt with none of these is too vague to use.
const OUTPUT_WORDS = [
  "plan", "draft", "checklist", "explanation", "comparison", "compare", "list",
  "steps", "guide", "template", "script", "email", "letter", "summary", "outline",
  "schedule", "routine", "menu", "itinerary", "budget", "proposal", "report",
  "questions", "ideas", "tips", "strategy", "workout", "recipe", "story",
  "caption", "message", "speech", "agenda", "notes", "review", "analysis",
];

// Constraint signals: who, where, how much, how long, or what they already have.
const CONSTRAINT_WORDS = [
  " for ", " with ", " in ", " at ", " under ", " within ", " per ", " each ",
  " budget", " rupees", " rs ", " minutes", " hours", " days", " weeks", " months",
  " kg", " km", " people", " person", " family", " children", " beginner",
  " already have", " i have", " my ", " our ",
];

// Persona phrases that only fit a parenting/baby category. Reject them
// elsewhere; the full persona fit is enforced by the category brief and
// the checkers, this is the automatable part.
const PARENTING_PERSONAS = ["new parent", "new mother", "new father", "my baby", "my newborn", "my infant"];
const PARENTING_CATEGORIES = ["parent", "baby", "child", "family", "pregnan", "mother", "father"];

// Categories where a "check with a qualified professional" line is required.
const PROFESSIONAL_CATEGORIES = ["health", "medical", "money", "finance", "invest", "legal", "law", "tax"];
const PROFESSIONAL_WORDS = ["professional", "doctor", "lawyer", "adviser", "advisor", "consult"];

const EMAIL_RE = /\S+@\S+\.\S+/;
const PHONE_RE = /(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/;
const LONG_DIGITS_RE = /\b\d{10,}\b/;

export type QualityResult = { ok: boolean; reasons: string[] };

// Quality floor (brief section 2). Returns every reason a prompt fails, so
// the worker can record them. Checks the worker can run on its own; web
// originality and the full persona fit are enforced by the checkers.
export function checkQuality(row: IngestRow): QualityResult {
  const reasons: string[] = [];
  const body = (row.text || "").trim();
  const title = (row.title || "").trim();
  const bodyWords = wordCount(body);
  const titleWords = wordCount(title);
  if (bodyWords < MIN_BODY_WORDS || bodyWords > MAX_BODY_WORDS) {
    reasons.push(`body is ${bodyWords} words (needs ${MIN_BODY_WORDS}-${MAX_BODY_WORDS})`);
  }
  if (titleWords < MIN_TITLE_WORDS || titleWords > MAX_TITLE_WORDS) {
    reasons.push(`title is ${titleWords} words (needs ${MIN_TITLE_WORDS}-${MAX_TITLE_WORDS})`);
  }
  const lowerBody = body.toLowerCase();
  const lowerTitle = title.toLowerCase();
  for (const phrase of FILLER_PHRASES) {
    if (lowerBody.includes(phrase)) reasons.push(`filler phrase: "${phrase}"`);
  }
  for (const phrase of GUARANTEE_PHRASES) {
    if (lowerBody.includes(phrase)) reasons.push(`guaranteed-result claim: "${phrase}"`);
  }
  if (EMAIL_RE.test(body) || PHONE_RE.test(body) || LONG_DIGITS_RE.test(body)) {
    reasons.push("personal data (email, phone, or long digit string)");
  }
  // A sentence that only restates the title.
  const sentences = lowerBody.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const normTitle = normalizeBody(title);
  for (const s of sentences) {
    if (s.length > 0 && normalizeBody(s) === normTitle) {
      reasons.push("a sentence only restates the title");
      break;
    }
  }
  const slots = extractSlots(body);
  if (slots.length > MAX_SLOTS) reasons.push(`${slots.length} [bracketed] slots (max ${MAX_SLOTS})`);
  for (const slot of slots) {
    if (slot.length < 2 || /^[^a-z]+$/i.test(slot)) reasons.push(`slot "[${slot}]" needs a descriptive name`);
  }
  const hasOutput = OUTPUT_WORDS.some((w) => lowerBody.includes(w));
  if (!hasOutput) reasons.push("no clear output named (plan, draft, checklist, explanation, comparison, …)");
  const hasConstraint =
    slots.length > 0 ||
    /\d/.test(body) ||
    CONSTRAINT_WORDS.some((w) => lowerBody.includes(w));
  if (!hasConstraint) reasons.push("no concrete constraint (who, where, how much, how long, or what they already have)");
  const category = (row.category || "").toLowerCase();
  const isParentingCategory = PARENTING_CATEGORIES.some((c) => category.includes(c));
  if (!isParentingCategory) {
    for (const persona of PARENTING_PERSONAS) {
      if (lowerBody.includes(persona)) {
        reasons.push(`persona "${persona}" does not fit this category`);
        break;
      }
    }
  }
  const needsProfessional = PROFESSIONAL_CATEGORIES.some((c) => category.includes(c));
  if (needsProfessional) {
    const hasProfessional = PROFESSIONAL_WORDS.some((w) => lowerBody.includes(w));
    if (!hasProfessional) reasons.push("health/money/legal prompt needs a 'check with a qualified professional' line");
  }
  if (row.subTopic !== undefined && row.subTopic !== null && row.subTopic.trim().length < 2) {
    reasons.push("sub-topic is too short");
  }
  return { ok: reasons.length === 0, reasons };
}
