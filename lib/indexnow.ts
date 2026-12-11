/**
 * IndexNow — tell Bing (and other participating search engines) when a URL
 * has changed, so the new version can be crawled without waiting for the
 * next sitemap read.
 *
 * OFF BY DEFAULT. Nothing in the app calls this module yet: there is no
 * call site, and no INDEXNOW_ENABLED environment variable is set. Turning
 * it on is Shenick's decision. When (and only when) he says so:
 *   1. Set INDEXNOW_ENABLED=true in Vercel (production).
 *   2. Wire the daily revalidate to call submitIndexNow() once a day with
 *      the URLs that changed, passing the last-submitted date so the
 *      once-a-day cap is honoured.
 *
 * The verification key is served as a static file at the site root:
 *   https://aikitstart.com/4cd5dc642a436a13a6d6a43b61a726ac.txt
 * (public/4cd5dc642a436a13a6d6a43b61a726ac.txt). The file contains only the
 * key. Do not change the key: IndexNow checks the file against the key
 * sent in each submission.
 */

export const INDEXNOW_KEY = "4cd5dc642a436a13a6d6a43b61a726ac";
export const INDEXNOW_HOST = "aikitstart.com";
export const INDEXNOW_KEY_LOCATION = `https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`;
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/IndexNow";

/** True only when INDEXNOW_ENABLED is exactly "true". Off by default. */
export function isIndexNowEnabled(): boolean {
  return process.env.INDEXNOW_ENABLED === "true";
}

/**
 * The fixed pages IndexNow may be told about. Category URLs are added by
 * indexNowUrls() from the slugs the daily revalidate changed.
 * The old /world-record URLs stay in the list so a later submission asks
 * engines to recrawl those permanent redirects.
 */
export const INDEXNOW_FIXED_URLS: readonly string[] = [
  `https://${INDEXNOW_HOST}/largest-ai-prompt-library`,
  `https://${INDEXNOW_HOST}/largest-ai-prompt-library/methodology`,
  `https://${INDEXNOW_HOST}/world-record`,
  `https://${INDEXNOW_HOST}/world-record/methodology`,
  `https://${INDEXNOW_HOST}/press`,
  `https://${INDEXNOW_HOST}/about/shenick-jain`,
  `https://${INDEXNOW_HOST}/prompts`,
  `https://${INDEXNOW_HOST}/open-source`,
];

/**
 * Build the URL list for one submission: the fixed pages plus the category
 * URLs that changed in the daily revalidate. Duplicates are removed and
 * the list is capped at 10,000 URLs (the IndexNow per-request limit).
 */
export function indexNowUrls(changedCategorySlugs: readonly string[] = []): string[] {
  const urls = new Set<string>(INDEXNOW_FIXED_URLS);
  for (const slug of changedCategorySlugs) {
    const clean = slug.trim().toLowerCase();
    if (clean) urls.add(`https://${INDEXNOW_HOST}/prompts/${clean}`);
  }
  return [...urls].slice(0, 10_000);
}

export type IndexNowResult =
  | { submitted: true; status: number; urlCount: number }
  | { submitted: false; reason: string };

/**
 * Send one IndexNow submission — at most once a day.
 *
 * `lastSubmittedDate` is the ISO date (YYYY-MM-DD, UTC) of the last
 * successful submission, as recorded by the caller (the daily revalidate).
 * Pass null when nothing has been submitted yet. If it equals today's
 * date, nothing is sent. The caller must record today's date after a
 * successful submission; this module keeps no state of its own, so the cap
 * only works if the caller stores that date.
 *
 * Returns { submitted: false } without calling the API when IndexNow is
 * off, when the once-a-day cap is hit, or when the URL list is empty. A
 * non-2xx response or a network failure is reported as a reason, not
 * thrown.
 */
export async function submitIndexNow(
  urls: readonly string[],
  lastSubmittedDate: string | null,
  today: string = new Date().toISOString().slice(0, 10),
): Promise<IndexNowResult> {
  if (!isIndexNowEnabled()) {
    return { submitted: false, reason: "INDEXNOW_ENABLED is not 'true' (off by default)" };
  }
  if (lastSubmittedDate === today) {
    return { submitted: false, reason: `already submitted on ${today} (once-a-day cap)` };
  }
  const urlList = [...new Set(urls)].slice(0, 10_000);
  if (urlList.length === 0) {
    return { submitted: false, reason: "no URLs to submit" };
  }
  let res: Response;
  try {
    res = await fetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        host: INDEXNOW_HOST,
        key: INDEXNOW_KEY,
        keyLocation: INDEXNOW_KEY_LOCATION,
        urlList,
      }),
    });
  } catch (e) {
    return {
      submitted: false,
      reason: `IndexNow request failed: ${e instanceof Error ? e.message : "network error"}`,
    };
  }
  if (!res.ok) {
    return { submitted: false, reason: `IndexNow returned HTTP ${res.status}` };
  }
  return { submitted: true, status: res.status, urlCount: urlList.length };
}
