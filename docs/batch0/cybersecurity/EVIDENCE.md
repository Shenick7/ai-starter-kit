# Cybersecurity repair2 — evidence (18 Dec 2026 IST)

Offline draft only. No push, post, swap, unhide or publish.

## Why this exists
The 17 Dec draft held 1,025 rows built as ~50 tasks × 20 audiences; intent scan showed clusters of 20 (957 rows in clusters >3). This rewrite abandons the audience grid. Each row is a distinct defensive task; audiences appear only where the task itself differs (e.g. elder-caregiver boundaries vs hostel Wi-Fi). Honest count is **306**, not padded to 1,025.

## Contents
- `cybersecurity.jsonl` — 306 rows, schema `id/title/category/body` matching the existing draft; ids 1–306 sequential, category `cybersecurity` throughout.
- First 25 rows are the free set (phishing, fake bank calls, UPI collect requests, OTPs, password manager, two-step verification, updates, permissions, public Wi-Fi, backups, 1930 reporting, digital arrest, investment tips, QR codes, delivery scams, WhatsApp hijack, SIM swap, router, social privacy, children, seniors, card freeze, email recovery, voice cloning, ransomware readiness). Rows 26–306 are beyond the free set; pack size/pricing for an honest 306 is a founder/ChatGPT decision, not assumed here.
- `replacement.md` — same 306 prompts in readable form, free/beyond-free labelled.

## Gates (run on the final file)
- Intent gate `intent-check.py`: `clusters=306 gt3=0 rows_gt3=0 largest=[1,1,1,1,1] verdict=PASS` (largest ≤3 required).
- Pairwise token Jaccard, all 46,665 pairs: **0 pairs ≥0.50**, max J 0.358 (rows 244/275).
- Words per body: 30–40, mean 35.1; 0 outside 30–60.
- Unique titles 306/306, unique bodies 306/306.
- Defect scan: doubled words 0; bracket/brace placeholders 0 (no `[their device]`-style slots anywhere); TODO/XXX/lorem 0. Embedded-caps hits are legitimate brand spellings only (WhatsApp, AnyDesk, TeamViewer, iPhone, eSIM, WordPress) — no shopPINg-style corruption.
- Opening share: most common first-4-words opening appears 3 times (0.01 share).

## Safety and accuracy
- Defensive only: scam recognition, account/device hardening, privacy, backups, incident response and reporting. No hacking, exploit, malware-creation, phishing-creation or credential-theft instructions; offensive topics (ransomware, stalkerware, sextortion, SIM swap) are framed as prevention, recognition and recovery.
- India routes named where relevant: 1930 helpline in rows 11, 38, 181, 206, 210; cybercrime.gov.in in rows 11, 25, 37, 80, 206, 208. Factual claims are general safety guidance; spot-check by reviewer still advised before any swap, especially regulator/portal procedures (UIDAI, EPFO, TTD, ombudsman routes).
- No real personal data; examples are instructed to use invented names/amounts where an example is requested.

## Caveats
- Structural gates pass with wide margins, but semantic review (Claude/ChatGPT) should still sample rows for intent distinctness and tone, particularly sensitive rows (38 sextortion, 143 stalkerware, 280 organ/medical-tourism fraud).
- Some rows sit near sibling categories (passwords, internet-basics); they are framed as broader security tasks, but a sibling-boundary check is worthwhile before any swap.
- Count decision pending: 306 honest prompts vs the 1,025 pack promise elsewhere. Do not market as 1,025.

## Undo
Delete the `repair2/` folder; the 17 Dec draft and originals are untouched.
