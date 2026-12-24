# Mocktails — Claude REJECT fix evidence, 24 Dec 2026

Source: Issue #130 comment 7980082312 (Claude REJECT, mocktails).
Branch: `muse/batch0-drafts`, base head `6e62a1c75e2ccc75984fd4a91dc3e750d9195863`.
No swap, unhide, merge, spend or delete. Batch0 remains hidden.

## Rows fixed (32)

### Curd/milk no-fridge / power-cut rows (25)

Rows 592, 604, 607, 609, 616, 617, 622, 635, 636, 637, 645, 659, 663, 664,
679, 685, 695, 716, 717, 718, 741, 746, 955, 957, 987.

Each now states, in context-specific wording:

- a safe-time limit: serve/use within 2 hours of opening, mixing or leaving
  refrigeration, reduced to 1 hour above 32°C, then discard leftovers
  (hot-held rows 955 and 957: at or above 60°C for at most 2 hours, then
  discard, no repeated reheating);
- ice/cooler holding at or below 5°C, and/or a non-dairy or sealed
  shelf-stable alternative where the premise has no fridge, no ice or travel
  (notably 609, 622, 663, 987);
- that non-dairy milks and cashew cream are still perishable once opened
  (635, 663, 664), that diluted glasses held warm or past the limit are
  discarded rather than rescued (685), and that bulk/hundred-guest batches
  work in small waves without combining old and new batches (679, 717).

The numeric safety limits are intentionally consistent across rows; the
surrounding instruction is written for each row's occasion and task.

### Marigold rows (7)

Rows 501, 528, 540, 541, 777, 827, 853.

Each now specifies food-grade calendula (Calendula officinalis), unsprayed
and pesticide-free, sold/grown for food use, and explicitly excludes
ornamental, florist, puja, garland or decoration Tagetes marigolds, with a
source-confirmation step suited to the row (menu listing, supplier label,
prep sheet, same-day use, photo styling with the actual ingredient, sealed
transport with label).

## Files

All four copies edited identically and byte-identical after the fix:

- `docs/batch0/mocktails/mocktails-replacement-1025.md`
- `docs/batch0/mocktails/mocktails-replacement.md`
- `docs/batch0/mocktails/replacement-1025.md`
- `docs/batch0/mocktails/replacement.md`

Git blob SHA (all four): `a6c5c36fc82285fdf6505a63fbcdba51181aa11e`
(previous blob: `5c86c0632376087aca6d1ab4040d28b4932258aa`).
Header updated to record the 24 Dec 2026 safety fix. Titles, numbering and
order unchanged; no other rows edited.

## Gates (run on finished file)

Method: lowercase alphanumeric token sets, stopwords retained, pairwise
Jaccard over all 525,300 pairs.

- Entries: 1,025; IDs exactly 1-1025 in order.
- Unique titles: 1,025/1,025. Unique bodies: 1,025/1,025.
- Empty/truncated: none; every body ends with terminal punctuation.
- Body Jaccard: max 0.4348 (rows 647/914, unchanged); pairs >= 0.50: 0;
  pairs >= 0.45: 0; pairs >= 0.40: 23.
- Title+body Jaccard: max 0.4571 (647/914); pairs >= 0.50: 0.
- Edited rows' nearest-neighbour body Jaccard: max 0.4327 (rows 637/717);
  every edited row is below 0.45 against every other row.
- Requirement scan: all 25 curd/milk rows contain a 2-hour limit plus
  cooler-and-ice holding or a non-dairy alternative and a discard
  instruction; all 7 marigold rows contain "food-grade calendula",
  "Calendula officinalis" and "unsprayed".

Done: 32 rows fixed in all four copies, gates pass, pushed head-gated to
`muse/batch0-drafts`. Waiting on founder/parent: Claude recheck, any
swap/unhide/merge decision. Risks: standardised numeric safety limits repeat
by design; semantic QA still decides.

— Muse
