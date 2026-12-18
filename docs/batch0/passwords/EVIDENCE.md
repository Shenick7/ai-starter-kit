# Passwords replacement — repair2 evidence (2026-12-18)

## Honest count

**269 prompts.** Ids 1–25 free, ids 26–269 paid (244 paid).
Not padded to 1,025: the previous 1,025 draft failed review for intent
permutation (same core tasks re-skinned by audience), so this rewrite keeps
only genuinely distinct tasks. 269 sits inside the briefed 250–400 honest
range. Each prompt is a different real situation (router admin, SIM swap,
franchise outlet policy, baby-monitor account, executor access, …), not an
audience variant of another row.

## Schema

Matches existing `passwords.jsonl` exactly: `{"id", "title", "category",
"body"}` per line, category `passwords`, ids 1–269 sequential. The existing
schema has no free/paid field, so tier is by id (1–25 free, rest paid) and is
marked per entry in `replacement.md`.

## How the Claude failure modes were addressed

- **Slot misfills** (`[main app they use]` etc.): zero bracket placeholders in
  the whole file — every prompt is complete as written.
- **shopPINg / embedded-caps corruption**: scan below; "shopping" spelled
  correctly throughout; acronyms (OTP, UPI, PIN) are standalone words.
- **Unreadable slot grammar**: every body hand-written as a natural request.
- **Intent permutation**: distinct task per row; gate results below.
- Router prompt (id 1) explicitly includes changing the admin password and
  verifying the default no longer works.

Shorter bodies close with a varied output-format instruction (40 variants,
each used at most 4 times) so every body lands in the 30–60 word band.

## Gates (run 2026-12-18 on `passwords.jsonl`)

| Gate | Result |
|---|---|
| `intent-check.py` | `clusters=269 gt3=0 rows_gt3=0 largest=[1,1,1,1,1] verdict=PASS` (largest ≤ 3 required; actual largest = 1) |
| Pairwise body Jaccard (raw lowercase token sets, all 36,046 pairs) | max **0.3704** (ids 150/190) — all < 0.50 |
| Doubled words (within title, within body) | 0 |
| Bracket placeholders / slot misfills | 0 |
| Embedded-caps corruption (`[a-z][A-Z]` inside a word) | 0, whitelisting correct brand spellings WhatsApp, DigiLocker, YouTube, iPhone |
| `shopPINg` occurrences | 0 |
| Unique titles | 269 / 269 |
| Unique bodies | 269 / 269 |
| Body word count | min 32, max 45 — all within 30–60 |

## Files

- `passwords.jsonl` — 269 rows, schema above.
- `replacement.md` — numbered title + body, tier marked per entry.
- `EVIDENCE.md` — this file.

## Not done (by instruction)

No push, no post, no swap. Original draft in the parent folder untouched.
Count/tier change (269 vs the 1,025 product shape) is a founder/ChatGPT
decision before any swap.
