# Mission 10.5M — structural audit method (reproducible)

Lead review: Issue #130 comment 7743075753. This document + the scripts and
summary artifacts in this directory make the 15 Dec 2026 full offline
structural audit reproducible. No production scan, mutation or spend.

## Corpus / snapshot basis

- 11 Dec 2026 offline pack corpus: 10,201 category packs × 1,025 rows =
  10,456,025 rows audited. Slug list matched the 11 Dec live list exactly.
- Live `/api/health` 15 Dec: 10,201 categories / 256,497 free / 10,509,070
  total. Total exceeds pack rows by 53,045 (two double categories,
  bike-insurance + school-admission at 2,050 rows, explain part; exact split
  needs DB owner). Results are snapshot-basis, not live-basis.
- Wave 1's 20 swaps landed 10 Dec, before the snapshot, so they are included.

## Normalization (audit_gate.normalize_body)

1. Unicode NFKC, lowercase.
2. Collapse whitespace to single spaces, trim.
3. Drop every character whose Unicode category starts with `P` (punctuation)
   or `S` (symbol), except `[` and `]` which are kept.
4. Collapse whitespace again, trim.

## Skeleton (audit_gate.skeleton_text)

Applied to the normalized body: every `[...]` slot becomes `[]`, and every
digit becomes `#`. This makes template variants differing only in slot name
or number identical at skeleton level.

## Near-duplicate detection

- Shingles: consecutive 5-word windows of the skeleton text (a body with
  fewer than 5 words yields one shingle: the whole text).
- Candidate generation: MinHash signature, 20 values, seeded `zlib.crc32`
  (seed = signature index); LSH with 10 bands × 2 values — two rows sharing
  any band bucket are candidates. Structure mirrors `lib/ingest.ts`
  (20 values, 10×2); the hash function differs (crc32 vs FNV-1a), so the
  candidate set differs slightly from the live gate's.
- Scoring: exact Jaccard on the two 5-word shingle sets for every candidate.
- Thresholds: near-duplicate pair = Jaccard **≥ 0.50** (same as ingest gate);
  secondary band 0.40 ≤ J < 0.50 also counted.
- Scope: **category-local only** (pairs within the same category).
  Cross-category near-duplicates were not measured.
- Caveat: LSH can miss pairs. Pair counts and affected-row counts are
  verified-pair **lower bounds**, not exact censuses of all ≥0.50 pairs.
  A brute-force all-pairs run (524,800 pairs/category) would be exact.

## Exact duplicates

- Within category: SHA-256 of normalized body, truncated to 16 bytes;
  duplicates = rows − distinct hashes.
- Global: same truncated hash seen in an earlier category (processing order
  = sorted pack paths) counts as a global duplicate row.

## Opening share

Share of rows whose first four normalized words repeat within the set
(rows in an opening group of size >1, divided by set size). Reported for
first 25 rows (index-gate basis) and all 1,025 rows.

## Unique affected rows

A row is "affected" if it appears in at least one verified pair with
Jaccard ≥ 0.50 (category-local, LSH candidates). Computed by
`affected_rows.py`, which recomputes only the 1,082 categories with
pairs50 > 0 using the identical pipeline and asserts the recomputed pair
count matches the original `results.jsonl` per category; the 9,119
zero-pair categories contribute 0. Lower bound, per LSH caveat above.
Affected ≠ "delete": it measures template entanglement, not semantic quality.

## Reproduce

```bash
# corpus layout: $AUDIT_CORPUS/<shard>/<slug>-pack.md, rows as "### N. Title"
AUDIT_CORPUS=/path/to/markdown AUDIT_OUT=/path/to/out python3 full_audit.py
AUDIT_OUT=/path/to/out python3 summarize_audit.py
AUDIT_CORPUS=/path/to/markdown AUDIT_OUT=/path/to/out python3 affected_rows.py
python3 -m unittest test_audit_gate -v
```

Original run: ~2.06h single-core compute, ₹0, resumable via results.jsonl +
hashes.bin checkpoints. Structural findings are not semantic A–G
classifications.
