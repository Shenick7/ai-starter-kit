# IndexNow

IndexNow is a protocol that lets a site tell search engines (Bing and
others that take part) when a URL has changed, so the new version can be
crawled without waiting for the next sitemap read.

## Status: OFF

IndexNow is **off by default** on this site. Nothing calls it yet:

- There is **no call site** — no code path invokes `submitIndexNow()`.
- No `INDEXNOW_ENABLED` environment variable is set (not in Vercel, not
  in the repo). `isIndexNowEnabled()` returns false unless it is exactly
  `"true"`, so the module never contacts api.indexnow.org on its own.
- Turning it on is Shenick's decision. When he says so: set
  `INDEXNOW_ENABLED=true` in Vercel (production), and wire the daily
  revalidate to call `submitIndexNow()` once a day (see below).

## Verification key

The key is a random 32-character hex string. It is served as a static
file at the site root (IndexNow checks this file against the key in each
submission):

- URL: https://aikitstart.com/4cd5dc642a436a13a6d6a43b61a726ac.txt
- File: `public/4cd5dc642a436a13a6d6a43b61a726ac.txt` (contains only the key)
- Key: `4cd5dc642a436a13a6d6a43b61a726ac`

Do not change or rotate the key without updating both the file and
`INDEXNOW_KEY` in `lib/indexnow.ts`.

## Which URLs are submitted

`lib/indexnow.ts` (`indexNowUrls()`) builds the list for one submission:

- The fixed pages: `/largest-ai-prompt-library`,
  `/largest-ai-prompt-library/methodology`, `/press`,
  `/about/shenick-jain`, `/prompts`, plus the old `/world-record` and
  `/world-record/methodology` URLs so engines recrawl those permanent redirects.
- Plus the category URLs (`/prompts/{slug}`) that changed in that day's
  revalidate, passed in by the caller.

No other URLs are submitted. The list is capped at 10,000 URLs per
submission (the IndexNow per-request limit).

## Once-a-day cap

At most **one submission per day**. `submitIndexNow()` takes the date of
the last successful submission (`lastSubmittedDate`, `YYYY-MM-DD`) and
refuses to send if it equals today. The caller (the daily revalidate)
must record the date of each successful submission and pass it back the
next time. The module keeps no state of its own, so the cap only works if
the caller stores that date.

## How it is used (when turned on)

1. The daily revalidate collects the category slugs that changed.
2. It calls `indexNowUrls(changedSlugs)` to build the URL list.
3. It calls `submitIndexNow(urls, lastSubmittedDate)`.
4. On success it records today's date as the last-submitted date.

`submitIndexNow()` returns `{ submitted: false, reason }` without calling
the API when IndexNow is off, when the once-a-day cap is hit, or when the
URL list is empty. A non-2xx response or a network failure is reported as
a reason, not thrown.
