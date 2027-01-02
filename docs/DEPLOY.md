# Deploying aikitstart.com (Cloudflare Workers, Code-First)

**Rule: Never hand-edit the live snapshot or Worker bundle.** Every change to `aikitstart.com` goes into `Shenick7/ai-starter-kit` first, is built reproducibly from git with `scripts/cf-build.sh`, is verified before promotion, and is deployed as an immutable Cloudflare Worker version.

## Architecture

- **Worker:** `aikitstart-preview` (Cloudflare Workers Free, ₹0)
- **PDF service binding:** `PDFS` → `aikitstart-pdfs` (separate Worker, never touched by site deploys)
- **Cron:** `30 3 * * 1` (Monday 03:30 UTC / 09:00 IST weekly newsletter)
- **Static assets:** `.cf-dist/public/` built from `next build` + local `next start` rendering of all sitemap routes (~500 files, well under the 20,000 Workers Free asset cap, 0 ms CPU per static hit)
- **Dynamic routes in `cloudflare/worker.mjs`:**
  - API routes (`/api/health`, `/api/subscribe`, `/api/contact`, `/api/submit`, `/api/submit-prompt`, `/api/inquiry`, `/api/category-requests`, `/api/open/*`, `/api/mcp`, `/api/pv`, `/api/admin/*`, `/api/prompts/<slug>/pdf`, `/api/cron/newsletter`)
  - Dynamic search (`/prompts/search?q=...`) and `/go/<slug>` click-logging redirects
  - On-demand Neon DB rendering for the ~10,000 non-indexed `/prompts/<slug>` pages and any tools approved in Neon DB between deploys
  - Server-side Turnstile widget injection on form pages

## Prerequisites

- `DATABASE_URL` (or `DATABASE_URL_UNPOOLED`) set in the environment (never printed or committed)
- Node.js 20+ and `npm ci` completed
- Wrangler CLI authenticated for Cloudflare account `2c09708b315616e0b113846bc6242868` (on the shared box, `scripts/cf-build.sh` automatically runs `npx wrangler` from `/workspace/preppal-ugcnet`)

## Build & Upload (Does Not Change Live Traffic)

```bash
npm ci
scripts/cf-build.sh --upload --message "Brief description of change"
```

This builds `.cf-dist/`, verifies there are zero `localhost:3000` leaks and all required files exist, stamps the fresh CSS chunk hash and built tool slugs into `.cf-dist/worker.mjs`, and uploads a new Worker version with `--keep-vars` (preserving all live secrets).

## Test Locally Before Promoting

```bash
cd /workspace/preppal-ugcnet
npx wrangler dev --config /path/to/repo/.cf-dist/wrangler.jsonc --port 8787
```

Check key pages, sitemaps, `/tool-finder`, `/api/health`, and mobile Chrome hydration (zero RSC/JSON parse errors).

## Promote to 100% Live Traffic

```bash
cd /workspace/preppal-ugcnet
npx wrangler versions deploy <NEW_VERSION_ID>@100% --name aikitstart-preview --yes
```

## Instant Rollback

```bash
cd /workspace/preppal-ugcnet
npx wrangler versions deploy <PREVIOUS_VERSION_ID>@100% --name aikitstart-preview --yes
```
