import Link from "next/link";
import LinkedText from "@/components/LinkedText";
import { unstable_cache } from "next/cache";
import type { Metadata } from "next";
import { getLiveCategoryCount, listBrowseGroups } from "@/lib/prompt-store";
import JsonLd from "@/components/JsonLd";
import { promptsLibraryJsonLd } from "@/lib/jsonld";
import LastUpdated from "@/components/LastUpdated";
import { SITE_URL } from "@/lib/util";
import CategorySearch from "@/components/CategorySearch";
import { categoryFigure, formatExact, ogAlt, OG_IMAGE, promptsDescription, promptsInCategories, promptsTitle, seoCounts } from "@/lib/seo-counts";
import { promptsFaqs } from "@/lib/seo-copy";
import { getSeoStats } from "@/lib/seo-stats";

export const revalidate = 86400;

const cachedGroups = unstable_cache(() => listBrowseGroups(), ["prompt-groups-v2"], { revalidate: 86400, tags: ["prompt-groups"] });

export async function generateMetadata(): Promise<Metadata> {
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const title = promptsTitle(counts);
  const description = promptsDescription(counts);
  const image = { ...OG_IMAGE, alt: ogAlt(counts, liveCategories) };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/prompts" },
    openGraph: { url: `${SITE_URL}/prompts`, title: promptsTitle(counts), description, images: [image] },
    twitter: { card: "summary_large_image", title: promptsTitle(counts), description, images: [image.url] },
  };
}

export default async function PromptsPage() {
  const [stats, liveCategories, groups] = await Promise.all([getSeoStats(), getLiveCategoryCount(), cachedGroups()]);
  const counts = seoCounts(stats);
  const faqs = promptsFaqs(counts, liveCategories);
  const cats = categoryFigure(counts, liveCategories);
  const description = promptsDescription(counts);
  return (
    <div>
      <JsonLd data={promptsLibraryJsonLd({
        description,
        faqs,
        cats: counts.floored.cats,
        total: counts.floored.total,
        free: counts.floored.total,
        datasetDescription: `One of the world's largest free AI prompt libraries, by our count. ${promptsInCategories(counts, liveCategories, { ai: true })}. The entire library is free to read and copy. Counted live from the site database.`,
        dateModified: counts.updatedAt,
        items: groups.map((g) => ({ name: `${g.name} AI prompts`, url: `${SITE_URL}/prompts/groups/${g.slug}` })),
      })} />
      <p className="crumbs"><Link href="/">Home</Link> / Prompts</p>
      <div className="prose">
        <p className="claim-line">By our count · 100% Free</p>
        <h1>One of the World&apos;s Largest Free AI Prompt Libraries</h1>
        <p className="muted" style={{ fontSize: 19 }}>
          {promptsInCategories(counts, liveCategories, { exact: true })}, all free. Copy a prompt or open it in ChatGPT, Claude, Gemini or Grok, then replace the [bracketed] parts with your own details.
        </p>
      </div>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{cats.value}</b><span>categories{cats.completeNote}{counts.ok ? ` as of ${counts.asOf}` : ""}</span></div>
        <div className="stat"><b>{counts.ok ? counts.exact.total : counts.total}</b><span>prompts in total</span></div>
        <div className="stat"><b>100%</b><span>free to copy</span></div>
        <div className="stat"><b>No</b><span>sign-up needed</span></div>
      </div>
      <LastUpdated at={counts.updatedAt} />
      <CategorySearch query="" />
      <div className="group-row" role="tablist" aria-label="Category groups">
        <Link href="/prompts" className="chip on">All groups</Link>
        {groups.map((g) => (
          <Link key={g.slug} href={`/prompts/groups/${g.slug}`} className="chip" role="tab">
            {g.emoji} {g.name}
          </Link>
        ))}
      </div>
      <h2 className="sec">Browse by group</h2>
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
        <article className="card featured">
          <Link href="/prompts/generator" className="card-link">
            <h3>Make your own prompt →</h3>
            <p>Pick a role and say what you want. The generator builds a ready-to-copy prompt for you — free, no sign-up.</p>
          </Link>
        </article>
      </div>
      <div className="prose">
        <h2>How to use these prompts</h2>
        <ul>
          <li><b>Copy</b> a prompt with the button under it.</li>
          <li><b>Paste</b> it into your favourite AI tool.</li>
          <li><b>Replace</b> anything in [square brackets] with your own details.</li>
          <li><b>Ask a follow-up</b> if the first answer is not quite right — “make it shorter”, “use Indian examples”, “explain it simply”.</li>
        </ul>
        <p>New to AI? Start with our <Link href="/learn">5-minute beginner guides</Link> first. <Link href="/prompts/how-many-ai-prompts">How many prompts are on this site →</Link></p>
        <p>Building with this library? The prompts are <Link href="/open-source">CC BY 4.0</Link>. That page has the public GitHub repository, the JSON feeds, category PDF downloads, and a read-only MCP server.</p>
        <h2>Questions about this prompt library</h2>
        {faqs.map((f) => (
          <div key={f.q}>
            <h3>{f.q}</h3>
            <p><LinkedText text={f.a} /></p>
          </div>
        ))}
      </div>
    </div>
  );
}
