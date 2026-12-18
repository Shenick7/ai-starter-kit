# Internet Basics repair3 — evidence (18 Dec 2026 IST)

Offline draft only. No push, post, swap, unhide or publish was done.

## What was built

Founder decision 18 Dec: category stays hidden until 1,025 genuine prompts; no padding, no audience/format permutation. Repair3 keeps repair2 ids 1–300 byte-identical (verified by object equality against repair2/internet-basics.jsonl) and adds ids 301–1,025: 725 new distinct beginner tasks across 28 areas (government services 38; browsers, scams, troubleshooting, everyday services 30 each; concepts, messaging, apps, files, shopping/banking, travel, learning 28 each; search, email, accounts, photos, news 27 each; Wi-Fi, mobile data, social 26 each; URLs, privacy, accessibility, family safety 25 each; plans/bills 20; smart home 15; backup 14; etiquette 10). Each new row is a different concept, service, setting, scam type, symptom or job with its own specific detail/check sentence — not the same task re-aimed at another audience or format. Construction disclosed in replacement.md: curated task+check rendered through 36 varied instruction frames, with deterministic frame reassignment where token similarity hit the gate.

URL/domain advice is correct throughout: owner is the registrable domain (name immediately before the ending, two-part endings like gov.in/co.in counting as one), trusted names on the left are deceptive subdomains, text after the first slash is only a path, and padlock/https means encryption to the owner, not honesty.

## Gates (measured on repair3/internet-basics.jsonl)

- Rows: 1,025; ids 1–1,025 complete; ids 1–300 identical to repair2; unique titles 1,025/1,025; unique bodies 1,025/1,025
- Title words: 3–8 (gate 3–15)
- New body words (ids 301–1,025): 31–54, mean 38.1 (gate 30–55). Full file 31–58; the single 58-word body is inherited id 31, kept unchanged as instructed.
- intent-check.py: clusters=1025, gt3=0, rows_gt3=0, largest=[1,1,1,1,1], verdict=PASS (gate largest ≤3)
- Full pairwise token Jaccard (524,800 pairs): max 0.480 (ids 463/607); pairs ≥0.50: 0 (gate <0.50)
- Defects: doubled consecutive words 0 (incl. title+body boundary); embedded-caps words 0; bracket placeholders 0
- auto-check-category.py --full-pairwise: run in full. PASS on counts/ids/uniqueness/category, title and body length, filler, personal data, slots, title-restatement, parenting persona, disclaimer census, sub-topic proxy (1,024 distinct title topic-keys, largest group 2), content/skeleton hash, and check 15 full-pairwise 5-word-shingle Jaccard (524,800 pairs, max 0.2459 ids 769/805, 0 pairs ≥0.50).
- auto-check overall verdict: FAIL, entirely from inherited ids 1–300 that were required to stay unchanged: check 4 output-word 897/1,025 = 87.5% (all 128 misses are in ids 1–300; new rows 725/725 pass), check 5 constraint-word 983/1,025 (42 misses, all in ids 1–300; new rows pass), check 7 guaranteed-claim 2 phrase hits in inherited id 87 ("Guaranteed Returns" scam topic). Fixing these requires editing ids 1–300, which this task forbade; it is a founder/parent decision, not silently done.

## Caveats

Structural gates passing is not a semantic quality guarantee. Frames rotate, so a spot-check should sample across areas for grammar fit, factual accuracy (government service names/fees, banking and scheme details change), and genuine distinctness before any swap/unhide. Safety scope is beginner safe-browsing/privacy/fraud awareness only; no credential collection is requested anywhere, and OTP/PIN mentions are warnings never to share them. Pricing/free-paid split is not assumed here.

## Files

- internet-basics.jsonl — 1,025 rows, id/title/category/body schema
- replacement.md — structure, URL rule, construction note, all 1,025 prompts
- EVIDENCE.md — this file


## Light-edit pass (18 Dec 2026, founder 24h approval)

Base rows light-edited only to pass auto-check, intent unchanged: 157 rows gained a varied output-format closing sentence (output word + concrete constraint), except where a closing sentence was reworded in place. Guarantee wording reworded in inherited row 87 (promised returns scam topic); row 31 closing sentence shortened to add output/constraint words within length gate.
Re-run gates on final file: `auto-check-category.py --full-pairwise` PASS (all checks, output-word 1025/1025, constraint 1025/1025, guarantee clean, 0 shingle pairs >=0.50); `intent-check.py` PASS (clusters=1025, largest=1). No swap/unhide; awaiting QA.
