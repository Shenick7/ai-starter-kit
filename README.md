# AI Starter Kit

Beginner-friendly AI tools sorted by task, with "what it is / how to start in 5 minutes / is the free plan enough" pages, short Learn guides, a weekly newsletter, tool comparison pages, and three sponsor slots: Featured $29/month (about ₹2,700), site-wide bar $15/month (about ₹1,400), newsletter $9/month (about ₹850).

Next.js (App Router) + Postgres (Neon free tier via Vercel Marketplace) + Resend.

## Pages
- `/` task buttons + top beginner picks + newsletter signup
- `/category/[slug]`, `/tools/[slug]`, `/search?q=` (zero-result searches are logged)
- `/compare`, `/compare/[slug]` (side-by-side tool comparisons; add one in `lib/compare.ts`)
- `/learn`, `/learn/[slug]`
- `/submit` → `submissions` table (admin review queue)
- `/sponsor` live stats from DB + inquiry form → `sponsor_inquiries`
- `/contact` message form → `messages`, emailed to the owner via Resend
- `/go/[slug]` logged redirect for every outbound tool/sponsor link
- `sitemap.xml`, `robots.txt`, `opengraph-image`

## Database
Tables are created automatically on first request (`lib/db.ts`) and `entries` is seeded from `lib/tools.ts` (32 tools, each with a `sourceUrl` to the tool's own pricing page). Without `DATABASE_URL` the site still renders from the seed file, and forms return 503.

### Prompt library

`/prompts` and `/prompts/[category]` never ship the prompt library to the browser. They read one page of 50 prompts from Postgres (the whole category is free; later pages are `/prompts/[category]/p/[page]`). The page is cached for a day. Search is cached for five minutes and limited to 40 lookups a minute per IP on each running server. Individual prompts are not separate URLs. The sitemap is one file and refuses to grow past 45,000 URLs. A 10-million-row sitemap is not generated.

Until the `prompts` table has rows, the site serves the free prompts from `data/prompts-public.json`, which `npm run build` regenerates from `lib/prompts.ts` and `lib/prompts-data/`. Paid prompt text is not part of the web bundle.

How to add prompts, including the JSONL format and the rule against committing millions of prompts, is in `UPLOADING.md`.

The prompts table is created on the existing Neon database. The website prefers a pooled URL (the host contains `pooler`) from `DATABASE_URL`, `POSTGRES_URL`, or `POSTGRES_PRISMA_URL`. The import command prefers the unpooled URL. No new database is required.

## Cloudflare Workers

Production is the Worker `aikitstart-preview`, not Vercel. Build, preview, parity-check, upload, promote, and rollback steps are in `DEPLOY.md`. Do not deploy from CI.

## Operations

Figures below are from Neon and Vercel’s published prices as of November 2026. Check the current plan in the Neon and Vercel dashboards before relying on them.

**Database size.** The free prompts in the fallback file are about 380 bytes each. A stored row with its title and body is roughly 0.6 KB, and the search indexes add about as much again. 10 million prompts is on the order of **10–16 GB** including the full-text and title indexes. Neon’s Free plan includes **1 GB per project**. That fits the current library (well under 1 GB) and does not fit 10 million rows. Launch and Scale bill storage at **$0.35 per GB-month**, so 15 GB is about **$5 a month** in storage before compute. Free includes **100 CU-hours per project per month** (a 0.25 CU database can run about 400 hours). Launch compute is **$0.106 per CU-hour** and can scale to zero after 5 minutes. Keep the app on the pooled connection string so visitors share a small number of connections.

**Backups.** Neon instant restore is the point-in-time recovery. Free keeps **6 hours** of history, capped at 1 GB of changes. Launch keeps up to **7 days** (default 1 day) and Scale up to **30 days**, billed at **$0.20 per GB-month** of history. Set the history window in the Neon console under Settings → Postgres before the large import. Take a manual snapshot as well (Launch includes 100 snapshots at $0.09 per GB-month). Restoring replaces the branch’s current data with the chosen time, so snapshot before a risky import.

**Vercel.** Hobby includes 100 GB of fast data transfer, 1 million function invocations, 4 CPU-hours, and 200,000 ISR writes a month. Past those, Hobby pauses until the month resets. Pro is **$20 per month** and includes 1 TB of transfer and 10 million CDN requests, then usage billing. This site does not use Image Optimization for the prompt pages. `/prompts` is rendered on demand because search uses the query string. The database read is cached, so a busy page does not query Neon on every view. Search and the page-view beacon are rate limited in the running server. Vercel Analytics and Speed Insights are already on the layout. `GET /api/health` is the uptime check (`ok`, database, and prompt counts, no secrets).

**Domain and TLS.** `aikitstart.com` is served by Vercel. The certificate renews by itself while the domain stays on the project. The domain name itself renews at the registrar, not in Vercel. Confirm the expiry and auto-renew in the registrar account. Nothing in the repo stores the certificate.

**Secrets.** `DATABASE_URL`, `POSTGRES_URL`, `ADMIN_TOKEN`, `CRON_SECRET`, `RESEND_API_KEY`, and `IP_HASH_SALT` belong in Vercel project settings, not in git. `.env*` is gitignored. Do not print them in logs. The website runtime should be the pooled URL. The import script should be the unpooled URL.

## Admin API (header `Authorization: Bearer $ADMIN_TOKEN`)
- `GET /api/admin/queue[?status=pending]`
- `POST /api/admin/approve` `{ "id": 1, "action": "approve" | "reject", "overrides": { "slug", "tagline", "what", "start": [], "free_plan", "verdict", "verdict_note", "source_url", "categories": [] } }`
- `GET /api/admin/stats`, `GET /api/admin/searches`
- `GET /api/admin/sponsors`, `POST /api/admin/sponsors` `{ "slot": "featured"|"bar"|"newsletter", "sponsor_name", "go_slug", "target_url", "headline", "week_start": "YYYY-MM-DD", "week_end": "YYYY-MM-DD", "price_inr": 2700 }`

- `GET /api/admin/rows?table=pageviews|sponsor_clicks|signups|zero_result_searches|errors`
- `POST /api/admin/delete` `{ "table": "submissions", "ids": [1] }` (remove test rows; seeded tools can't be deleted)

## Newsletter
`newsletter/template.ts` renders an issue (one 5-minute trick, 5 one-line picks, "Sponsored by" line, unsubscribe placeholder). Issues live in `newsletter/issues.ts`; the cron always sends the latest one — add a new issue there to send it next week.

- **Automatic (weekly):** Vercel Cron calls `GET /api/cron/newsletter` every Monday at 03:30 UTC (09:00 IST, see `vercel.json`). The route checks `Authorization: Bearer $CRON_SECRET`, renders the latest issue (with the active newsletter sponsor, if any), and sends it as a Resend Broadcast to the audience. Each issue number is sent only once (recorded in `newsletter_sends`).
- **Manual:** render an issue with `npx tsx scripts/render-issue.ts` and paste the HTML into a Resend Broadcast for the "AI Starter Kit" segment. Still works, unchanged.

## Environment variables (set in Vercel → Project Settings → Environment Variables)
- `DATABASE_URL` or `POSTGRES_URL`, `ADMIN_TOKEN`, `RESEND_API_KEY`, `RESEND_SEGMENT_ID` — as before.
- `CRON_SECRET` — long random string. Required for the weekly newsletter: Vercel Cron sends it as the Bearer token. **Until it is set, the cron route returns 503 and nothing is sent.**
- `RESEND_AUDIENCE_ID` — the Resend audience that holds the "AI Starter Kit" segment (Resend → Audiences). Required for the automated send; without it the cron route returns 503. The manual Broadcast path does not need it.
- `NEWSLETTER_FROM` — optional sender for the automated newsletter (defaults to `NOTIFY_FROM`, then `AI Starter Kit <onboarding@resend.dev>`).
- `TURNSTILE_SITE_KEY` (public) and `TURNSTILE_SECRET_KEY` — Cloudflare Turnstile keys (free, from dash.cloudflare.com → Turnstile). They switch on the human check on the submit and newsletter signup forms. **Until they are set, both forms work exactly as before** (honeypot + rate limit only); the server skips verification and no widget is shown.
- `IP_HASH_SALT` — long random string for IP-hash salt (see `lib/util.ts`).

## Sponsor slots
Prices live in `lib/prices.ts` (single source of truth, shown on `/sponsor` and in the inquiry form): Featured $29/month (about ₹2,700), site-wide bar $15/month (about ₹1,400 — half the featured price), newsletter $9/month (about ₹850 — low opening price while the list is small). The admin sponsors API defaults `price_inr` per slot when none is given.
