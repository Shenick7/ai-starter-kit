# Mocktails repair3 — evidence (18 Dec 2026 IST)

Offline draft only. No push, post, swap, unhide or publish. Category stays hidden
until founder review of this expansion.

## What was done

Expanded repair2's 318 to 1,025 by adding 707 new prompts (ids 319–1,025).
Ids 1–318 are byte-identical objects to repair2 (verified programmatically).

Distinctness rule applied to every new prompt: a unique
main-ingredient + supporting-flavour pair, in one technique section.
No main+support pair repeats anywhere in the new set (707 unique pairs),
and any pair whose main and support words already co-occur in a repair2
title was excluded. No occasion/audience permutation of the same drink.
Spread: 176 distinct mains (max reuse 5), 95 distinct supporting flavours
(max reuse 9).

New sections: sparkling sodas/fizzes 150 (319–468), still sharbats/coolers
120 (469–588), creamy shakes/milk coolers 110 (589–698), curd lassi/chaas
70 (699–768), iced teas/cold infusions 90 (769–858), frozen slush/granita/
gola 80 (859–938), warm alcohol-free drinks 40 (939–978), jelly/seed/
falooda-style drinks 47 (979–1,025).

Method: curated ingredient lists (176 mains with flavour descriptors and
prep/safety cues; 95 supports with doses and effects; compatibility rules
by flavour group and technique), generator with varied sentence frames,
then a pairwise-similarity repair loop. Recipes are plausible by
construction: tart mains get coconut/oat bases in creamy drinks, acidic
fruit goes into curd last, seeds/stones that must be removed are named,
cook-first ingredients (quince, cranberry, rhubarb stalks only, winter
melon, grains) say so, bitter bottle gourd is flagged discard-if-bitter.

Alcohol-free: no alcohol ingredients and no alcohol-mimicking names in the
new set (scan for vodka/whisky/tequila/champagne/liqueur/beer/brandy/
bitters/wine/rum/gin/mojito/nojito = 0 hits in ids 319–1,025; the only
hits in the full file are inherited unchanged ids 43, 199, 202, which use
"nojito" — founder may want those renamed, but ids 1–318 were frozen).
Vanilla is bean only. Honey appears in 22 new rows, every one in Jain
exclusion context (no/never/without honey); sweetening is jaggery, dates,
palm/coconut sugar or none. Jain mentioned in 42 new rows (91 total),
concentrated in curd/savoury sections, with guest-practice confirmation.
Caffeine labelling prompts in 22 new rows, allergen labelling in 43.

## Gates (run on the written mocktails.jsonl, 1,025 rows)

- Schema: keys exactly `id/title/category/body`, category `mocktails`,
  ids sequential 1–1,025; unique titles 1,025; unique bodies 1,025
- New titles 3–9 words; new bodies 44–54 words (mean 51.7), each with
  quantities and a technique cue; full file bodies 32–54 words
- Intent gate (`intent-check.py`): clusters=1025, gt3=0, rows_gt3=0,
  largest=[1,1,1,1,1], verdict PASS (largest ≤3 required)
- Token Jaccard (stop-removed, intent definition), all 524,800 pairs:
  max 0.439 (ids 847/848); pairs ≥0.50: 0; pairs ≥0.45: 0
- Token Jaccard (raw tokens), all pairs: max 0.458 (ids 336/441);
  pairs ≥0.50: 0
- 5-word shingle Jaccard, all pairs: max 0.198 (ids 655/656);
  pairs ≥0.50: 0
- Defects zero in full file: doubled words in titles 0 rows, in bodies
  0 rows; "Guide Guide" 0; embedded-caps words 0; bracket placeholders 0
- mocktails.jsonl SHA-256:
  d3263123d9fa53b54bd47c7447bea1d15b87c867e05f51c9e5ea479c21e92c0e

## Auto-check (`auto-check-category.py --full-pairwise`)

PASS on counts, uniqueness, category, body length, filler, guarantees,
personal data, slots, title-restatement, parenting, disclaimer census,
sub-topic proxy (573 distinct title content words; largest key group 2),
content/skeleton hash, and full-pairwise 5-word Jaccard (max 0.231,
0 pairs ≥0.50).

FAIL on three items, all inherited from the frozen ids 1–318; every new
row passes all three:

- Title 3–15 words: 1,024/1,025 — id 93 "Sitaphal Milkshake" (2 words)
- Output word ≥95%: 900/1,025 (87.8%) — 125 missing, all in ids 1–318
  (new set 707/707)
- Concrete constraint: 995/1,025 — 30 missing, all in ids 1–318
  (new set 707/707)

Fixing these requires editing ids 1–318, which this task froze. Founder
decision needed before any swap: allow a light edit pass on repair2 rows
(output word + constraint + id 93 title), or accept ingest losses.

## Caveats

Structural gates ≠ factual/taste review. Sentence frames repeat by design
(most-used opening ≈40/707; content tokens differ enough that no pair
reaches J 0.45). Before swap/unhide: reviewer spot-check of recipe
plausibility and pairings, Jain practice variation, liquorice-root and
caffeine cautions, allergen labelling, fresh-juice/ice hygiene, and the
inherited "nojito" naming in ids 43/199/202.

## Files and undo

- `mocktails.jsonl` (1,025 rows, gate schema)
- `replacement.md` (human-readable full text by section)
- `EVIDENCE.md` (this file)

Undo: delete the `repair3/` folder; nothing else was touched.


## Light-edit pass (18 Dec 2026, founder 24h approval)

Base rows light-edited only to pass auto-check, intent unchanged: 140 rows gained a varied output-format closing sentence (output word + concrete constraint), except where a closing sentence was reworded in place. Row 93 title expanded to three-plus words (Sitaphal Milkshake At Home).
Re-run gates on final file: `auto-check-category.py --full-pairwise` PASS (all checks, output-word 1025/1025, constraint 1025/1025, guarantee clean, 0 shingle pairs >=0.50); `intent-check.py` PASS (clusters=1025, largest=1). No swap/unhide; awaiting QA.
