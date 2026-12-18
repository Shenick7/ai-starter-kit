# Mocktails repair4 — semantic HOLD repair (18 Dec 2026 IST)

Offline draft only. No push, post, swap, unhide or publish. Category stays
hidden until QA/founder review. Base: local repair3 `mocktails.jsonl`
(light-edit 1f0442ba already present locally — verified: row 93 title
expanded, auto-check PASS before starting; remote fetch not needed).
Rows 1–318 copied byte-identical objects from repair3 (verified).

## Audit of repair3 expansion (ids 319–1,025, QA 7831384773)

- Permutation-only: **707/707**. Sole distinctness was a unique
  main+support ingredient pair (repair3 evidence); every row opened with a
  generic recipe verb and closed with one of 89 generic tails. Ingredient
  swap was the intent — exactly the QA HOLD.
- Awkward repeated finishing ("…finish finishing"): **72 rows** (incl. 503).
- Duplicated tea titles ("…Tea … Iced Tea"): **27 rows** (incl. 810).
- Acid + milk/curd combinations needing a stability method: **74 rows**
  broad heuristic, **36** strong-acid (lemon/lime/yuzu/kokum/amla/
  grapefruit/tamarind extract/pineapple/kiwi/hibiscus/acerola/passion
  fruit + milk/curd/cream), incl. 1025 (110 ml yuzu into coconut milk).
- Implausibly large acid doses (≥60 ml lemon/lime/yuzu/amla/kokum/
  tamarind): **28 rows** dose-capped in repair4 (lemon/lime 20 ml,
  yuzu 15 ml, amla/kokum 25 ml, tamarind extract 30 ml; sweet lime
  left uncapped as a mild juice).

## Repair

All 707 expansion rows rewritten. Drink identity and quantified base
ingredients retained (dose-capped where implausible); the ask rebuilt
around a distinct intent foregrounded in title and first sentence:
14 intent types × 16 specific problems each (224 problems), crossed with
service context and a concrete constraint; repeat problems differentiated
by a named angle (timing, guest wording, waste, consistency, costing,
hygiene, make-ahead, handover, scaling, fallback). Problem/drink-form
compatibility filters applied (e.g. granita only in frozen section,
fizz problems only with soda, kids versions never caffeinated,
dairy-free only where dairy present, wedding/hostel/cafe problems only
in matching contexts).

Intent counts (expansion): technique 54, equipment 51, pairing 51,
batching_scaling 51, occasion_service 51, dietary_constraint 51,
troubleshooting 51, substitution_adaptation 50, cost_budget 50,
safety_storage 50, texture_temperature 50, presentation 50,
sourcing_seasonality 49, menu_design 48. **707/707 unique intent keys**
(type|problem|angle|context|constraint) in `labels.jsonl` (all 1,025
rows labelled; base rows coarse-labelled, expansion fully).

QA rows hand-written:
- 503 "Resting Tarragon Cucumber Refresher Without Bitterness" — rest-time
  comparison, no repeated finishing, Jain option.
- 810 "Cold Steeping Chamomile Hibiscus Iced Tea" — single tea, cold-steep
  timing/colour problem.
- 1025 "Layering Yuzu Over Matcha Coconut Falooda" — yuzu cut 110→15 ml,
  floated over matcha coconut milk, never blended in; caffeine labelled;
  Jain option.

Stability/plausibility after: strong-acid + milk/curd **29 rows, all 29**
carry an explicit layer/fold-in-last/serve-at-once method; large acid
doses **0**; duplicated-tea titles **0**; awkward finishing **0**;
bitter bottle-gourd discard note retained; liquorice flagged;
caffeine-labelling instruction in 59 expansion rows; honey appears only
in exclusion/Jain context. Jain mentions **100 total** (51 expansion;
repair3 had 91 total / 42 expansion) — Jain options retained and raised.

## Gates (run on written repair4/mocktails.jsonl)

- `auto-check-category.py --full-pairwise`: **PASS** all 15 checks —
  1,025 rows, unique titles/bodies, title 3–13 words, body 32–60 words
  (expansion 48–60), output-word 1025/1025, constraint 1025/1025,
  sub-topic proxy 835 distinct title words / largest key group 2,
  full-pairwise 5-word Jaccard max 0.3289 (701/761), 0 pairs ≥0.50.
- `intent-check.py`: **PASS** — clusters=1018, gt3=0, largest=[3,2,2,2,2].
- mocktails.jsonl SHA-256:
  22dc6fb3b64e7fdc0678880387f35b800fd405c4f95fa4457aea32de58027be6

## Caveats

Intent distinctness is by construction (unique problem+angle+context+
constraint per row, labelled) and by the intent gate, but rows are
generator-composed from curated problem/decision lists, not individually
hand-written; sentence frames repeat. QA should spot-check semantic
distinctness and recipe plausibility again before any swap — especially
exotic-ingredient doses inherited from repair3, liquorice/lavender/
buchu/nettle culinary-dose safety, and Jain practice variation
(curd/fermented items flagged "confirm practice", not assumed).

## Files and undo

- `mocktails.jsonl` (1,025 rows, gate schema)
- `labels.jsonl` (1,025 intent labels)
- `replacement.md` (human-readable, intent type per row)
- `audit-expansion.json` (per-row acid-milk/dose-cap audit + counts)
- `generate_repair4.py` (reproducible generator; rerun regenerates all)
- `EVIDENCE-repair4.md` (this file)

Undo: delete the `repair4/` folder; nothing else was touched.
