import Link from "next/link";
import { CATEGORIES, TOOLS } from "@/lib/tools";
import { getPromptStats } from "@/lib/prompt-store";
import { JOBS } from "@/lib/jobs";
import { GUIDES } from "@/lib/guides";
import { getEntries, activeSponsor } from "@/lib/db";
import ToolCard from "@/components/ToolCard";
import { SignupForm, RequestCategoryForm } from "@/components/Forms";
import JsonLd from "@/components/JsonLd";
import { itemListJsonLd, websiteJsonLd } from "@/lib/jsonld";
import { FEATURED_PRICE_LABEL, SITE_URL } from "@/lib/util";

export const revalidate = 300;

export default async function Home() {
  const [entries, featured, prompts] = await Promise.all([getEntries(), activeSponsor("featured"), getPromptStats()]);
  const picks = CATEGORIES.map((c) => entries.find((e) => e.categories[0] === c.slug && e.pick) || entries.find((e) => e.categories.includes(c.slug))).filter(Boolean) as typeof entries;
  const featuredEntry = featured?.entry_slug ? entries.find((e) => e.slug === featured.entry_slug) : undefined;
  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <JsonLd data={itemListJsonLd(picks.map((t) => ({ name: t.name, url: `${SITE_URL}/tools/${t.slug}` })))} />
      <section className="hero">
        <h1>What do you want AI to help with?</h1>
        <p>Pick a task. We'll show you the easiest AI tool for it, how to start in 5 minutes, and whether the free plan is enough.</p>
        <p style={{ fontSize: 19, fontWeight: 700, margin: "14px 0 0" }}><Link href="/world-record">🌍 We are attempting a record for the largest prompt collection (not yet certified)</Link> &mdash; {prompts.categoryCount.toLocaleString("en-IN")} categories, {prompts.totalCount.toLocaleString("en-IN")} prompts so far.</p>
        <div className="stats" aria-label="Prompt library size">
          <div className="stat"><b>{prompts.categoryCount.toLocaleString("en-IN")}</b><span>categories</span></div>
          <div className="stat"><b>{prompts.totalCount.toLocaleString("en-IN")}</b><span>prompts in total</span></div>
          <div className="stat"><b>{prompts.freeCount.toLocaleString("en-IN")}</b><span>free to copy now</span></div>
          <div className="stat"><b>₹999</b><span>per 1,000-prompt pack</span></div>
        </div>
        <nav className="tasks" aria-label="Tasks">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}`} className="task"><span className="e" aria-hidden>{c.emoji}</span><b>{c.label}</b><small>{c.blurb}</small></Link>
          ))}
          <Link href="/learn" className="task"><span className="e" aria-hidden>💡</span><b>New to AI?</b><small>Start with our 5-minute beginner guides.</small></Link>
          <Link href="/prompts" className="task"><span className="e" aria-hidden>✍️</span><b>Copy-ready prompts</b><small>{prompts.freeCount.toLocaleString("en-IN")} free prompts that work in any AI. Copy, paste, done.</small></Link>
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
