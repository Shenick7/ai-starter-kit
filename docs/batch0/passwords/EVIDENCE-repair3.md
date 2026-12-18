# Passwords replacement — repair3 evidence (2026-12-18)

## Count

**1,025 prompts.** Ids 1–25 free, ids 26–1025 paid (1,000 paid).
Ids 1–269 are the repair2 honest set, kept byte-identical (verified:
first 269 rows equal repair2 rows exactly). Ids 270–1025 are 756 new
prompts, each a distinct real situation/system/failure-mode/decision:
OS and device login, browsers, password-manager operations, authentication
methods, recovery failure modes, scams and incidents, money and Indian
government services, enterprise/developer access, family and accessibility,
privacy, creators, trades, physical security, emerging tech (seed phrases,
multisig, CBDC, digital ID), health/education/travel systems, training and
policy artefacts, everyday services, account lifecycle, community and
professional systems, licensing/regulatory accounts, and leisure systems.
No audience/time/format permutation of a core task; distinct service types
carry distinct tasks (different records, approvals, failure modes), not
identical wording with a swapped noun.

During drafting, ~54 candidate entries that re-tread repair2 intents
(SIM swap, KYC scam, house/pet/babysitter access, dormant-account deletion,
Wi-Fi QR sharing, etc.) were identified against the repair2 title list and
removed/replaced before finalising.

## Method

`gen.py` holds the 756 curated (title, body) entries hand-written for this
expansion, plus 72 varied output-format closing sentences. A closer is
appended only when a body is under 30 words or lacks an output/constraint
word (582 appends; most-reused closer 11 times). Bodies read as natural
requests; no bracket placeholders anywhere.

## Gates (run 2026-12-18 on `passwords.jsonl`)

| Gate | Result |
|---|---|
| `intent-check.py` | `clusters=1025 gt3=0 rows_gt3=0 largest=[1,1,1,1,1] verdict=PASS` (largest ≤ 3 required; actual largest = 1) |
| Pairwise body token Jaccard (raw lowercase token sets, all 524,800 pairs) | max **0.4583** (ids 791/1012) — all < 0.50 |
| Doubled words (within title, within body) | 0 / 0 |
| Bracket placeholders / slot misfills | 0 |
| Embedded-caps corruption (`[a-z][A-Z]` inside a word) | 0, whitelisting correct spellings WhatsApp, DigiLocker, YouTube, iPhone, BitLocker, FileVault, UPnP |
| Unique titles / bodies | 1025 / 1025 |
| Title word count | min 3, max 8 (3–15 required) |
| Body word count | min 30, max 52 (30–55 required for new; kept rows 32–45) |
| Kept rows unchanged | ids 1–269 identical to repair2 |

## auto-check-category.py --full-pairwise (honest result: FAIL, 2 checks)

All checks pass except:

- **Check 4 output-word ≥95%**: 946/1025 (92.3%). New rows are 756/756;
  kept repair2 rows are 190/269. This cannot reach 95% (needs 974) without
  editing kept rows, which this task forbade.
- **Check 5 concrete constraint (100% required)**: 999/1025. All 26 rows
  without a constraint word are in the kept repair2 set; new rows 756/756.

Notable passes: counts/ids/unique, title/body lengths, no filler/guarantee/
personal-data/slots, disclaimer census (top sentence ×7, cap 10), sub-topic
proxy (1,752 distinct title content words), no duplicate content/skeleton
hash, full-pairwise 5-word skeleton Jaccard max **0.3077**, 0 pairs ≥ 0.50.

Decision for parent/founder: either accept these two gate shortfalls as
inherited from the kept set, or authorise touching kept rows (e.g. appending
output-format closers to the 79 kept rows lacking an output word) in a
separate pass. Not done here, per instruction to keep ids 1–269 unchanged.

## QA flag

Later chunks include niche account-system prompts (trade, licensing,
community and leisure systems). Each has a distinct task, but a reviewer
may judge some as category-adjacent rather than core "passwords" — spot-check
ids ~850–1025 before any swap decision.

## Files

- `passwords.jsonl` — 1,025 rows, schema `{"id","title","category","body"}`.
- `replacement.md` — numbered title + body, tier marked (25 free, 1,000 paid).
- `EVIDENCE.md` — this file.
- `gen.py` — generator with the 756 curated entries (provenance/rebuild).

## Not done (by instruction)

No push, no post, no swap, no unhide. Category stays hidden pending
parent/founder QA.


## Light-edit pass (18 Dec 2026, founder 24h approval)

Base rows light-edited only to pass auto-check, intent unchanged: 96 rows gained a varied output-format closing sentence (output word + concrete constraint), except where a closing sentence was reworded in place. No guarantee-phrase rows.
Re-run gates on final file: `auto-check-category.py --full-pairwise` PASS (all checks, output-word 1025/1025, constraint 1025/1025, guarantee clean, 0 shingle pairs >=0.50); `intent-check.py` PASS (clusters=1025, largest=1). No swap/unhide; awaiting QA.
