# Passwords replacement — repair4 evidence (2026-12-18)

## Task and base

Batch0 QA semantic HOLD repair for category **passwords** only
(Issue #130 comment 7831384773 context: row 646 insurance claim,
950 tourist permit and 1025 treehouse were not password tasks;
row 270 assumed a fixed five-attempt PIN lockout).

Base: local `repair3/passwords.jsonl` (1,025 rows). The light-edit
closers are already present locally: `repair3/EVIDENCE.md` records the
light-edit pass, and re-running both gates on the repair3 base on
2026-12-18 gave `auto-check-category.py --full-pairwise` PASS and
`intent-check.py` PASS (`clusters=1025 gt3=0 rows_gt3=0
largest=[1, 1, 1, 1, 1] verdict=PASS`). The remote branch copy was
therefore not fetched and no structural PASS was regressed: every
row not listed below is byte-identical to the repair3 base.

## Inclusion criterion

A row was kept only if its core task is password / passkey / PIN /
credential / account-access security: creating, storing, recovering,
sharing, revoking or auditing credentials; authentication methods;
login/session security; phishing and credential-theft defence;
access-control, role and permission design where credential or
access management is the main verb. Rows whose core task was the
underlying thing (a claim, permit, booking, record, payment,
schedule, licence, membership or service) with an account or login
mentioned incidentally were labelled off-topic and replaced.
Every row 1–1025 is labelled in `labels.tsv`
(id, verdict, topic label, old title, new title).

## Audit result

Expansion audited: rows 270–1025 (756 rows).

- **Off-topic / weak found and replaced: 371**
- Kept as credential-core: 384
- Row 270 fixed separately (see below)
- Rows 1–269: kept base, unchanged

Replaced rows are concentrated where the expansion drifted into
"<thing> account" prompts: most of 639–703 (household/service/
health/travel accounts), 724–792 (subscription and financial
account lifecycle), 888–1025 (club, licensing, education and
leisure accounts — all 138 replaced), plus scattered rows in
424–485 (government/service portals where the portal task, not
the credential, was core), 521–522, 549–596, 597–619 (trade
accounts) and 822–887 (account administration without a
credential core). Named QA rows: 646, 950 and 1025 are all in the
replaced set. Full per-row verdicts are in `labels.tsv`.

## Replacements

371 new prompts, each a distinct password-native intent: passkey
mechanics and migration, MFA/TOTP design, password-manager
operations, account recovery failure modes, phishing and
credential-theft response, enterprise IAM (entitlement creep,
orphan/shadow-admin accounts, just-in-time privilege, PAM),
developer authentication (OAuth/OIDC, tokens, hashing, session
cookies), device/PIN security, India money-service credential
tasks (UPI PIN, demat TPIN, DSC token, PDF password patterns),
physical access codes, crypto credential custody, authentication
protocol design (Kerberos, RADIUS, FedCM, DPoP, CIBA), password
research/psychology, and access-control design for safety-critical
systems (SCADA, PACS, signalling, treasury dual control).
No audience/time/format permutation of a core task; candidate
entries whose titles overlapped kept rows (title-token Jaccard
≥ 0.45 against any kept title) were discarded before selection.
Bodies are natural requests, 32–55 words, each with an output
word and a concrete constraint; no bracket placeholders.

## Row 270 fix

"Windows Hello PIN Versus Account Password" no longer assumes a
fixed five-attempt lockout. New body asks what lockout behaviour
to expect after repeated wrong PIN entries, "noting that limits
vary by device and policy".

## Gates (run 2026-12-18 on repair4 `passwords.jsonl`)

| Gate | Result |
|---|---|
| `auto-check-category.py --full-pairwise` | **PASS — ready to upload** (exit 0). All 15 checks pass: 1,025 rows, ids 1–1025, unique titles/bodies 1025/1025, title 3–15 words 1025/1025, body 25–60 words 1025/1025 (actual 30–55), output-word 1025/1025 (100%), concrete constraint 1025/1025, filler/guarantee/personal-data/slots clean, disclaimer census top sentence ×3 (cap 10), 7/1025 disclaimer prompts, sub-topic proxy 1,609 distinct title content words, no duplicate content/skeleton hash, full-pairwise 5-word skeleton Jaccard max **0.2807** (ids 715/862), 0 pairs ≥ 0.50 over 524,800 pairs |
| `intent-check.py` | `clusters=1025 gt3=0 rows_gt3=0 largest=[1, 1, 1, 1, 1] verdict=PASS` |

Changed rows versus repair3 base: 372 (371 replacements + row 270).
All other 653 rows identical to base.

## Files (repair4/)

- `passwords.jsonl` — 1,025 rows, schema `{"id","title","category","body"}`.
- `replacement.md` — numbered title + body, tier marked (25 free, 1,000 paid).
- `labels.tsv` — per-row verdict and topic label for all 1,025 rows.
- `EVIDENCE-repair4.md` — this file.
- `gen-repair4.py`, `specs-source.txt` — generator and source specs (provenance/rebuild).

## Not done (by instruction)

No push, no post, no swap, no unhide. Coordinator handles those.
Category stays hidden pending QA of this repair.
