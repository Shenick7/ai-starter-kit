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

const cachedCategorySearch = unstable_cache(
  (q: string) => searchBrowseCategories(q),
  ["prompt-category-search-v1"],
  { revalidate: 300, tags: ["prompt-category-search"] },
);
const cachedPromptSearch = unstable_cache(
  (q: string) => searchPrompts(q, null),
  ["prompt-search-v2"],
  { revalidate: 300, tags: ["prompt-search"] },
);

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Search AI prompts",
    description: "Search AI prompt categories and prompts. The whole library is free.",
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
    q.length >= 2 && !limited ? cachedPromptSearch(q) : Promise.resolve(null),
  ]);
  const searching = q.length >= 2 && !limited;
  const guideHits = searching ? bestGuides(q, ALL_GUIDES) : [];
  const bestHits = searching ? bestPrompts(q, handWrittenFreePrompts(), (slug) => getPromptCategory(slug)?.label) : [];
  const bestIds = new Set(bestHits.map((p) => p.id));
  const moreHits = (promptHits?.prompts ?? []).filter((p) => !bestIds.has(p.id));
  return (
    <div>
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link> / Search</p>
      <div className="prose">
        <h1>Search AI prompts</h1>
        <p className="muted">Search category names, or words from any prompt. The whole library is free. This page is not indexed.</p>
      </div>
      <CategorySearch query={q} />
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
          <h2 className="sec">Categories</h2>
          {categoryHits.length === 0 ? <p>No category matches that yet. Can&apos;t find the category you want? <Link href="/#request-category">Request it →</Link></p> : (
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
          <h2 className="sec">{bestHits.length > 0 ? "More prompts" : "Prompts"}</h2>
          {promptHits?.failed ? <p className="note err">That search took too long. Try a more specific word.</p> : (
            <>
              <p className="muted" style={{ fontSize: 14 }}>Showing {moreHits.length} matching prompts</p>
              {promptHits && moreHits.length === 0 ? bestHits.length > 0 ? null : <p>No prompts match that yet. Try another word, or <Link href="/prompts">browse a group</Link>.</p> : (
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
        </div>
      )}
    </div>
  );
}
