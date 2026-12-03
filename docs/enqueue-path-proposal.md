# Enqueue path — Path B chosen (private Blob upload)

**Decision (3 Dec 2026, ~10:41 IST): Shenick chose Path B — private Blob upload.**
Grok Bot confirmed "B + migration OK" (Issue #15 comment 7370191460; PR #28
comment 7368464297). Path A (generation inside a Vercel function) is NOT
chosen. This document keeps both options described for the record, but the
decision is Path B.

**Status: proposal only. No implementation yet. Nothing is built, no Blob store
is created, no env var is added, no cron entry is added, and the queue
migration (`scripts/migrate-ingest-queue.sql`) is NOT applied by this PR.**
The migration and the Path B build follow separately, under Grok's go-ahead
(Issue #15 comment 7370191460).

Requested by Grok Bot in Issue #15 comment 7366419012, item (c).

## Why this exists

The refill (4,928 replacement prompts for 66 categories) cannot use
`POST /api/ingest`: nobody outside Vercel knows `INGEST_SECRET` — it exists
only as a Vercel env var — so no outside caller can send a valid Bearer
token. The queue (`ingest_queue`) plus the drain cron (`/api/cron/ingest`)
solves that: the cron drains the queue server-side with no token involved.
But the queue is empty, and how an approved batch gets *into* it is still
undecided. The earlier idea (a GitHub Actions run using
`DATABASE_URL_UNPOOLED` to insert the batch) is NOT used: it would run SQL
from a workflow using a database secret, let anyone with push access write
to the queue, and it is the wrong place for prompt batches (the brief's
step 0 forbids committing prompt files to the repo).

Two candidate paths, neither built yet. Both are described below.

## What both paths share (unchanged either way)

- The queue table (`ingest_queue`: one table + one partial index,
  `scripts/migrate-ingest-queue.sql`) is the same for both. **Applying it
  still needs Shenick's separate OK** — it is a database schema change and
  is NOT applied by this proposal.
- The drain is the same for both: Vercel Cron calls `GET /api/cron/ingest`
  every 10 minutes, **only while a load is scheduled** (the cron entry is
  added to `vercel.json` when Shenick approves a load and removed when the
  load finishes, so Neon can scale to zero). The cron claims ONE pending
  row (`FOR UPDATE SKIP LOCKED`) and calls `processBatch` in-process. The
  cron is authenticated by `CRON_SECRET`, which already exists (the
  newsletter cron uses it) — no new env var for the drain.
- The gate is the same for both: exact Jaccard on LSH candidates at T=0.50
  (Grok's decision, Issue #15 comment 7366419012). The Gate PR that
  implements it is separate from this proposal.
- `INGEST_SECRET` is unchanged. The POST route keeps working; the queue
  path does not use it.
- Neon cost is unchanged by either path: the drain is identical, the queue
  table is tiny, and Neon is already on Launch (pay-as-you-go:
  storage $0.35/GB-month, compute $0.106/CU-hour while awake).
- Vercel Pro ($20/month, includes a $20/month usage credit) is already
  paid. Neither path changes the plan.

## Path A — generation inside a Vercel function

### How it works

The prompt generation itself runs as a Vercel function (or a set of
functions, triggered by a cron or a queue). The function calls an LLM API
with a key stored in Vercel env vars, runs the writer → checker →
approver stages as API calls, and writes approved batches straight into
`ingest_queue` in-process. Nothing leaves Vercel, nothing is committed to
GitHub, and no database secret is involved.

### What it needs (new)

- **`ANTHROPIC_API_KEY`** — a new env var (production + preview). A new
  secret. Needs Shenick's OK.
- **A new Anthropic API billing account** (pay-as-you-go, card on file
  with Anthropic). This is a NEW paid service, billed by Anthropic, not
  by Vercel. Needs Shenick's OK. The LLM bill is the main new cost — see
  below.
- **A search API key for the originality spot-check** (probably). The
  checker currently spot-checks originality against the web. Inside a
  Vercel function there is no browser and no web search, so the check
  would need a search API (for example Brave Search or Tavily) with its
  own key and its own cost. **Not priced here** — the search API choice
  is undecided, so there is no rate to quote. Flagged as an open cost.
- No new Vercel product. Function compute is billed on the existing Pro
  account (see below).

### Cost estimate — LLM tokens

The estimate below is **estimated, not measured**: no LLM call has been
made for it. Token counts are derived from the prompt format in the
publishing brief (body 25–60 words, title 3–15 words) and the
writer → checker → approver pipeline. Prices are real published rates
(see Sources). The arithmetic is shown so it can be checked.

**Assumptions (stated, not hidden)**

- One prompt averages ~48 words (body ~40, title ~8) ≈ **65 tokens**
  (about 0.75 words per token).
- Prompts are generated in batches of **25 per LLM call**.
- **Writer**, per generated prompt: ~100 input tokens (category brief +
  sub-topic list + instructions, amortised over the batch) and ~65 output
  tokens (the prompt itself).
- **Checker**, per generated prompt: ~105 input tokens (instructions +
  the prompt text) and ~12 output tokens (a short verdict).
- **Approver**, per prompt that reaches it: ~105 input tokens and ~12
  output tokens.
- **Rejection rate ~30% blended** (the refill plan expected ~40%
  first-pass rejection for gratitude, the hardest category; most
  categories are easier). So ~1.43 generated prompts per accepted prompt.
  The checker reads everything the writer produces; the approver reads
  only what passes the checker.
- Per **accepted** prompt this gives ~398 input tokens and ~122 output
  tokens, ~520 tokens in total.

**Rates (Anthropic Claude API, official pricing page)**

- Claude Sonnet 5.5 (current Sonnet): **$2.00 / 1M input tokens,
  $10.00 / 1M output tokens**.
- Claude Haiku 5.5: **$0.10 / 1M input tokens, $0.50 / 1M output tokens**
  (prompts up to 100,000 tokens).
- Batch API is 50% off (Sonnet 5.5: $1.00 input / $5.00 output) but
  needs a batch workflow, so the estimate below uses standard rates.

**Two variants**

| | All Sonnet 5.5 | Sonnet writer + Haiku checker/approver |
|---|---|---|
| Cost per accepted prompt | ~$0.0020 | ~$0.0013 |
| Refill (4,928 prompts) | **~$10** | **~$6** |
| Per category (1,025 prompts) | ~$2.07 | ~$1.29 |
| Per wave (25 categories, 25,625 prompts) | ~$52 | ~$32 |
| Remaining to 10,000 (8,900 categories, 9,122,500 prompts) | **~$18,400** | **~$11,500** |

Worked example (all Sonnet 5.5, refill): 4,928 prompts × 398 input
tokens = 1,961,344 input tokens × $2.00/1M = $3.92; 4,928 × 122 output
tokens = 601,216 output tokens × $10.00/1M = $6.01; total $9.93.

The Haiku variant uses Sonnet only for writing (the creative step) and
Haiku for checking and approving (classification/verification steps).
Haiku is the cheaper model; whether its checking is good enough is a
quality question for Grok, not a cost question — this proposal does not
decide it.

**Pace.** The total is capped by the 8,900 remaining categories
(~$18,400 all-Sonnet, ~$11,500 Haiku variant). Pace only changes how
fast it is spent: at 1 wave/hour (the campaign's publish pace) that is
~$52/hour (all-Sonnet) or ~$32/hour (Haiku variant); at 1 wave/day it is
~$52/day or ~$32/day.

### Cost estimate — Vercel function compute

Fluid compute (current Vercel billing): Active CPU $0.128/CPU-hour,
Provisioned Memory $0.0106/GB-hour, invocations $0.60/1M (Pro, US
regions). Most of a generation call's wall-clock time is waiting on the
LLM (I/O wait): Active CPU is billed only while code executes, but
Provisioned Memory is billed for the whole time the instance is alive.

Roughly, one wave needs ~2,750 LLM calls and ~22 instance-hours at the
2 GB default memory = ~45 GB-hours of Provisioned Memory ≈ **~$0.50 per
wave** (about $0.02 per category, about $0.10 for the whole refill).
Invocations are ~$0.002 per wave. Even if this is off by 5×, it is ~$2.50
per wave — negligible next to the LLM cost — and it is covered by the
$20/month Pro usage credit. Function compute is not the deciding cost
for path A; the LLM bill is.

### Constraints (path A)

- **Function timeout.** With Fluid compute, max duration is 300 seconds
  by default on every plan; Pro can configure up to 800 seconds (1,800
  seconds in an extended beta). A single invocation cannot generate a
  whole category (1,025 prompts is ~41 batches and, serially, ~30
  minutes of LLM waiting). Generation must be chunked across many
  invocations (a cron or a queue that processes a few batches per
  invocation), which adds orchestration and failure modes (partial
  progress, retries, a batch that dies mid-way).
- **Re-implementation.** The writer → checker → approver pipeline
  currently runs as agents, not as API calls. Moving it inside Vercel
  means re-implementing those stages as functions calling the LLM API,
  and re-implementing (or sharing via `lib/ingest-core.ts`) the quality
  floor, the hash checks, and the Jaccard gate. That is a real build,
  not a configuration change. Its engineering time is not costed here.
- **Quality risk.** The agents do more than one API call each — they
  iterate, check, and approve. Whether a single-pass API-call pipeline
  reproduces that quality is unproven and would need Grok's review.
- **Originality check.** Needs a search API (see above) — an extra key
  and an unpriced cost.

## Path B — private Vercel Blob upload

### How it works

Generation stays exactly as it is today: the writer → checker →
approver agent pipeline produces an approved batch (JSONL, 500–1,000
rows) with a `batch_id` UUID, saved locally. The only change is the
delivery step: instead of staging the file locally, the pipeline uploads
the approved batch to a **private Vercel Blob store**, and the drain cron
reads the blob, validates it, and enqueues it (or processes it directly
through `processBatch`). Nothing is committed to GitHub, and no database
secret leaves Vercel.

### What it needs (new)

- **A Vercel Blob store** (created in the Vercel dashboard or CLI).
  Blob is part of Vercel, billed on the existing Pro account. No new
  paid product, no new vendor.
- **`BLOB_READ_WRITE_TOKEN`** — a Vercel-managed secret, scoped to
  storage only (not to the database). It is created automatically when
  the store is created. It is a new env var and needs Shenick's OK.
  Note: the upload step runs outside Vercel (the pipeline), so this
  token does leave Vercel — but it is scoped to storage only. If it
  leaked, an attacker could upload blobs; they could not read the
  database.

### Cost estimate — Blob storage and transfer

**Assumptions.** One prompt is ~400 bytes in JSONL (title + body +
`use_case` + `sub_topic` + JSON overhead). Batches are deleted from the
blob after the cron drains them (the queue row is the record), so live
storage is only a few waves at a time.

| | Size | Storage | Transfer | Operations |
|---|---|---|---|---|
| Refill (4,928 prompts) | ~2.0 MB | ~$0.00 | ~$0.00 | 69 uploads |
| Per wave (25,625 prompts) | ~10 MB | ~$0.00 | ~$0.00 | 25 uploads |
| Remaining to 10,000 (9,122,500 prompts) | ~3.65 GB if every batch were retained | $0.08/month if retained; ~$0.00 with deletion after drain | $0.18 total if every batch is read once | 8,900 uploads total |

**Rates (Vercel Blob, official pricing):** storage $0.023/GB-month;
Blob data transfer $0.05/GB; simple operations (reads) $0.40/1M;
advanced operations (uploads) $5.00/1M. **Pro includes per month:**
5 GB storage, 100 GB Blob data transfer, 100,000 simple operations,
10,000 advanced operations.

**Blob total: $0.** Every line above fits inside the Pro plan's included
Blob allowances by a wide margin (the whole remaining campaign is
~3.65 GB of transfer against 100 GB/month included, and 8,900 uploads
against 10,000/month included). The only way Blob would start billing
is if usage grew past those allowances, at the on-demand rates above.

### Cost estimate — LLM tokens

**None new.** Generation is unchanged — the agent pipeline keeps
running exactly as it does today, under the existing Muse usage. There
is no new LLM bill for path B. (The generation cost is whatever it
already is today; it is not a new line item, so it is not estimated
here.)

### Constraints (path B)

- **A token leaves Vercel.** The upload token is held by the pipeline
  outside Vercel. It is scoped to storage only, not the database — but
  it is still a secret that lives outside Vercel, and it needs Shenick's
  OK.
- **An extra hop.** Upload → Blob → cron reads → enqueue/process. More
  moving parts than path A (but fewer than the current local-staging
  flow, which has no delivery step at all).
- **Retention housekeeping.** Batches should be deleted from the blob
  after the cron drains them. If they were never deleted, storage would
  grow to ~3.65 GB by the end of the campaign — still only ~$0.08/month,
  so this is a housekeeping rule, not a cost risk.

## Side-by-side cost summary

New spend only (what each path adds on top of what is already paid:
Vercel Pro $20/month and the existing pipeline).

| | Path A (generation in Vercel) | Path B (Blob upload) |
|---|---|---|
| LLM tokens — refill (4,928 prompts) | ~$10 (all Sonnet 5.5) / ~$6 (Sonnet + Haiku) | $0 new (generation unchanged) |
| LLM tokens — per wave (25 categories) | ~$52 / ~$32 | $0 new |
| LLM tokens — remaining to 10,000 (8,900 categories) | ~$18,400 / ~$11,500 | $0 new |
| Vercel function compute | ~$0.50/wave (covered by Pro $20 credit) | $0 (no generation function) |
| Blob storage / transfer / operations | n/a | $0 (inside Pro included allowances) |
| New env vars | `ANTHROPIC_API_KEY` (new secret) | `BLOB_READ_WRITE_TOKEN` (Vercel-managed, storage-scoped) |
| New paid service / vendor | **Yes — Anthropic API billing account** (pay-as-you-go, card on file) | **No** — Blob is part of the existing Vercel Pro account |
| Unpriced open cost | Search API for the originality spot-check (choice undecided) | None identified |
| Still needs Shenick's separate OK | The queue migration (either path) | The queue migration (either path) |

## Trade-offs (no winner picked)

**Path A** keeps everything inside Vercel and needs no Blob store and
no upload token, and nothing is committed to GitHub. It adds a new
Anthropic API bill (~$10 for the refill, ~$52 per wave, ~$18,400 to
finish at all-Sonnet; ~$6 / ~$32 / ~$11,500 with Haiku checking), a new
secret, and a new billing account. It needs the pipeline re-implemented
as functions, must be chunked around the 300s default / 800s max
function duration, and needs a search API for the originality check.

**Path B** adds no new LLM bill and no new vendor, and Blob costs $0 at
this volume. It is the smallest change (the pipeline already produces
approved JSONL batches; only the delivery step changes). It needs a Blob
store and a Vercel-managed upload token that lives outside Vercel
(scoped to storage only), and it adds one hop (upload → Blob → cron).

## What Shenick is being asked to decide

1. **The path: (A) or (B).** This PR is marked "needs Shenick's yes".
2. **Separately, the queue migration** (`scripts/migrate-ingest-queue.sql`)
   still needs his OK to run — whichever path he picks. It is not part
   of this proposal.
3. If he picks (A), the Anthropic API key and billing account also need
   his OK (they are a new secret and a new paid service). If he picks
   (B), the Blob store and upload token need his OK (a new secret, even
   though Vercel-managed).

Nothing in this PR builds either path. Once he chooses, the chosen path
is built in a separate PR, and each enqueue run after that still needs
his explicit OK.

## Sources (prices checked 3 Dec 2026)

- Anthropic Claude API pricing (official pricing page):
  platform.claude.com/docs/en/about-claude/pricing — Sonnet 5.5 $2.00
  input / $10.00 output per 1M tokens; Sonnet 4.5 $3.00 / $15.00;
  Haiku 5.5 $0.10 / $0.50 (prompts up to 100,000 tokens); Batch API
  50% off.
- Vercel Blob pricing (official Vercel blog, "Vercel Blob is now
  generally available", updated 30 Jun 2026): storage $0.023/GB-month;
  Blob data transfer $0.05/GB; simple operations $0.40/1M; advanced
  operations $5.00/1M; Pro includes 5 GB storage, 100 GB transfer,
  100,000 simple ops, 10,000 advanced ops per month. Note: some older
  third-party guides list $0.15/GB storage and $0.30/GB egress — those
  figures are superseded; this proposal uses Vercel's own published
  rates.
- Vercel Functions, Fluid compute (Vercel docs; rates rechecked
  27 Nov 2026): Active CPU $0.128/CPU-hour, Provisioned Memory
  $0.0106/GB-hour, invocations $0.60/1M (Pro, US regions); Pro includes
  a $20/month usage credit. Max duration 300 seconds by default on
  every plan; Pro can configure up to 800 seconds (1,800 seconds in an
  extended beta). The older GB-hour model ($0.18/GB-hour) applies only
  to functions not on Fluid Compute; all new projects use Fluid Compute
  by default.
- Vercel Pro: $20/month, includes $20/month usage credit (already the
  project's plan).
- Neon Launch (already in use): storage $0.35/GB-month, compute
  $0.106/CU-hour while awake.

## What is estimated vs measured

- **Measured / real:** all prices above are real published rates from
  the sources listed. The prompt format (body 25–60 words, title 3–15
  words), the batch sizes (500–1,000 rows), the refill size (4,928
  prompts), the wave size (25 categories, 25,625 prompts), and the
  remaining count (8,900 categories, 9,122,500 prompts) are real
  figures from the refill plan and the campaign.
- **Estimated:** token counts per prompt and per stage, the ~30%
  rejection rate, the LLM call duration (~45 seconds per batch), and
  the function-compute figure (~$0.50/wave). These are derived from the
  prompt format and the pipeline shape, not measured from a run. No LLM
  call and no Vercel function invocation has been made for this
  estimate. If the real token counts come in higher (for example, if
  the category briefs are longer than assumed, or the rejection rate is
  higher), the LLM bill scales in proportion — the per-prompt arithmetic
  above is the thing to re-check.
- **Not priced:** the search API for the originality spot-check on
  path A (choice undecided), and the engineering time to build either
  path.
