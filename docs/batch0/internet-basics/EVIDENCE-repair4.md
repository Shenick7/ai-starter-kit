# Internet Basics repair4 — semantic HOLD evidence (18 Dec 2026 IST)

Offline draft only. No push, post, swap, unhide or publish was done.

## Base verification

Local `repair3/internet-basics.jsonl` already contains the later light-edit
pass (its EVIDENCE.md records it; re-run locally before repair4:
`auto-check-category.py --full-pairwise` PASS all checks, output/constraint
1025/1025, guarantee clean; `intent-check.py` PASS clusters=1025 largest=1).
So the remote `muse/batch0-drafts` fetch was not needed. QA 7831384773
examples confirmed in the local base: row 850 municipal accountability,
950 telecom calling packs, 1025 photography consent — all OFF, all replaced.

## Audit (expansion ids 301–1,025 only, per task)

Rule: core task must be internet/web/browser/email/online-safety/search/
files/cloud basics for a beginner. General telecom plans, civic/legal/utility
subject, photography technique/ethics, finance products, subject learning,
device hardware/accessibility settings and generic productivity are OFF unless
the online task itself is central. Borderline keeps under that rule: filing,
tracking, downloading or paying on an official portal stays ON (including
770 municipal grievance *tracking* and 772 RTI *filing* online), while
following municipal accountability news (850) is OFF; online booking/payment
mechanics stay ON, product-choice subject (FD/SIP/insurance/EMI) is OFF;
video-call, messaging, account, privacy and scam rows stay ON.

Every expansion row labelled in `labels-301-1025.md` / `.jsonl`:
**725 labelled — 575 ON, 150 OFF (20.7% of expansion).**

OFF by reason: subject learning/generic productivity 17; photography
technique/ethics 16; device accessibility/hardware settings 16; telecom
plan/finance shopping 15; device hardware troubleshooting 14; finance
products 11; civic/legal/utility subject 10; travel subject/generic
productivity 10; health/business subject apps 9; general telecom plans 8;
smart-home/health devices 8; generic routine/photography consent 4;
non-internet technology 3; physical plant/hardware 3; device appearance/
generic assistant 2; weather/civic subject 2; household routine 2.

## Replacement

All 150 OFF rows replaced (changed-id set verified equal to OFF label set);
ids 1–300 and the 575 ON expansion rows are identical objects to repair3
(875 unchanged, 150 changed). Replacements are curated distinct beginner
internet-native intents — browser mechanics, search, email, messaging,
accounts, privacy, named scam types, Wi-Fi/data, apps, files/cloud,
social/shopping/banking mechanics, government-portal and travel-booking
mechanics, news verification, family online safety, internet troubleshooting,
backup and online etiquette — each with its own specific detail/check
sentence, rendered through 15 varied frames with deterministic frame
reassignment where token similarity neared 0.47. No audience/format
permutation, no padding. Old → new title map is in `replacement.md`;
construction is reproducible via `build.py`.

QA rows now: 850 Photo Metadata Before Upload; 950 Saved Payment Methods
Cleanup; 1025 Forwarding With Source Credit.

## Gates (measured on repair4/internet-basics.jsonl)

- Rows 1,025; ids 1–1,025 complete; unique titles 1,025/1,025; unique bodies 1,025/1,025
- New titles 3–5 words; new bodies 35–54 words, mean 42.7
- `auto-check-category.py --full-pairwise`: **PASS** (all 15 checks;
  output-word 1025/1025, constraint 1025/1025, guarantee/filler/personal-data
  clean, disclaimer census 2/1025, sub-topic proxy 1,024 distinct keys,
  check 15 full-pairwise 5-word-shingle Jaccard 524,800 pairs,
  max 0.2333 ids 481/1021, 0 pairs ≥0.50)
- `intent-check.py`: **PASS** (clusters=1025, gt3=0, rows_gt3=0, largest=[1,1,1,1,1])
- Full pairwise token Jaccard: max 0.480 (ids 463/607, both pre-existing ON
  rows unchanged from repair3); 0 pairs ≥0.50
- Doubled consecutive words: 0

## Caveats / undo

Ids 1–300 were out of audit scope for this task and are unchanged; some
inherited rows there are broader than the strict rule above — a separate
decision if QA extends the audit. Semantic labels are judgement calls at the
borderline (portal mechanics kept ON); the label file records every call so
QA can flip individual rows. Undo: discard `repair4/`; repair3 is untouched.

## Files

- `internet-basics.jsonl` — 1,025 rows, id/title/category/body
- `replacement.md` — audit summary, old → new map, all 1,025 prompts
- `labels-301-1025.md` / `labels-301-1025.jsonl` — every expansion row labelled
- `EVIDENCE-repair4.md` — this file
- `build.py` — reproducible construction (labels, reasons, replacement intents)
