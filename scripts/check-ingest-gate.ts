// Unit tests for the E2 near-duplicate gate (adopted 3 Dec 2026, Grok decision
// on Issue #15 comment 7366419012): exact Jaccard >= 0.50 on the 5-word
// skeleton shingle sets, computed only for pairs that share an LSH band.
// Candidates with a MinHash estimate >= 0.2 are re-scored, highest first,
// capped at 200 per new row.
//
// All pairs below are SYNTHETIC (made-up bodies and constructed shingle
// sets). No live prompt text, no titles, no excerpts. Run by CI:
//   npx tsx scripts/check-ingest-gate.ts
// Exits non-zero on the first failed assertion.
import assert from "node:assert/strict";
import {
  isNearDuplicate,
  jaccardExact,
  minhashSignature,
  normalizeBody,
  shingles,
  skeletonText,
} from "../lib/ingest";

let checks = 0;
function check(actual: unknown, expected: unknown, label: string): void {
  checks++;
  assert.equal(actual, expected, `${label}: expected ${String(expected)}, got ${String(actual)}`);
}

// --- Exact Jaccard boundary (pure function, deterministic) ---
// Two 10-shingle sets sharing 6 -> 6/14 = 0.4286 (just below 0.50).
const A10 = Array.from({ length: 10 }, (_, i) => `alpha shingle number ${i}`);
const B10 = [...A10.slice(0, 6), "beta one", "beta two", "beta three", "beta four"];
check(jaccardExact(A10, B10) < 0.5, true, "exact Jaccard 0.4286 is below 0.50 (accept)");
// Two 30-shingle sets sharing 19 -> 19/41 = 0.4634 (just below 0.50).
const A30 = Array.from({ length: 30 }, (_, i) => `oak shared shingle ${i}`);
const B30 = [
  ...A30.slice(0, 19),
  ...Array.from({ length: 11 }, (_, i) => `oak other shingle ${i}`),
];
check(jaccardExact(A30, B30) < 0.5, true, "exact Jaccard 0.4634 is below 0.50 (accept)");
// Two 6-shingle sets sharing 4 -> 4/8 = 0.5 exactly (at the threshold).
const D6 = Array.from({ length: 6 }, (_, i) => `delta shingle number ${i}`);
const E6 = [...D6.slice(0, 4), "epsilon one", "epsilon two"];
check(jaccardExact(D6, E6) >= 0.5, true, "exact Jaccard 0.5 is at the threshold (reject)");
// Two 10-shingle sets sharing 7 -> 7/13 = 0.5385 (above 0.50).
const C10 = [...A10.slice(0, 7), "gamma one", "gamma two", "gamma three"];
check(jaccardExact(A10, C10) >= 0.5, true, "exact Jaccard 0.5385 is above 0.50 (reject)");
// Degenerate cases.
check(jaccardExact([], []), 0, "exact Jaccard of two empty sets is 0");
check(jaccardExact(A10, A10), 1, "exact Jaccard of identical sets is 1");

// --- isNearDuplicate with synthetic bodies ---
// A single-word swap must reject: exact Jaccard 0.7143, estimate 0.65.
const baseBody =
  "Write a weekly plan for a small home garden with five beds, listing the seeds to sow, the watering days, the tools to use, the expected harvest, and the compost to add each week.";
const swapBody = baseBody.replace("garden", "balcony");
function prep(body: string) {
  const sh = shingles(skeletonText(normalizeBody(body)));
  return { sh, sig: minhashSignature(sh) };
}
const base = prep(baseBody);
const swap = prep(swapBody);
check(
  isNearDuplicate(base.sig, base.sh, [{ sig: swap.sig, shingles: () => swap.sh }]),
  true,
  "single-word swap rejects (exact 0.7143)",
);
// Clearly different text must accept: exact Jaccard 0, estimate 0.
const differentBody =
  "Plan a three day train journey from the hills to the coast, listing the stations to stop at, the tickets to book, the food to pack, the views to enjoy, and the hotel to stay in each night.";
const different = prep(differentBody);
check(
  isNearDuplicate(base.sig, base.sh, [{ sig: different.sig, shingles: () => different.sh }]),
  false,
  "clearly different text accepts (exact 0)",
);
// Exact Jaccard just below 0.50 must accept, decided by the exact score:
// the oak pair has estimate 0.50 (so it passes the 0.2 pre-filter) and
// exact 0.4634 (below the threshold).
check(
  isNearDuplicate(minhashSignature(A30), A30, [
    { sig: minhashSignature(B30), shingles: () => B30 },
  ]),
  false,
  "exact Jaccard 0.4634 accepts (estimate 0.50, exact below threshold)",
);
// Exact Jaccard above 0.50 must reject, decided by the exact score:
// the C10 pair has estimate 0.25 (so it passes the 0.2 pre-filter) and
// exact 0.5385 (above the threshold).
check(
  isNearDuplicate(minhashSignature(A10), A10, [
    { sig: minhashSignature(C10), shingles: () => C10 },
  ]),
  true,
  "exact Jaccard 0.5385 rejects (estimate 0.25, exact above threshold)",
);
// No candidates at all: accept.
check(isNearDuplicate(base.sig, base.sh, []), false, "no candidates accepts");

console.log(`ingest gate tests: ${checks} checks passed`);
