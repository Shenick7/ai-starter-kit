// Search query clean-up for the prompt search page and category search.
//
// People type head terms such as "chatgpt prompts for resume" or
// "ai prompts for teachers". The database search joins every typed word
// with AND, so filler words ("chatgpt", "prompts", "for", "ai") made
// those searches return no categories and only the few prompts that
// literally contain "chatgpt" and "prompts". Measured live on 16 Dec 2026:
// 0 of 10 head terms showed a Categories section.
//
// searchQueryForDb drops those filler words before the database search.
// Queries with no filler word are returned unchanged, so existing
// single-topic searches ("resume", "social media") behave exactly as before.
// If every word is filler ("free ai prompts"), the original query is kept.

const FILLER = new Set([
  "a", "an", "and", "the", "to", "of", "in", "for", "my", "me", "on", "with", "or", "is", "it", "at", "by",
  "ai", "prompt", "prompts", "chatgpt", "chat", "gpt", "best", "top",
]);

/** Content words of a query, filler removed, in typed order. */
export function contentWords(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 2 && !FILLER.has(w));
}

/**
 * The query the database search should use. Returns the trimmed original
 * when it has no filler word or when nothing but filler was typed.
 */
export function searchQueryForDb(query: string): string {
  const original = query.trim();
  const tokens = original.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  if (!tokens.some((t) => FILLER.has(t))) return original;
  const words = contentWords(original);
  // "free" alone is not a topic ("free ai prompts"): keep the original query.
  if (words.length === 0 || words.every((w) => w === "free")) return original;
  return words.slice(0, 8).join(" ");
}

// Collections for head-term searches. The curated /collections pages are the
// site's landing pages for queries like "ai prompts for teachers", but the
// search page never linked to them, and Search Console shows them as
// "Discovered - currently not indexed" (16 Dec 2026).

export type CollectionSearchEntry = {
  slug: string;
  h1: string;
  titlePhrase: string;
  categorySlugs: readonly string[];
};

function singular(w: string): string {
  return w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
}

/**
 * Collections whose name or categories match what the visitor typed.
 * Every content word must appear in the collection name, its slug or one
 * of its category slugs (plural/singular tolerant). Name matches rank first.
 */
export function matchCollections<T extends CollectionSearchEntry>(
  query: string,
  collections: readonly T[],
  limit = 2,
): T[] {
  const words = [...new Set(contentWords(query).map(singular))];
  if (words.length === 0) return [];
  const hits: { c: T; i: number; nameScore: number }[] = [];
  collections.forEach((c, i) => {
    const name = ` ${`${c.h1} ${c.titlePhrase} ${c.slug}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")} `;
    const seeds = ` ${c.categorySlugs.join(" ").toLowerCase().replace(/-/g, " ")} `;
    const nameTokens = new Set(name.trim().split(" ").map(singular));
    const seedTokens = new Set(seeds.trim().split(" ").map(singular));
    const inName = (w: string) => nameTokens.has(w) || [...nameTokens].some((t) => t.startsWith(w) && w.length >= 4);
    const inSeeds = (w: string) => seedTokens.has(w);
    if (!words.every((w) => inName(w) || inSeeds(w))) return;
    hits.push({ c, i, nameScore: words.filter(inName).length });
  });
  return hits
    .sort((a, b) => b.nameScore - a.nameScore || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.c);
}
