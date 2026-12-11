import Link from "next/link";
import type { Metadata } from "next";
import { CATEGORIES, TOOLS } from "@/lib/tools";
import { JOBS } from "@/lib/jobs";
import { GUIDES } from "@/lib/guides";
import { getEntries, activeSponsor } from "@/lib/db";
import ToolCard from "@/components/ToolCard";
import { SignupForm, RequestCategoryForm } from "@/components/Forms";
import JsonLd from "@/components/JsonLd";
import { itemListJsonLd, websiteJsonLd } from "@/lib/jsonld";
import { FEATURED_PRICE_LABEL, SITE_URL } from "@/lib/util";
import { getLiveCategoryCount, listBrowseGroups } from "@/lib/prompt-store";
import { collectionBySlug, POPULAR_COLLECTION_SLUGS } from "@/lib/seo-collections";
import { categoryFigure, formatExact, homeDescription, homeTitle, libraryBlurb, ogAlt, OG_IMAGE, promptsInCategories, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";
import { HOME_FEATURED_SLUGS } from "@/lib/priority-categories";
import { getPopularCategoryCards } from "@/lib/seo-queries";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const title = homeTitle(counts);
  const description = homeDescription(counts, liveCategories);
  const image = { ...OG_IMAGE, alt: ogAlt(counts, liveCategories) };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: { title, description, url: SITE_URL, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function Home() {
  const [entries, featured, stats, liveCategories, groups, popularCats] = await Promise.all([getEntries(), activeSponsor("featured"), getSeoStats(), getLiveCategoryCount(), listBrowseGroups(), getPopularCategoryCards(HOME_FEATURED_SLUGS)]);
  const counts = seoCounts(stats);
  const cats = categoryFigure(counts, liveCategories);
  const picks = CATEGORIES.map((c) => entries.find((e) => e.categories[0] === c.slug && e.pick) || entries.find((e) => e.categories.includes(c.slug))).filter(Boolean) as typeof entries;
  const featuredEntry = featured?.entry_slug ? entries.find((e) => e.slug === featured.entry_slug) : undefined;
  const popular = POPULAR_COLLECTION_SLUGS.flatMap((slug) => {
    const def = collectionBySlug(slug);
    return def ? [def] : [];
  });
  return (
    <>
      <JsonLd data={websiteJsonLd(libraryBlurb(counts, liveCategories))} />
      <JsonLd data={itemListJsonLd(picks.map((t) => ({ name: t.name, url: `${SITE_URL}/tools/${t.slug}` })))} />
      <section className="hero">
        <p className="claim-line">Largest in the world and India</p>
        <h1>World&apos;s Largest AI Prompt Collection</h1>
        <p>The largest AI prompt collection in the world and in India. Pick a task and we&apos;ll show you the easiest AI tool for it, how to start in 5 minutes, and whether the free plan is enough.</p>
        <h2>{promptsInCategories(counts, liveCategories, { ai: true })}</h2>
        <p>
          {counts.ok
            ? <>As of {counts.asOf}: {promptsInCategories(counts, liveCategories, { exact: true })}, {counts.exact.free} of them free to copy.</>
            : <>{promptsInCategories(counts, liveCategories)}, {counts.free} of them free to copy.</>}
          {" "}25 free prompts in every category; each category also has a 1,000-prompt pack for ₹999. <Link href="/largest-ai-prompt-library">See the live counts →</Link>
        </p>
        <div className="stats" aria-label="Prompt library size">
          <div className="stat"><b>{cats.value}</b><span>categories{cats.completeNote}</span></div>
          <div className="stat"><b>{counts.ok ? counts.exact.total : counts.total}</b><span>prompts in total</span></div>
          <div className="stat"><b>{counts.ok ? counts.exact.free : counts.free}</b><span>free to copy now</span></div>
          <div className="stat"><b>₹999</b><span>per 1,000-prompt pack</span></div>
        </div>
        <p>Counted live from our database. These numbers are why this is the world&apos;s largest AI prompt collection.</p>
        <nav className="tasks" aria-label="Tasks">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}`} className="task"><span className="e" aria-hidden>{c.emoji}</span><b>{c.label}</b><small>{c.blurb}</small></Link>
          ))}
          <Link href="/learn" className="task"><span className="e" aria-hidden>💡</span><b>New to AI?</b><small>Start with our 5-minute beginner guides.</small></Link>
          <Link href="/prompts" className="task"><span className="e" aria-hidden>✍️</span><b>Copy-ready prompts</b><small>{counts.free} free prompts that work in any AI. Copy, paste, done.</small></Link>
        </nav>
        <h2 className="sec">I want to…</h2>
        <nav className="tasks jobs" aria-label="I want to">
          {JOBS.map((j) => {
            const name = entries.find((e) => e.slug === j.tool)?.name || TOOLS.find((t) => t.slug === j.tool)?.name;
            if (!name) return null;
            return (
              <Link key={j.phrase} href={`/tools/${j.tool}`} className="task">
                <b>{j.phrase}</b>
                <small>Try {name} →</small>
              </Link>
            );
          })}
        </nav>
        <form className="search" action="/search" role="search">
          <input name="q" placeholder="Describe your task, e.g. “write an email to my boss”" aria-label="Describe your task" />
          <button className="btn">Search</button>
        </form>
      </section>

      {popularCats.length > 0 && (
        <>
          <h2 className="sec">Popular prompt categories</h2>
          <div className="grid">
            {popularCats.map((c) => (
              <article key={c.slug} className="card">
                <Link href={`/prompts/${c.slug}`} className="card-link">
                  <h3><span aria-hidden="true">{c.emoji} </span>{c.name}</h3>
                  {c.blurb ? <p>{c.blurb}</p> : null}
                  <small className="muted">{formatExact(c.freeCount)} free prompts →</small>
                </Link>
              </article>
            ))}
          </div>
          <p><Link href="/prompts/popular">See all popular categories →</Link></p>
        </>
      )}

      <h2 className="sec">Popular prompt collections</h2>
      <div className="grid">
        {popular.map((c) => (
          <article key={c.slug} className="card">
            <Link href={`/collections/${c.slug}`} className="card-link">
              <h3>{c.h1}</h3>
              <p>{c.descPhrase}</p>
            </Link>
          </article>
        ))}
      </div>

      <h2 className="sec">Browse the library</h2>
      <div className="grid">
        {groups.map((g) => (
          <article key={g.slug} className="card">
            <Link href={`/prompts/groups/${g.slug}`} className="card-link">
              <h3>{g.emoji} {g.name}</h3>
              <p>{g.blurb}</p>
              <small className="muted">{formatExact(g.categories)} categories →</small>
            </Link>
          </article>
        ))}
      </div>

      <h2 className="sec">Best first tool for each task</h2>
      <div className="grid">
        {featured ? (
          <article className="card featured">
            <span className="pill">Sponsored</span>
            <h3><a href={`/go/${featured.go_slug}`} rel="sponsored ugc nofollow">{featured.sponsor_name}</a></h3>
            <p>{featured.headline || featuredEntry?.tagline}</p>
          </article>
        ) : (
          <article className="card featured">
            <span className="pill">Featured slot</span>
            <h3><Link href="/sponsor">Your AI tool here</Link></h3>
            <p>Reach beginners looking for their first AI tool. {FEATURED_PRICE_LABEL}.</p>
          </article>
        )}
        {picks.map((t) => <ToolCard key={t.slug} t={t} />)}
      </div>

      <section className="signup" aria-labelledby="nl">
        <h2 id="nl">One AI trick a week. 5 minutes.</h2>
        <p>Every week: one thing you can try with AI in 5 minutes, plus 5 tool picks in one line each. Free, unsubscribe anytime.</p>
        <SignupForm source="home" />
      </section>

      <section className="signup" aria-labelledby="request-cat" id="request-category">
        <h2 id="request-cat">Can&apos;t find the category you want?</h2>
        <p>You ask for it, you get it. Tell us the topic and we&apos;ll build the category — 1,025 prompts, free previews included.</p>
        <RequestCategoryForm source="home" />
      </section>

      <h2 className="sec">Learn the basics</h2>
      <div className="grid">
        {GUIDES.map((g) => (
          <article key={g.slug} className="card"><h3><Link href={`/learn/${g.slug}`}>{g.title}</Link></h3><p>{g.description}</p><small className="muted">{g.minutes} min read</small></article>
        ))}
      </div>
    </>
  );
}
