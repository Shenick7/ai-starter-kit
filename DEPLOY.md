# Deploy aikitstart.com to Cloudflare Workers

This is the reproducible path from this repo (`main`) to the existing Worker `aikitstart-preview` on account `2c09708b315616e0b113846bc6242868`. Do not use Vercel. Do not deploy from CI. Production deploys need an explicit owner OK.

Live production today is Worker version `5b016f7b-abff-43a1-b8ea-f51803125dee`: a hand-built Worker plus a static HTML snapshot. This repo is a Next.js App Router app (SSR/ISR, route handlers, Postgres). `npm run build:cloudflare` turns a clean checkout into an OpenNext Worker and static assets that Wrangler can upload to `aikitstart-preview`.

## What the build produces

```bash
npm ci
npm run build:cloudflare
```

That command:

1. Sets `NEXT_PUBLIC_SITE_URL=https://aikitstart.com` so canonicals, sitemap URLs, and JSON-LD use the public origin.
2. Runs the existing `npm run build` (`tsx scripts/export-public-prompts.ts && next build`).
3. Adapts the Next.js output with OpenNext for Cloudflare into `.open-next/`.

Wrangler then serves:

- `.open-next/assets` as Workers Static Assets (`ASSETS`)
- `cloudflare/worker.ts`, which wraps the generated OpenNext Worker

The wrapper:

- Redirects `http://` to `https://` and `www.aikitstart.com` to `aikitstart.com` with 308
- Forwards `/api/prompts/<category>/pdf` to the existing `aikitstart-pdfs` Worker (`PDFS` service binding)
- Leaves every other request to the Next.js app (pages, redirects, robots, sitemap, APIs)

No R2, KV, D1, Images, or other paid products are required. Stay on the Workers Free plan.

## Local preview (no production change)

```bash
npm ci
npm run build:cloudflare
npx wrangler dev --ip 127.0.0.1 --port 8787
```

Optional local secrets go in `.dev.vars` (gitignored). Copy `.dev.vars.example`. The public pages render from the seed/fallback data when `DATABASE_URL` is unset.

Without `DATABASE_URL`, local preview uses fallback seed data. Category, group, and tool URLs that exist only in Postgres can 404 locally and still return 200 on production. Bind `DATABASE_URL` in `.dev.vars` for a full comparison. CI runs the check without secrets.

Parity check against production (read-only GETs to https://aikitstart.com):

```bash
npm run parity:cloudflare
```

Override bases with `LOCAL_BASE` and `PROD_BASE` if needed.

## Upload a version (does not change live traffic)

Authenticate Wrangler as a member of account `2c09708b315616e0b113846bc6242868`. Do not put tokens in the repo.

```bash
npm ci
npm run build:cloudflare
npx wrangler versions upload --name aikitstart-preview
```

`wrangler versions upload` creates a new version and prints a Version URL (`https://<version-prefix>-aikitstart-preview.<subdomain>.workers.dev`). Open that URL and re-run parity against it before promoting:

```bash
LOCAL_BASE="https://<version-prefix>-aikitstart-preview.<subdomain>.workers.dev" npm run parity:cloudflare
```

Version URLs use that version's code with the Worker's configured resources. They are public. They do not move `aikitstart.com`.

Existing Worker secrets stay in place (`DATABASE_URL`, `ADMIN_TOKEN`, `IP_HASH_SALT`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`). Wrangler does not delete secrets on upload. `keep_vars` is set so dashboard vars are not wiped.

`wrangler versions upload` does **not** update cron triggers or custom domains. Domains `aikitstart.com` and `www.aikitstart.com` are already attached to `aikitstart-preview`. After the first OpenNext upload, if the Monday 03:30 UTC newsletter cron is missing, apply triggers with:

```bash
npx wrangler triggers deploy --name aikitstart-preview
```

The Next.js cron route needs `CRON_SECRET` (and the existing Resend/DB secrets). That secret is **not** on the live Worker today. Until it is set, the scheduled handler skips sending and logs that `CRON_SECRET` is missing. Set it with `npx wrangler secret put CRON_SECRET --name aikitstart-preview` only after owner approval. Do not print the value.

## Promote a tested version

Replace `<VERSION_ID>` with the id printed by `versions upload`:

```bash
npx wrangler versions deploy <VERSION_ID>@100% --name aikitstart-preview --yes
```

Confirm https://aikitstart.com/robots.txt, https://aikitstart.com/sitemap.xml, a category page, and https://aikitstart.com/api/prompts/yoga/pdf.

## Rollback

The current live version, to restore the hand-built Worker and snapshot:

```bash
npx wrangler versions deploy 5b016f7b-abff-43a1-b8ea-f51803125dee@100% --name aikitstart-preview --yes
```

Rollback restores Worker code and assets for that version. It does not rewind Postgres, Resend, or the separate `aikitstart-pdfs` Worker.

## Workers Free CPU

Workers Free allows **10 ms CPU** per request. Static asset responses do not invoke the Worker and do not count against that limit.

A staging run of the OpenNext build on Workers Free, against the real Neon database, measured:

- median CPU about 74 ms, p90 about 344 ms, max about 1.2 s on on-demand PDF generation
- category HTML often 2–10 s wall time
- only a handful of requests under 10 ms (`/robots.txt`, redirects)

**Fitting this Next.js SSR app into 10 ms CPU is not realistic.** Category pages render ~200 KB of HTML and run several Postgres reads. Paid Workers raise the CPU limit. The Free-plan architecture that can work is:

1. At build time, with `DATABASE_URL`, render public HTML once.
2. Upload those HTML files as Workers Static Assets.
3. Keep the Worker for redirects, search, forms, and APIs only.
4. Serve category PDFs from the existing `aikitstart-pdfs` Worker. Do not generate PDFs in `aikitstart-preview`.

File-count check for a full static snapshot:

- `data/category-groups.json` has **11,216** category slugs
- group index/pages add on the order of 150 URLs
- tools, learn, and other static pages add a few hundred more
- plus ~40 JS/CSS asset files

That is under the Free **20,000 files / 25 MiB per file** asset limits. Total HTML would be on the order of **2 GB** if every category page is ~200 KB. The blocker is build time and a reachable `DATABASE_URL`, not the file-count cap.

KV is not a better Free store for this HTML: 11,216 × ~200 KB is about 2 GB, above the KV Free 1 GB storage cap, and KV Free allows 1,000 writes per day.

Until a full snapshot exists, long-tail category URLs still SSR and can exceed 10 ms or return 503 `exceededCpu`.

## Minimal path to ship PR #160 without this Next Worker

Production today is a hand-built Worker plus a static HTML snapshot. The smallest way to publish PR #160 (JSON-LD, sitemap index, last-updated dates) is:

1. Keep the live Worker code and `aikitstart-pdfs`.
2. Render the changed public pages from this repo against the database.
3. Replace only those snapshot assets on the existing Worker.
4. Upload a new version, test the Version URL, then promote.

That path keeps the current Free-plan request shape: HTML is an asset, so the Worker CPU limit is not spent rendering category pages.

## Risks before the first production promote

- Production HTML is a snapshot (homepage copy still says 30 December 2026 counts). A repo build will publish current `main`, including PR #160 JSON-LD, sitemap index, and last-updated dates. Expect content diffs even when status codes match.
- `/admin` currently returns 503 fallback on the hand-built Worker. The Next.js app serves `/admin`. Promoting this build changes that status.
- Category pages are rendered on demand (`generateStaticParams` returns `[]`). Workers Free allows 10 ms CPU per request. Large category HTML may exceed that and need the Workers Paid plan, or a later prerender/cache step. This setup does not add R2.
- Free plan caps: 100,000 Worker requests/day, 20,000 static asset files per version. Static asset requests are free and unlimited; SSR requests count as Worker requests.
- `postgres` talks to Neon over TCP (`nodejs_compat`). Confirm `/api/health` on the Version URL with production `DATABASE_URL` already bound.
- Newsletter cron currently lives in the hand-built Worker. After promote, cron uses `/api/cron/newsletter` and needs `CRON_SECRET`.
- Do not run `wrangler deploy` from a laptop or CI unless the owner asked for a production promote. Prefer upload → Version URL → `versions deploy`.
