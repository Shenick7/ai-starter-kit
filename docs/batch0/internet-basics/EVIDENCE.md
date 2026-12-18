# Internet Basics repair2 — evidence (18 Dec 2026 IST)

Offline draft only. No push, post, swap, unhide or publish was done.

## Why 300, not 1,025

The held draft was 50 topics × 20 audiences/settings (intent-check: 50 clusters >3, 834 rows in them, largest 20) with 18 doubled-word titles of the "… Basics Basics" kind. Repair2 is written fresh as **300 distinct tasks across 30 topic areas × 10** (concepts, browsers, search, URLs, email, messaging, accounts, privacy, scams, Wi-Fi, mobile data, apps, files/cloud, photos, social, shopping/banking, government/forms, travel/maps, learning, news/misinformation, accessibility/language, family safety, teaching others, troubleshooting, plans/bills, documents/printing, collaboration, smart home/TV, etiquette/footprint, backup/updates). No audience/setting permutation: each row is a different job a beginner would ask for. 1,025 genuine distinct intents were not available at this quality bar, so the count is honest. Proposed split (first 25 free, 275 paid) and any pricing/count change are founder decisions, not assumed.

## URL rule correction

Held draft (id 3) taught: "first spot the main name before the first slash" — misleading, because a fraud address can place a trusted name on the left as a subdomain (bankname.secure-login.example.com, where example.com is the true owner). Repair2 ids 31–40 teach the correct rule: read from the right — ending (.in/.com; two-part endings like gov.in count as one ending), then the name immediately before it is the site owner; anything further left is a subdomain the owner can invent; anything after the first slash is only a page path. Id 33 adds that padlock/https means an encrypted connection to whoever owns the address, not that the owner is honest. Id 36 covers gov.in/nic.in recognition with near-miss warnings.

## Gates (measured on repair2/internet-basics.jsonl, schema id/title/category/body as held draft)

- Rows: 300; unique titles 300/300; unique bodies 300/300
- Words per body: 31–58, mean 40.6 (gate 30–60)
- intent-check.py (token J≥0.45 union-find): clusters=300, gt3=0, rows_gt3=0, largest=[1,1,1,1,1], verdict=PASS (gate largest ≤3)
- Max pairwise token Jaccard: 0.289 (ids 162/186); pairs ≥0.50: 0 (gate J<0.50)
- Max pairwise 5-word-shingle Jaccard: 0.097 (ids 224/296); pairs ≥0.50: 0
- Defects: doubled consecutive words 0 (incl. title+body boundary, so no "Basics Basics"); embedded-caps words 0; bracket placeholders 0
- Independent re-validation of the written jsonl (schema keys/order, ids 1–300, category, word range, uniqueness, defects) passed.

## Construction note / caveats

Each body is an individually written task + a specific detail/check sentence, plus one of 24 rotating short style closings (e.g. "Use plain everyday words throughout.") — disclosed so a reviewer does not mistake the closing rotation for intent permutation; the intent itself is in the first two sentences. Structural gates passing is not a semantic quality guarantee: spot-check for audience fit and factual accuracy (government services, UPI collect-request wording, payment-safety claims) before any swap/unhide. Safety scope is beginner safe-browsing/privacy only; no credential collection is requested anywhere, and OTP/PIN mentions are warnings never to share them.

## Files

- internet-basics.jsonl — 300 rows, gate schema
- replacement.md — structure, URL correction note, all 300 prompts
- EVIDENCE.md — this file
