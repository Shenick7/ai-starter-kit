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
// 'simple', which stores the word as typed and does not stem. A prefix
// query farrier:* already matches farriers, but farriers:* does not match
// farrier, and city:* does not match cities. These forms are OR-ed into
// the tsquery in application code. No dictionary, index, or config change.
//
// Rules stay narrow on purpose. Short tokens are left alone ("news" must
// not become "new", "bus" must not become "bu"). Digits are left alone.
// Filler words are left alone ("prompts" would match almost every row).
// Endings that are not English plurals are left alone (glass, campus,
// famous, analysis, physics). A few uninflected words are listed so they
// are not rewritten (series, maths). Indian words that are not plurals
// (diwali, annaprashan) do not match a rule, so they stay as typed.
const UNINFLECTED = new Set([
  "series", "species", "christmas", "diabetes", "maths", "clothes", "basis", "tennis",
  // "news" is four letters and already skipped; kept here so it cannot become "new".
  "news",
  // The singular is "bus" / "gas". A 3-letter prefix matches business / gas-anything,
  // and dropping only the final s leaves the non-words "buse" and "gase".
  "buses", "gases",
]);

function pushForm(forms: string[], variant: string, minLength: number) {
  if (variant.length < minLength || forms.includes(variant) || FILLER.has(variant)) return;
  if (forms.length >= 3) return;
  forms.push(variant);
}

/**
 * The typed word, plus at most two singular or plural alternates.
 * The original is always first. Unknown or unsafe words come back unchanged.
 */
export function searchTermForms(word: string): string[] {
  const forms = [word];
  if (FILLER.has(word) || UNINFLECTED.has(word)) return forms;
  if (!/^[a-z]+$/.test(word)) return forms;

  // cities -> city, and cookies -> cookie. Both shapes end in -ies.
  if (word.length >= 5 && /[^aeiou]ies$/.test(word)) {
    pushForm(forms, word.slice(0, -3) + "y", 4);
    pushForm(forms, word.slice(0, -1), 4);
    return forms;
  }
  // boxes, churches, dishes, classes. "box" is only three letters; the
  // ending is specific enough that this does not turn into a short prefix
  // of an unrelated word the way "bus" would.
  if (word.length >= 5 && /(?:ss|sh|ch|x|z)es$/.test(word)) {
    pushForm(forms, word.slice(0, -2), 3);
    return forms;
  }
  // farriers -> farrier, nurses -> nurse, masalas -> masala.
  if (word.length >= 5 && word.endsWith("s") && !/(?:ss|ous|us|sis|xis|ics)$/.test(word)) {
    pushForm(forms, word.slice(0, -1), 4);
    return forms;
  }
  // city -> cities. The prefix operator does not cover this direction.
  if (word.length >= 4 && /[^aeiou]y$/.test(word)) {
    pushForm(forms, word.slice(0, -1) + "ies", 5);
  }
  return forms;
}

/**
 * Substrings for a single-word title match. A shorter form that already
 * occurs inside a longer one is enough for ILIKE (farrier covers farriers).
 * city does not occur inside cities, so both are returned. At most two.
 * A word with no alternate keeps the caller's original spelling.
 */
export function titleLikeNeedles(query: string): string[] {
  const trimmed = query.trim();
  const parts = trimmed.toLowerCase().match(/[a-z0-9]+/g);
  if (!parts || parts.length !== 1) return [trimmed];
  const forms = searchTermForms(parts[0]);
  if (forms.length === 1) return [trimmed];
  const sorted = [...forms].sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
  const kept: string[] = [];
  for (const form of sorted) {
    if (kept.some((shorter) => form.includes(shorter))) continue;
    kept.push(form);
    if (kept.length === 2) break;
  }
  return kept;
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
