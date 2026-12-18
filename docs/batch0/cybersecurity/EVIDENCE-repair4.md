# Cybersecurity repair4 — semantic HOLD repair evidence (18 Dec 2026 IST)

Offline draft only. No push, post, swap, unhide or publish. Category stays hidden.
QA reference: 7831384773 (rows 850 livestock insurance, 950 restaurant service
charge, 1025 tree felling flagged not cybersecurity — all three confirmed
off-topic and replaced).

## Base verification (light-edit closers)
- Local `../repair3/cybersecurity.jsonl` already includes the light-edit pass
  (commit 1f0442ba): repair3 EVIDENCE.md carries the appended light-edit note,
  row 306 ends with an added evidence-preservation closer, row 881 reads
  "performance security" (not "performance guarantee"), and the file passes
  output-word/constraint at 1025/1025. No remote fetch was needed; no
  structural regression introduced.
- Rows 1–306 and all kept expansion rows are byte-identical in content to
  repair3 (verified programmatically: only the 176 replaced ids differ).

## Audit method and rubric
- Every expansion row 307–1025 (719 rows) labelled individually in
  `labels-expansion-307-1025.csv` (id, old title, KEEP/OFF-TOPIC, reason,
  new title where replaced). Bodies were checked for borderline titles.
- KEEP only if the core task is defensive cybersecurity, fraud prevention or
  digital safety: account/device/system security, privacy controls, scam
  recognition/verification/reporting where the prevention or security action
  is central, or incident response/recovery.
- OFF-TOPIC if the core task is generic insurance coverage/claims, finance
  product choice or strategy, account/admin paperwork, consumer
  disputes/refunds/complaints without a fraud/security centre, physical
  safety, service quality/price transparency, health/wellness consumer
  choices, or travel logistics — even where a body mentioned a minor
  anti-agent or OTP detail.

## Counts
- Expansion audited: 719. KEEP: 543. OFF-TOPIC: 176 (24.5% of expansion).
- Off-topic ids: 311, 315, 320, 323, 325, 331, 334, 337, 338, 341, 342, 343,
  354, 355, 359, 361, 364, 365, 368, 374, 375, 376, 377, 381, 384, 386, 387,
  389, 409, 443, 444, 455, 456, 457, 459, 460, 461, 566, 568, 569, 572, 593,
  597, 598, 599, 600, 601, 602, 605, 608, 611, 616, 620, 628, 630, 632, 633,
  634, 635, 638, 640, 642, 643, 650, 719, 754, 759, 763, 771, 773, 774, 778,
  781, 786, 789, 792, 793, 794, 796, 797, 798, 799, 800, 801, 802, 803, 804,
  810, 820, 827, 828, 831, 833, 834, 835, 836, 837, 838, 839, 840, 841, 842,
  843, 844, 845, 846, 847, 849, 850, 851, 852, 853, 855, 856, 857, 858, 861,
  862, 863, 864, 868, 872, 873, 881, 883, 886, 931, 932, 933, 936, 937, 938,
  939, 940, 942, 943, 944, 946, 947, 948, 949, 950, 951, 952, 953, 954, 955,
  956, 957, 962, 963, 970, 974, 975, 976, 978, 985, 986, 987, 988, 1004, 1011,
  1012, 1013, 1014, 1015, 1016, 1017, 1018, 1019, 1020, 1021, 1022, 1023,
  1024, 1025.
- Largest off-topic clusters: insurance/finance product rows 820–886 and
  generic dispute rows 931–1025, as the QA examples suggested.
- All 176 replaced in place (same ids) with distinct defensive-native
  intents authored in `src/topics-1..6.txt` (title | subject | three
  topic-specific defensive details): authentication/account recovery and
  device/OS hardening (30); specific impersonation/phishing patterns with
  distinct mechanisms (30); privacy/data-protection decisions incl. DPDP
  (30); small-business controls and developer/admin defence (30);
  application-security, logging/disclosure and incident response for
  distinct systems (29); family/travel/payment-control scenarios (27).
  No audience/time/format permutation; no padding.
- Flagged rows now: 850 "Least Privilege Database User Accounts",
  950 "Creator Channel Hijack First Response",
  1025 "Cheque Image Sharing Risks With Buyers".
- Regenerate deterministically with `python3 src/generate.py`.

## Gates (run on final file, 18 Dec 2026)
- `auto-check-category.py --full-pairwise`: **PASS all checks** — 1,025 rows,
  IDs complete, titles/bodies unique 1025/1025, title 3–15 words, body
  25–60 words, output-word 1025/1025, concrete constraint 1025/1025, filler
  clean, guaranteed-result clean, personal data clean, slots clean,
  title-restatement clean, disclaimer census 20/1025 (top sentence x1),
  sub-topic proxy 1,801 distinct title content words / 1,025 topic-keys,
  content/skeleton hash clean, full pairwise 5-word-shingle Jaccard over
  524,800 pairs: max 0.1781, 0 pairs ≥0.50.
- `intent-check.py`: **PASS** — clusters=1025, gt3=0, rows_gt3=0,
  largest=[1,1,1,1,1] (every row its own cluster).
- Extra scans: body token Jaccard max 0.410 (rows 653/824, both kept
  repair3 rows); title-token Jaccard ≥0.5 pairs: 4, all pre-existing
  repair3 pairs judged distinct (e.g. DSC safety vs DSC renewal reminders);
  doubled words 0; bracket placeholders/TODO 0. New-row body length
  44–57 words. Titles unique 1,025/1,025; bodies unique 1,025/1,025.

## Safety and accuracy
- Defensive only: recognition, hardening, privacy, verification, reporting
  and recovery. Offensive techniques appear only as prevention/response
  topics (e.g. SQL injection defence, SSRF prevention) with no exploit
  instructions. No real personal data. DPDP/UIDAI/SEBI routes named are
  real; procedural details are general guidance for reviewer spot-check.

## Caveats for reviewer (Claude/ChatGPT)
- Borderline KEEPs are concentrated in fraud-verification scenarios
  (operator/agent/seller verification where deception prevention is the
  core task) and privacy/consent controls. If QA wants a narrower
  pure-infosec boundary, those are the rows to sample next; they were kept
  deliberately under the stated rubric, not overlooked.
- Replacement bodies reuse the repair3 rotating sentence frames, so frame
  repetition is visible on bulk reading; content details are topic-specific.
- Semantic distinctness of the 176 new intents still warrants QA sampling
  before any swap; structural gates pass with wide margins.

## Undo
Delete the `repair4/` folder; repair3 and all earlier drafts are untouched.
Nothing was pushed, posted, swapped or unhidden.

Done: 719 expansion rows labelled, 176 off-topic replaced, both gates PASS.
Waiting on founder/QA: semantic re-check of repair4 before any swap decision.
Risks: borderline fraud-verification/privacy keeps may still exceed QA's
intended category boundary; frame repetition remains.
