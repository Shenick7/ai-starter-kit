import Link from "next/link";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { unstable_cache } from "next/cache";
import { tooManyHits } from "@/lib/memory-limit";
import { getPromptCategory } from "@/lib/prompt-categories";
import { searchBrowseCategories, searchPrompts } from "@/lib/prompt-store";
import CategorySearch from "@/components/CategorySearch";
import PromptCard from "@/components/PromptCard";
import { formatExact } from "@/lib/seo-counts";
import { ALL_GUIDES } from "@/lib/all-guides";
import { handWrittenFreePrompts } from "@/lib/prompt-fallback";
import { bestGuides, bestPrompts } from "@/lib/search-best";
import { rejectFailedSearch } from "@/lib/search-resilience";
import { searchEntries } from "@/lib/jobs";
import { getEntries, hasDb, sql, ready, logError } from "@/lib/db";
import ToolCard from "@/components/ToolCard";
import { COLLECTIONS } from "@/lib/seo-collections";
import { getPublishedCollections } from "@/lib/seo-queries";
import { matchCollections } from "@/lib/search-query";
import { formatSearchTiming } from "@/lib/prompt-db";

const cachedCategorySearch = unstable_cache(
  (q: string) => searchBrowseCategories(q),
  ["prompt-category-search-v1"],
  { revalidate: 300, tags: ["prompt-category-search"] },
);
const cachedPromptSearch = unstable_cache(
  // A timed-out search must not be cached: unstable_cache would serve the
  // failure for the full revalidate window even after the database
  // recovers. Throwing keeps failures out of the cache; the page catches
  // and renders the same "took too long" state.
  (q: string) => rejectFailedSearch(searchPrompts(q, null)),
  // v7 drops an empty farriers page cached when the other-number query timed out.
  // An hour, not 5 minutes: every refresh of a stale term is a cold read
  // of 12,000-26,000 heap pages, and a burst of them at 9 AM IST timed out
  // together (24 Dec). New prompts reach search within the hour.
  ["prompt-search-v7"],
  { revalidate: 3600, tags: ["prompt-search"] },
);

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Search prompts and tools",
    description: "Search free AI prompts, guides, categories and beginner AI tools.",
    robots: { index: false, follow: true },
    alternates: { canonical: "/prompts" },
  };
}

export default async function PromptSearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q || "").trim().slice(0, 80);
  const ip = ((await headers()).get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const limited = q.length >= 2 && tooManyHits(`prompts:${ip}`, 40, 60_000);
  const [categoryHits, promptHits] = await Promise.all([
    q.length >= 2 && !limited ? cachedCategorySearch(q) : Promise.resolve([]),
    q.length >= 2 && !limited
      ? cachedPromptSearch(q).catch(() => ({ prompts: [], nextCursor: null, hasPrev: false, prevCursor: null, failed: true }))
      : Promise.resolve(null),
  ]);
  const searching = q.length >= 2 && !limited;
  // Curated collections that match the query, only if they are published
  // (a collection page with too few live categories returns 404).
  const collectionHits = searching
    ? await getPublishedCollections()
        .then((pub) => {
          const live = new Set(pub.map((p) => p.slug));
          return matchCollections(q, COLLECTIONS.filter((c) => live.has(c.slug)));
        })
        .catch(() => [])
    : [];
  const guideHits = searching ? bestGuides(q, ALL_GUIDES) : [];
  const bestHits = searching ? bestPrompts(q, handWrittenFreePrompts(), (slug) => getPromptCategory(slug)?.label) : [];
  const bestIds = new Set(bestHits.map((p) => p.id));
  const moreHits = (promptHits?.prompts ?? []).filter((p) => !bestIds.has(p.id));
  const toolHits = searching ? searchEntries(await getEntries(), q).slice(0, 6) : [];
  const nothing = searching && !promptHits?.failed && guideHits.length === 0 && bestHits.length === 0 && collectionHits.length === 0 && categoryHits.length === 0 && moreHits.length === 0 && toolHits.length === 0;
  const anyOther = guideHits.length > 0 || bestHits.length > 0 || toolHits.length > 0 || collectionHits.length > 0;
  if (nothing && hasDb()) {
    try { await ready(); await sql()`insert into zero_result_searches (query) values (${q.toLowerCase()})`; } catch (e) { await logError("zero_search", e); }
  }
  const searchDb = formatSearchTiming(promptHits && "searchTiming" in promptHits ? promptHits.searchTiming : undefined);
  return (
    <div data-search-db={process.env.VERCEL_ENV === "production" ? undefined : searchDb}>
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link> / Search</p>
      <div className="prose">
        <h1>{searching ? `Results for “${q}”` : "Search prompts and tools"}</h1>
        <p className="muted">Search by task or topic, e.g. “email to my boss”, “Diwali poster” or “bakery Instagram”. Everything here is free.</p>
      </div>
      <CategorySearch query={q} placeholder="Search prompts, guides and tools" label="Search prompts, guides and tools" />
      {limited && <p className="note err">Too many searches. Wait a minute and try again.</p>}
      {q.length >= 2 && !limited && (
        <div aria-live="polite">
          {guideHits.length > 0 && (
            <>
              <h2 className="sec">Guides</h2>
              <div className="grid">
                {guideHits.map((g) => (
                  <article key={g.slug} className="card">
                    <Link href={`/learn/${g.slug}`} className="card-link">
                      <h3>{g.title}</h3>
                      <p>{g.description}</p>
                      <small className="muted">Guide · {g.minutes} min read</small>
                    </Link>
                  </article>
                ))}
              </div>
            </>
          )}
          {collectionHits.length > 0 && (
            <>
              <h2 className="sec">Collections</h2>
              <div className="grid">
                {collectionHits.map((c) => (
                  <article key={c.slug} className="card">
                    <Link href={`/collections/${c.slug}`} className="card-link">
                      <h3>{c.h1}</h3>
                      <p>{c.descPhrase}</p>
                      <small className="muted">Collection · free</small>
                    </Link>
                  </article>
                ))}
              </div>
            </>
          )}
          {bestHits.length > 0 && (
            <>
              <h2 className="sec">Best matches</h2>
              <p className="muted" style={{ fontSize: 14 }}>Hand-written prompts that match every word you typed.</p>
              <div className="grid">
                {bestHits.map((p) => (
                  <div key={p.id}>
                    <PromptCard prompt={p} />
                    <p style={{ fontSize: 13, margin: "6px 0 0" }}>
                      <Link href={`/prompts/${p.category}`}>{getPromptCategory(p.category)?.label || p.category}</Link>
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
          {categoryHits.length > 0 || !anyOther ? <h2 className="sec">Categories</h2> : null}
          {categoryHits.length === 0 ? (anyOther ? null : <p>No category matches that yet. Can&apos;t find the category you want? <Link href="/#request-category">Request it →</Link></p>) : (
            <div className="grid">
              {categoryHits.map((c) => (
                <article key={c.slug} className="card">
                  <Link href={`/prompts/${c.slug}`} className="card-link">
                    <h3>{c.emoji} {c.name}</h3>
                    <p>{c.blurb}</p>
                    <small className="muted">{c.groupName} · {formatExact(c.promptCount)} prompts · free</small>
                  </Link>
                </article>
              ))}
            </div>
          )}
          {(promptHits?.failed || moreHits.length === 0) && anyOther ? null : <h2 className="sec">{bestHits.length > 0 ? "More prompts" : "Prompts"}</h2>}
          {promptHits?.failed ? (anyOther ? null : <p className="note err">That search took too long. Try fewer or more specific words.</p>) : (
            <>
              {moreHits.length > 0 ? <p className="muted" style={{ fontSize: 14 }}>Showing {moreHits.length} matching prompts</p> : null}
              {promptHits && moreHits.length === 0 ? anyOther ? null : <p>No prompts match that yet. Try another word, or <Link href="/prompts">browse a group</Link>.</p> : (
                <div className="grid">
                  {moreHits.map((p) => (
                    <div key={p.id}>
                      <PromptCard prompt={p} />
                      <p style={{ fontSize: 13, margin: "6px 0 0" }}>
                        <Link href={`/prompts/${p.category}`}>{getPromptCategory(p.category)?.label || p.category}</Link>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
          {toolHits.length > 0 && (
            <>
              <h2 className="sec">AI tools for this</h2>
              <div className="grid">{toolHits.map((t) => <ToolCard key={t.slug} t={t} />)}</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
