# Public prompt quality audit

Generated: 2026-12-02T20:03:33.282Z (UTC), 3 Dec 2026, 01:33 IST.
Scope: the free, non-retired prompts (is_free = true, retired = false) in
the live database. Read-only run: every statement ran inside a single
BEGIN READ ONLY ... ROLLBACK transaction. Slugs and counts only — no prompt
text is in this file or in public-quality.csv.

## Overall

| Measure | Value |
|---|---|
| Free, non-retired prompts | 27,435 |
| Categories with at least one free prompt | 1,100 of 1,100 |
| Prompts whose skeleton is shared in the same category | 0 (0.0%) |
| Prompts whose skeleton appears in 2+ other categories | 0 (0.0%) |
| Prompts starting with the same four words as another prompt in the same category | 13,771 (50.2%) |
| Prompts with a NULL skeleton hash | 0 |
| Median per-category same-category skeleton share | 0.0% |
| Categories with a same-category skeleton share of 0% | 1,100 |
| Categories with a same-category skeleton share of 50% or more | 0 |
| Categories where every free prompt shares a skeleton in the category | 0 |

## Definitions

- "Free" means is_free = true; "non-retired" means retired = false.
- Skeleton hash: SHA-256 of the skeleton (normalised body with the text
  inside every [ ] replaced by [] and every digit replaced by #). Prompts
  that differ only by a swapped topic word share a skeleton.
- "Same four words": the first four whitespace-separated tokens of the
  normalised body (NFKC, lowercase, punctuation/emoji stripped, whitespace
  collapsed — the same normalisation as the content hash). A prompt counts
  when another free, non-retired prompt in the same category starts with
  the same four tokens.
- "Weakest" below means the highest same-category skeleton share, then
  the highest same-first-four share, then the most free prompts.

## 20 weakest categories

| Category slug | Free prompts | Same-category skeleton | Same first four | Cross-category skeleton |
|---|---|---|---|---|
| african-cuisine | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| ahmedabad-travel | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| amarnath | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| american-cuisine | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| andaman-travel | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| andhra-travel | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| archery | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| badminton | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| beaches | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| bees | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| bhai-dooj | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| bike-taxi | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| boxing | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| breakfast-ideas | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| camping | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| candle-making | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| car-pooling | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| carpentry | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| chettinad-cuisine | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |
| chhattisgarh-travel | 25 | 0 (0.0%) | 25 (100.0%) | 0 (0.0%) |

## Notes

- The retired prompts are not in this audit. The live retired count is
  available from the database; it is not reproduced here.
- A high same-category skeleton share means the free prompts of that
  category are mostly the same template with a swapped topic word. A high
  same-first-four share means many prompts open with the same four words.
- The indexing-gate proposal (docs/indexing-gate.md) is built from this
  audit's overlap measures. The same-category skeleton share is 0% for
  every category after the section-1 retire, so the gate uses the
  same-first-four share as its operative overlap measure.
