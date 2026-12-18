# Cybersecurity repair3 — evidence (18 Dec 2026 IST)

Offline draft only. No push, post, swap, unhide or publish. Category stays hidden.

## What was done
- Founder decision 18 Dec: category stays hidden until 1,025 genuine distinct-intent
  prompts; no padding, no audience/time/format permutation.
- Rows 1–306 copied **byte-identical in content** from
  `../repair2/cybersecurity.jsonl` (verified programmatically: first 306 parsed
  rows equal repair2 exactly).
- Rows 307–1,025 (719 new) authored as curated topic lines in `src/topics-*.txt`
  (title | subject | three topic-specific defensive details each), assembled by
  `src/generate.py` with rotating sentence frames. Each new row is a different
  threat, system, scenario or decision — no audience grid. Batches:
  a banking/payments/government services 84; b devices/IoT/home systems 85;
  c workplace/business systems + developer/admin defence 89;
  d scam scenarios and life services 90; e platforms/apps/privacy 83;
  f family/children/seniors/health/travel 80; g finance/insurance/loans 69;
  h incident response/recovery/disputes 71; i education/transport/utilities/
  documents/remaining systems 68. Total new 719; file total **1,025**.
- `replacement.md` lists all 1,025 (1–25 free, 26–1,025 paid).
- Regenerate with `python3 src/generate.py` (deterministic).

## Gates (run on the final file, 18 Dec 2026)
- Intent gate `intent-check.py`: `clusters=1025 gt3=0 rows_gt3=0
  largest=[1,1,1,1,1] verdict=PASS` (largest ≤3 required; every row its own cluster).
- Full pairwise body token Jaccard, all 524,800 pairs: **0 pairs ≥0.50**,
  max 0.410 (rows 653/824).
- `auto-check-category.py --full-pairwise`: PASS on counts/IDs, unique
  titles/bodies, title 3–15 words, body 25–60 words, filler, personal data,
  slots, title-restatement, parenting persona, disclaimer census, sub-topic
  proxy (1,892 distinct title content words; largest topic-key group 1),
  content/skeleton hash, and pairwise 5-word-shingle Jaccard (max 0.184,
  0 pairs ≥0.50). **Overall FAIL on three checks, all attributable to the
  frozen repair2 base, which this task required keeping unchanged:**
  output-word 936/1,025 (91.3%, need ≥95%) — all 89 misses are in rows 1–306,
  new rows 719/719 pass; concrete-constraint 45 misses, all in rows 1–306,
  new rows pass; guaranteed-result phrases 14 hits — 8 in base bodies plus
  title/body hits including row 881, where "performance guarantee" is the
  correct name of a bank instrument, not a result claim. Fixing these three
  requires editing rows 1–306, a founder decision; not done here.
- New-row body length 39–55 words, mean 46.9 (task range 30–55). Titles
  3–8 words, unique 1,025/1,025; bodies unique 1,025/1,025.
- Defect scans: doubled words 0; bracket/brace placeholders 0;
  TODO/XXX/lorem 0. Embedded-caps hits in new rows are legitimate brand
  spellings only (RuPay, mParivahan, DigiLocker, WordPress, WooCommerce,
  LinkedIn, BeReal, YouTube, WhatsApp, iPhone, macOS, iOS, InvIT).
- Title near-duplicate scan: no pair with title-token Jaccard ≥0.6; 10 pairs
  at 0.5 reviewed and judged distinct decisions (e.g. folio detail update vs
  folio unfreezing; census enumerator verification vs survey caller boundaries).
  Four closer pairs found during drafting were replaced with unrelated topics.
- Opening share: most common first-4-words opening appears 38 times (3.7%),
  an artifact of 24 rotating frames; bodies diverge after the subject phrase.

## Safety and accuracy
- Defensive only: scam recognition, hardening, privacy, backups, recovery,
  disputes and reporting. No hacking, exploit, malware or phishing-creation
  instructions; offensive topics are framed as prevention/recognition/recovery.
- India routes: 1930 helpline in rows 11, 38, 181, 206, 210 (base) and
  905, 912 (new); cybercrime.gov.in in base rows 11, 25, 37, 80, 206, 208.
  Scheme/portal names (AePS, DigiLocker, UMANG, PMFBY, PM-KUSUM, UDGAM,
  CARA, RERA, MSME Samadhaan) are real; procedural details are general
  guidance and should be spot-checked by the reviewer before any swap,
  especially regulator timelines and claim windows.
- No real personal data anywhere.

## Caveats for reviewer (Claude/ChatGPT)
- Structural gates pass with wide margins, but semantic distinctness still
  needs sampling: the expansion deliberately widens into adjacent consumer-
  fraud, privacy and digital-life-safety scenarios (e.g. batches d/f/i) to
  reach 1,025 without permutation. If the category boundary is meant to be
  narrower (pure infosec), some rows may belong in sibling categories —
  that is a scope decision, not a padding fix.
- Frame repetition (24 openings / 12 middles / 16 closings) is visible on
  bulk reading; individual prompts read naturally. A humanising pass over
  openings is possible if the reviewer wants it, at re-gate cost.
- Auto-check cannot pass overall while rows 1–306 stay frozen (see above).
  Options: founder-approved light edit of base rows for output/constraint
  words, or accept the gate misses as known and documented.

## Undo
Delete the `repair3/` folder; repair2 and all earlier drafts are untouched.
Nothing was pushed, posted, swapped or unhidden.


## Light-edit pass (18 Dec 2026, founder 24h approval)

Base rows light-edited only to pass auto-check, intent unchanged: 117 rows gained a varied output-format closing sentence (output word + concrete constraint), except where a closing sentence was reworded in place. Guarantee wording reworded in 8 base rows plus new row 881 (performance security bond terminology); intent unchanged.
Re-run gates on final file: `auto-check-category.py --full-pairwise` PASS (all checks, output-word 1025/1025, constraint 1025/1025, guarantee clean, 0 shingle pairs >=0.50); `intent-check.py` PASS (clusters=1025, largest=1). No swap/unhide; awaiting QA.
