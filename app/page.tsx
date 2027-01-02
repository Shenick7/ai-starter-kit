import Link from "next/link";
import type { Metadata } from "next";
import { CATEGORIES, TOOLS } from "@/lib/tools";
import { JOBS } from "@/lib/jobs";
import { GUIDES } from "@/lib/guides";
import { getEntries, activeSponsor } from "@/lib/db";
import ToolCard from "@/components/ToolCard";
import { SignupForm, RequestCategoryForm, NewsletterSignup } from "@/components/Forms";
import HomeSearchInput from "@/components/HomeSearchInput";
import FaqBlock from "@/components/Faq";
import PromptWorkflowFinder from "@/components/PromptWorkflowFinder";
import HomeTabHash from "@/components/HomeTabHash";
import JsonLd from "@/components/JsonLd";
import LastUpdated from "@/components/LastUpdated";
import { itemListJsonLd, websiteJsonLd } from "@/lib/jsonld";
import { FEATURED_PRICE_LABEL, SITE_NAME, SITE_URL } from "@/lib/util";
import { getLiveCategoryCount, listBrowseGroups } from "@/lib/prompt-store";
import { collectionBySlug, POPULAR_COLLECTION_SLUGS } from "@/lib/seo-collections";
import { categoryFigure, formatExact, homeDescription, homeHeroSubline, homeTitle, libraryBlurb, ogAlt, OG_IMAGE, seoCounts } from "@/lib/seo-counts";
import { promptsFaqs } from "@/lib/seo-copy";
import { getSeoStats } from "@/lib/seo-stats";
import { HOME_FEATURED_SLUGS } from "@/lib/priority-categories";
import { getPopularCategoryCards } from "@/lib/seo-queries";
import { PROMPTS_REPO_URL } from "@/lib/open-license";
import { FREE_TOOLS } from "@/lib/free-tools";

export const revalidate = 86400;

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
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url: SITE_URL, images: [image] },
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
  const quick = (popularCats.length > 0 ? popularCats : groups).slice(0, 8);
  return (
    <>
      <JsonLd data={websiteJsonLd(libraryBlurb(counts, liveCategories))} />
      <JsonLd data={itemListJsonLd(picks.map((t) => ({ name: t.name, url: `${SITE_URL}/tools/${t.slug}` })))} />
      <section className="hero">
        <p className="claim-line">By our count · 100% Free</p>
        <h1>One of the World&apos;s Largest Free AI Prompt Libraries</h1>
        <p className="lede">{homeHeroSubline(counts, liveCategories)}</p>
        <LastUpdated at={counts.updatedAt} />
        <form className="search" action="/prompts/search" role="search">
          <HomeSearchInput />
          <button className="btn">Search</button>
        </form>
        <p className="hero-links">
          <Link href="/start">New here? Start with 50 prompts for your business →</Link>
          <Link href="/improve">Upgrade a rough prompt →</Link>
          <Link href="/tool-finder">Find the best free AI tool for you: take the 4-question quiz →</Link>
        </p>
        <nav className="quick-row" aria-label="Quick categories">
          {quick.map((item) => (
            <Link key={item.slug} href={"promptCount" in item ? `/prompts/${item.slug}` : `/prompts/groups/${item.slug}`}>
              <span aria-hidden="true">{item.emoji} </span>{item.name}
            </Link>
          ))}
          <Link href="/prompts">Browse all {cats.value} categories →</Link>
        </nav>
      </section>

      <PromptWorkflowFinder />

      <NewsletterSignup source="home" headingId="home-newsletter" />

      <section className="home-tools" aria-labelledby="free-tools-h">
        <h2 className="sec" id="free-tools-h">Free tools for your shop</h2>
        <div className="grid tool-tiles">
          {FREE_TOOLS.map((t) => (
            <article key={t.href} className="card">
              <Link href={t.href} className="card-link">
                <h3><span aria-hidden="true">{t.emoji} </span>{t.name}</h3>
                <p>{t.blurb}</p>
              </Link>
            </article>
          ))}
        </div>
        <p className="home-copy small-links">
          <Link href="/largest-ai-prompt-library">Live counts →</Link>
          <Link href="/open-source">Open Source, API & MCP →</Link>
        </p>
      </section>

      <div className="home-tabs">
        <HomeTabHash />
        <div className="home-tablist" role="radiogroup" aria-label="Homepage sections">
          <label className="home-tab">
            <input type="radio" name="home-section" id="hs-prompts" defaultChecked />
            Prompts
          </label>
          <label className="home-tab">
            <input type="radio" name="home-section" id="hs-tools" />
            AI Tools
          </label>
          <label className="home-tab">
            <input type="radio" name="home-section" id="hs-open" />
            Open Source & API
          </label>
          <label className="home-tab">
            <input type="radio" name="home-section" id="hs-about" />
            About & FAQ
          </label>
        </div>

        <section className="home-panel" id="hs-panel-prompts" aria-label="Prompts">
          <h2 className="sec">Browse by group</h2>
          <div className="chips">
            {groups.map((g) => (
              <Link key={g.slug} href={`/prompts/groups/${g.slug}`} className="chip">{g.emoji} {g.name}</Link>
            ))}
          </div>
          {popularCats.length > 0 && (
            <>
              <h2 className="sec">Top categories</h2>
              <div className="cat-list">
                {popularCats.map((c) => (
                  <Link key={c.slug} href={`/prompts/${c.slug}`}>
                    <span><span aria-hidden="true">{c.emoji} </span>{c.name}</span>
                    <small>{formatExact(c.promptCount)}</small>
                  </Link>
                ))}
              </div>
              <p className="home-copy"><Link href="/prompts/popular">See all popular categories →</Link></p>
            </>
          )}
          <h2 className="sec">Popular collections</h2>
          <p className="link-row">
            {popular.map((c) => (
              <Link key={c.slug} href={`/collections/${c.slug}`}>{c.h1}</Link>
            ))}
            <Link href="/collections">All collections →</Link>
          </p>
        </section>

        <section className="home-panel" id="hs-panel-tools" aria-label="AI Tools">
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
          <p className="home-copy"><Link href="/tools">All tools →</Link></p>
          <h2 className="sec">Pick a task</h2>
          <nav className="tasks" aria-label="Tasks">
            {CATEGORIES.map((c) => (
              <Link key={c.slug} href={`/category/${c.slug}`} className="task"><span className="e" aria-hidden>{c.emoji}</span><b>{c.label}</b><small>{c.blurb}</small></Link>
            ))}
            <Link href="/learn" className="task"><span className="e" aria-hidden>💡</span><b>New to AI?</b><small>Start with our 5-minute beginner guides.</small></Link>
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
          <p className="home-copy"><Link href="/submit">Submit a tool →</Link></p>
        </section>

        <section className="home-panel" id="hs-panel-open" aria-label="Open Source and API">
          <h2 className="sec">Open source, API and MCP</h2>
          <p className="home-copy">The library is free to read, copy, and share under CC BY 4.0. JSON feeds, category PDFs, and a read-only MCP server are public. No sign-up.</p>
          <ul className="link-list">
            <li><Link href="/open-source">Open source docs: feeds, license, and MCP setup →</Link></li>
            <li><a href={PROMPTS_REPO_URL}>CC BY 4.0 GitHub repository</a></li>
            <li><a href="/api/open/categories">Category JSON feed</a></li>
            <li><a href="/api/open/prompts/yoga">Example category prompts (yoga)</a></li>
            <li><a href="/api/open/search?q=yoga">Search feed</a></li>
            <li><a href="/api/prompts/yoga/pdf">Example category PDF</a></li>
            <li><a href="/api/mcp">MCP server</a></li>
          </ul>
        </section>

        <section className="home-panel" id="hs-panel-about" aria-label="About and FAQ">
          <h2 className="sec">About</h2>
          <p className="home-copy">AI Starter Kit is run by Shenick Jain from Ambur, Tamil Nadu. Pick a task, copy a prompt, or start with a free AI tool. No sign-up to read.</p>
          <p className="link-row">
            <Link href="/about">About</Link>
            <Link href="/about/shenick-jain">Shenick Jain</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/submit">Submit a tool</Link>
            <Link href="/advertise">Advertise</Link>
            <Link href="/learn">Learn</Link>
            <Link href="/largest-ai-prompt-library">Live counts</Link>
          </p>
          <h2 className="sec">Learn the basics</h2>
          <ul className="link-list cols">
            {GUIDES.map((g) => (
              <li key={g.slug}>
                <Link href={`/learn/${g.slug}`}>{g.title}</Link>
                <small className="muted"> · {g.minutes} min</small>
                <p>{g.description}</p>
              </li>
            ))}
          </ul>
          <FaqBlock faqs={promptsFaqs(counts, liveCategories)} />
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
        </section>
      </div>
    </>
  );
}
