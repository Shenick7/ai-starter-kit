# Mocktails repair2 — evidence (18 Dec 2026 IST)

Offline draft only. No push, post, swap, unhide or publish. Held 1,025-row draft in the parent folder was not modified.

## Honest count decision

318 prompts, not 1,025. The held draft was ~50 topics × 20 audiences (intent-check on it: clusters=355, largest cluster 20, FAIL; 22 doubled-word rows including "Guide Guide" titles). Genuinely distinct alcohol-free drinks/guides — distinct recipes, ingredients, techniques and occasions, with no audience-multiplication — support 318 in this repair. Padding to 1,025 would reintroduce the repetition that caused the hold. Suggested split if the 25-free model is retained: 25 free (ids listed in replacement.md) + 293 paid. Count/pricing/advertising change is a founder decision; do not advertise 1,025 for mocktails on this set.

## Composition (318)

- Indian sharbats and traditional coolers: 36
- Fruit spritzers and sodas: 40
- Creamy, milk and curd drinks: 32
- Tea, herbal and infusion coolers: 32
- Frozen slush, granita and gola: 24
- Jain-friendly savoury and fruit coolers: 28 (dedicated section; no onion, garlic or honey; guest-practice confirmation)
- Occasion menus and serving plans: 32 (festivals, wedding, baby shower, Jain/low-sugar labelling, fasting, elderly, pregnancy-friendly, diabetic-friendly)
- Technique, syrups, ice and garnish guides: 40
- Ingredients, substitutions and low-sugar choices: 30
- Cafe, stall and safe service guides: 24

Jain mentioned in 49 rows total. Honey appears in 31 rows, every one in exclusion context (no onion/garlic/honey, honey-free, instead of honey); sweetening otherwise uses sugar, jaggery or dates. No alcohol ingredients: pattern scan for vodka/whisky/whiskey/tequila/champagne/liqueur/beer/brandy/bitters/wine/rum/gin = 0 hits ("alcohol-free/zero-alcohol" are exclusions). Vanilla is bean/powder or alcohol-free flavouring; the vinegar-shrub guide flags Jain guests may skip it.

## Gates (run on the written mocktails.jsonl)

- Schema matches existing jsonl: keys exactly `id/title/category/body`, category `mocktails`, ids sequential 1–318
- Rows: 318; unique titles 318; unique bodies 318
- Body words: min 32, max 46, mean 36.9; rows outside 30–60: 0
- Intent gate (`intent-check.py`, body-token J≥0.45 union-find): clusters=318, gt3=0, rows_gt3=0, largest=[1,1,1,1,1], verdict PASS (largest ≤3 required)
- Token Jaccard, all 50,403 pairs: max J 0.325 (ids 47/132); pairs J≥0.50: 0; pairs J≥0.45: 0
- 5-word shingle Jaccard, all pairs: max J 0.139 (ids 167/173); pairs J≥0.50: 0
- Defects zero: doubled words in titles 0 rows, in bodies 0 rows; "Guide Guide" 0; embedded-caps words 0; bracket placeholders 0; title-last-word = body-first-word 0
- mocktails.jsonl SHA-256: 9631f1fe98a04719a6b78b7c8cfa83c12403598217d0b50d63cdd813cb037b0e

## Method note

Each prompt was authored as a distinct drink/guide with its own ingredients/technique and focus question; sentence frames were assigned to minimise token similarity between rows (with semantic-fit guards, e.g. no picnic-flask milk drinks, no elder/teenager chilli or coffee frames). Frame reuse exists (most-used opening 17/318) but content tokens differ enough that no pair reaches J 0.45.

## Caveats

Structural gates ≠ factual review. Before any swap/unhide: reviewer spot-check of recipe plausibility, Jain practice variation (rows say confirm with guests), fresh-juice/ice hygiene, pregnancy/diabetic/fasting guidance wording, and the founder decision on honest count vs pack pricing/advertising.

## Files and undo

- `mocktails.jsonl` (318 rows, gate schema)
- `replacement.md` (human-readable full text by section, honest-count rationale, suggested free ids)
- `EVIDENCE.md` (this file)

Undo: delete the `repair2/` folder; nothing else was touched.
