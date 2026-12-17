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

// Same word, singular or plural. The database text search config is
// 'simple', which stores the word as typed and does not stem. The typed
// word keeps the prefix it already had (farriers:*). The other number is
// an exact lexeme (farrier), not a prefix: tax:* also matches taxi, and
// note:* also matches notebook. No dictionary, index, or config change.
//
// -ies becomes -y (cities -> city). -es is removed only after s, x, z, ch,
// or sh (taxes -> tax, boxes -> box, churches -> church). A final -s is
// removed otherwise (farriers -> farrier). "notes" does not become "note".
// Short tokens,
// digits, and filler words stay as typed. canvas is not a plural of canva.
const UNINFLECTED = new Set([
  "series", "species", "christmas", "diabetes", "maths", "clothes", "basis", "tennis",
  "news", "buses", "gases", "canvas",
]);

// "note" is the verb in "note it down in my notebook". An exact note
// lexeme fills a notes search with notebook prompts. It is not added.
const TOO_COMMON = new Set(["note"]);

function pushForm(forms: string[], variant: string, minLength: number) {
  if (variant.length < minLength || forms.includes(variant) || FILLER.has(variant) || TOO_COMMON.has(variant)) return;
  if (forms.length >= 2) return;
  forms.push(variant);
}

/**
 * The typed word, plus at most one singular or plural alternate.
 * The original is always first. The alternate is a whole word, never a stem
 * to be prefixed. Unknown or unsafe words come back unchanged.
 */
export function searchTermForms(word: string): string[] {
  const forms = [word];
  if (FILLER.has(word) || UNINFLECTED.has(word)) return forms;
  if (!/^[a-z]+$/.test(word)) return forms;

  // cities -> city. Not cookies -> cookie: both spellings end in -ies,
  // and the extra "drop s" form also invented citie.
  if (word.length >= 5 && /[^aeiou]ies$/.test(word)) {
    pushForm(forms, word.slice(0, -3) + "y", 3);
    return forms;
  }
  // taxes -> tax, boxes -> box, churches -> church, dishes -> dish, classes -> class.
  // nurses ends in "ses" but the e belongs to the word, so it is not this rule.
  if (word.length >= 5 && /(?:ss|sh|ch|x|z)es$/.test(word)) {
    pushForm(forms, word.slice(0, -2), 3);
    return forms;
  }
  // farriers -> farrier, coopers -> cooper, dosas -> dosa.
  if (word.length >= 5 && word.endsWith("s") && !/(?:ss|ous|us|sis|xis|ics)$/.test(word)) {
    pushForm(forms, word.slice(0, -1), 3);
    return forms;
  }
  // city -> cities. city:* does not match the lexeme cities.
  if (word.length >= 4 && /[^aeiou]y$/.test(word)) {
    pushForm(forms, word.slice(0, -1) + "ies", 5);
  }
  return forms;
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
