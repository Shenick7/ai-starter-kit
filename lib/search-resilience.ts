// Resilience helpers for prompt search (annaprashan timeout, 15 Dec 2026).
//
// Two failure modes, both observed live:
// 1. A rare or zero-match term ("annaprashan", even nonsense "zzqxwkj")
//    hits the statement timeout on an id-ordered scan, because ORDER BY id
//    LIMIT invites a walk that filters row by row and only exits early
//    when matches are plentiful. searchPrompts retries once on the other
//    full-text plan (GIN lookup first, or id order). This helper only
//    decides whether that second attempt runs.
// 2. The search page caches results for 300s, including failures, so one
//    timeout kept serving "That search took too long" for five minutes.
//    Rejecting failed pages inside the cached function keeps failures out
//    of the cache; the page catches and renders the same error state.
//
// Pure functions, no database access, so both behaviours are unit-testable.

export async function withTimeoutRetry<T>(
  first: () => Promise<T>,
  retry: () => Promise<T>,
  isTimeout: (e: unknown) => boolean,
): Promise<T> {
  try {
    return await first();
  } catch (e) {
    if (!isTimeout(e)) throw e;
    return retry();
  }
}

export async function rejectFailedSearch<T extends { failed?: boolean }>(
  page: Promise<T>,
): Promise<T> {
  const result = await page;
  if (result.failed) throw new Error("prompt search timed out");
  return result;
}
