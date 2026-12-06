import Link from "next/link";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { unstable_cache } from "next/cache";
import { tooManyHits } from "@/lib/memory-limit";
import { getPromptCategory } from "@/lib/prompt-categories";
import { getPromptStats, listBrowseCategories, listBrowseGroups, searchBrowseCategories, searchPrompts } from "@/lib/prompt-store";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, itemListJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";
import CategorySearch from "@/components/CategorySearch";
import PromptCard from "@/components/PromptCard";

export const revalidate = 3600;

const cachedStats = unstable_cache(() => getPromptStats(), ["prompt-stats-v3"], { revalidate: 3600, tags: ["prompt-stats"] });
const cachedGroups = unstable_cache(() => listBrowseGroups(), ["prompt-groups-v2"], { revalidate: 3600, tags: ["prompt-groups"] });
const cachedGroupPage = unstable_cache(
  (group: string, cursor: string) => listBrowseCategories(group, cursor || null),
  ["prompt-group-page-v2"],
  { revalidate: 3600, tags: ["prompt-group-page"] },
);
const cachedCategorySearch = unstable_cache(
  (q: string) => searchBrowseCategories(q),
  ["prompt-category-search-v1"],
  { revalidate: 300, tags: ["prompt-category-search"] },
);
const cachedPromptSearch = unstable_cache(
  (q: string, cursor: string) => searchPrompts(q, cursor || null),
  ["prompt-search-v2"],
  { revalidate: 300, tags: ["prompt-search"] },
);

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string; group?: string; cursor?: string }> }): Promise<Metadata> {
  const sp = await searchParams;
  const stats = await cachedStats();
  const free = stats.freeCount.toLocaleString("en-IN");
  const querying = Boolean((sp.q || "").trim() || sp.group || sp.cursor);
  return {
    title: `${free} free AI prompts for beginners — copy one into any AI tool`,
    description: `${free} free AI prompts, and ${stats.totalCount.toLocaleString("en-IN")} prompts in ${stats.categoryCount.toLocaleString("en-IN")} categories in the full library. Copy one, paste it into any AI tool, and get a useful answer. Free, no sign-up. Each category also has a 1,000-prompt pack for ₹999.`,
    alternates: { canonical: "/prompts" },
    robots: querying ? { index: false, follow: true } : undefined,
    openGraph: {
      url: `${SITE_URL}/prompts`,
      title: `${free} free AI prompts for beginners — copy one into any AI tool`,
      description: `${stats.totalCount.toLocaleString("en-IN")} prompts in ${stats.categoryCount.toLocaleString("en-IN")} categories. Copy one into any AI tool and go — plus 1,000-prompt packs for ₹999.`,
      images: [{ url: "/opengraph-image", alt: `${free} free AI prompts for beginners — copy one into any AI tool` }],
    },
  };
}

export default async function PromptsPage({ searchParams }: { searchParams: Promise<{ q?: string; group?: string; cursor?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 80);
  const group = (sp.group || "").trim().slice(0, 40);
  const cursor = (sp.cursor || "").trim().slice(0, 80);
  const stats = await cachedStats();
  const ip = ((await headers()).get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const limited = q.length >= 2 && tooManyHits(`prompts:${ip}`, 40, 60_000);
  const [groups, groupPage, categoryHits, promptHits] = await Promise.all([
    cachedGroups(),
    group ? cachedGroupPage(group, q ? "" : cursor) : Promise.resolve(null),
    q.length >= 2 && !limited ? cachedCategorySearch(q) : Promise.resolve([]),
    q.length >= 2 && !limited ? cachedPromptSearch(q, group ? "" : cursor) : Promise.resolve(null),
  ]);
  const active = groups.find((g) => g.slug === group) || null;
  const crumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Prompts", url: `${SITE_URL}/prompts` },
  ];
  return (
    <div>
      <JsonLd data={itemListJsonLd(groups.map((g) => ({ name: `${g.name} prompts`, url: `${SITE_URL}/prompts?group=${g.slug}` })))} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <p className="crumbs"><Link href="/">Home</Link> / Prompts</p>
      <div className="prose">
        <h1>{stats.freeCount.toLocaleString("en-IN")} free prompts that work in any AI</h1>
        <p className="muted" style={{ fontSize: 19 }}>
          Copy a prompt, paste it into ChatGPT, Claude, Gemini or any other AI tool, and replace the [bracketed] parts with your own details. No sign-up, no payment — just useful words. Want more? Every category has a 1,000-prompt pack for ₹999.
        </p>
      </div>
      <p style={{ fontSize: 19, fontWeight: 700 }}>We are attempting a record for the largest prompt collection (not yet certified) — {stats.categoryCount.toLocaleString("en-IN")} categories, {stats.totalCount.toLocaleString("en-IN")} prompts so far. <Link href="/world-record">How we count →</Link></p>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{stats.categoryCount.toLocaleString("en-IN")}</b><span>categories</span></div>
        <div className="stat"><b>{stats.totalCount.toLocaleString("en-IN")}</b><span>prompts in total</span></div>
        <div className="stat"><b>{stats.freeCount.toLocaleString("en-IN")}</b><span>free to copy now</span></div>
        <div className="stat"><b>₹999</b><span>per 1,000-prompt pack</span></div>
      </div>
      <CategorySearch query={q} />
      <div className="group-row" role="tablist" aria-label="Category groups">
        <Link href="/prompts" className={`chip${group ? "" : " on"}`}>All groups</Link>
        {groups.map((g) => (
          <Link key={g.slug} href={`/prompts?group=${g.slug}`} className={`chip${g.slug === group ? " on" : ""}`} role="tab" aria-selected={g.slug === group}>
            {g.emoji} {g.name}
          </Link>
        ))}
      </div>
      {limited && <p className="note err">Too many searches. Wait a minute and try again.</p>}
      {q.length >= 2 && !limited && (
        <div aria-live="polite">
          <h2 className="sec">Categories</h2>
          {categoryHits.length === 0 ? <p>No category matches that yet. Can&apos;t find the category you want? <Link href="/#request-category">Request it →</Link></p> : (
            <div className="grid">
              {categoryHits.map((c) => (
                <article key={c.slug} className="card">
                  <Link href={`/prompts/${c.slug}`} className="card-link">
                    <h3>{c.emoji} {c.name}</h3>
                    <p>{c.blurb}</p>
                    <small className="muted">{c.groupName} · {c.freeCount.toLocaleString("en-IN")} free</small>
                  </Link>
                </article>
              ))}
            </div>
          )}
          <h2 className="sec">Prompts</h2>
          {promptHits?.failed ? <p className="note err">That search took too long. Try a more specific word.</p> : (
            <>
              <p className="muted" style={{ fontSize: 14 }}>Showing {promptHits?.prompts.length ?? 0} matching prompts</p>
              {promptHits && promptHits.prompts.length === 0 ? <p>No prompts match that yet. Try another word, or browse a group below.</p> : (
                <div className="grid">
                  {promptHits?.prompts.map((p) => (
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
      {!q && !active && (
        <>
          <h2 className="sec">Browse by group</h2>
          <div className="grid">
            {groups.map((g) => (
              <article key={g.slug} className="card">
                <Link href={`/prompts?group=${g.slug}`} className="card-link">
                  <h3>{g.emoji} {g.name}</h3>
                  <p>{g.blurb}</p>
                  <small className="muted">{g.categories.toLocaleString("en-IN")} categories →</small>
                </Link>
              </article>
            ))}
            <article className="card featured">
              <Link href="/prompts/generator" className="card-link">
                <h3>Make your own prompt →</h3>
                <p>Pick a role and say what you want. The generator builds a ready-to-copy prompt for you — free, no sign-up.</p>
              </Link>
            </article>
          </div>
        </>
      )}
      {!q && active && groupPage && (
        <>
          <h2 className="sec">{active.emoji} {active.name}</h2>
          <p className="muted">{active.blurb}</p>
          <div className="grid">
            {groupPage.categories.map((c) => (
              <article key={c.slug} className="card">
                <Link href={`/prompts/${c.slug}`} className="card-link">
                  <h3>{c.emoji} {c.name}</h3>
                  {c.caption ? <p className="muted" style={{ fontStyle: "italic" }}>{c.caption}</p> : null}
                  <p>{c.blurb}</p>
                  <small className="muted">{c.freeCount.toLocaleString("en-IN")} free prompts →</small>
                  <br />
                  <small className="muted">1,000-prompt pack — ₹999</small>
                </Link>
              </article>
            ))}
          </div>
          {groupPage.nextCursor && (
            <p><Link href={`/prompts?group=${active.slug}&cursor=${encodeURIComponent(groupPage.nextCursor)}`}>More categories →</Link></p>
          )}
        </>
      )}
      <div className="prose">
        <h2>How to use these prompts</h2>
        <ul>
          <li><b>Copy</b> a prompt with the button under it.</li>
          <li><b>Paste</b> it into your favourite AI tool.</li>
          <li><b>Replace</b> anything in [square brackets] with your own details.</li>
          <li><b>Ask a follow-up</b> if the first answer is not quite right — “make it shorter”, “use Indian examples”, “explain it simply”.</li>
        </ul>
        <p>New to AI? Start with our <Link href="/learn">5-minute beginner guides</Link> first.</p>
      </div>
    </div>
  );
}
