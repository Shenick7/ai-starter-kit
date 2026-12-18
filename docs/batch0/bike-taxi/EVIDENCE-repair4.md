# Bike-taxi replacement — repair4 evidence (2026-12-18)

QA reference: comment 7831384773 — targeted edits PASS, full semantic not
cleared; row 850 generic separated-child emergency, row 950 unrelated
opening-hours instruction.

## Source verification

Local `../bike-taxi.jsonl` (1,025 rows) compared row-by-row with remote
`docs/batch0/bike-taxi/replacement-1025.md` on branch `muse/batch0-drafts`
(repo Shenick7/ai-starter-kit; bike-taxi file last changed in commit
45309587ff2814239473fe0e661dcf93b595b1eb, branch head at fetch
1f0442ba32ab83b0850ffdb501209f5d1112852d): **0 title/body differences**.
Local file used as base; no fetch-replace needed.

## Audit method (all 1,025 rows labelled in `labels.jsonl`)

Every row labelled with a native bucket (booking-riding, booking-app-support,
fares, fares-payments, safety-accessibility, rider-ops, city-use,
riding-communication, riding-carrying) and a verdict (kept / replaced) with
reason codes.

Finding: the file is built in slots. Ids divisible by 5 (205 rows) are
template-built: intent phrase + two slots + one block-filler sentence +
one rotating filler sentence, with no bike-taxi-specific decision,
constraint or mechanism in the body. Both QA examples (850, 950) are from
this slot. Block fillers are frequently unrelated to the row (opening hours
on all 12 tourist rows 915–970; "calling emergency services first" on lost
phone/wallet rows 805/810; airport security-queue buffer on arrivals rows;
temple-customs line on all temple rows; live-location line on all family
rows). 26 of the 205 bodies contain no bike/rider/helmet/fare/pickup/drop/
app/booking/mount/traffic/route anchor at all.

The other 820 rows (plain rider-ops/city-use rows and transactional
fare/payment/support/app/lost-item rows) carry specific situations and were
judged bike-taxi-native; kept byte-identical.

## Counts

- Total rows: **1,025** (ids 1–25 free, 26–1025 paid)
- Kept unchanged: **820**
- Replaced (generic-template-body): **205** (all ids divisible by 5)
  - of which off-topic-core (intent itself not a bike-taxi decision, e.g.
    850 separated child, family-coordination block, sightseeing/food-trail,
    document-check, farewell, visitor rotation): **43**
  - of which no bike anchor in old body: **26**
  - row 850 → "Child Pillion Helmet Decision"; row 950 → "Tourist Rider
    Landmark Confirmation" (opening-hours instruction removed)
- Unique titles: 1,025; unique bodies: 1,025
- Body words: 31–55 overall (replacements 31–55)
- All 15 identified block-filler sentences: **0 occurrences** in repair4

Replacements are hand-written specific situations (pickup/drop pins, gates,
helmet, mounting, bag balance, fare/app confirmation, rider messages,
suitability decisions) in `replacements.txt`; native intents retained with
concrete bodies, off-topic intents replaced with distinct bike-taxi intents.

## Gates (run 2026-12-18 on `repair4/bike-taxi.jsonl`)

| Gate | Result |
|---|---|
| `intent-check.py` | `clusters=929 gt3=0 rows_gt3=0 largest=[3, 3, 3, 3, 3] verdict=PASS` (baseline before repair: clusters=891, largest=3, PASS) |
| `auto-check-category.py --full-pairwise` | **PASS** all checks; output-word 1025/1025, constraint 1025/1025, pairwise 5-word skeleton Jaccard max 0.4909 (kept pair 837/897, pre-existing), 0 pairs ≥ 0.50 |

`bike-taxi.jsonl` sha256:
`dc06024cb3ea8b4888e4b5919e1b602789c8fc6a9ededb66223714e5d0bc0ee7`

## Files (repair4/)

- `bike-taxi.jsonl` — 1,025 rows, schema `{"id","title","category","body"}`
- `replacement-1025.md` — numbered title + body, free/paid tiers marked
- `labels.jsonl` — per-row bucket, verdict, reason codes, old/new title,
  manifest intent (all 1,025 rows)
- `replacements.txt` — the 205 hand-written replacement rows (provenance)
- `build.py`, `finalize.py` — merge/label/render scripts
- `EVIDENCE.md` — this file

## Not done (by instruction)

No push, no post, no swap, no unhide. Category stays hidden pending QA.
