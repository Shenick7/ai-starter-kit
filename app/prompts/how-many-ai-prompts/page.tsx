import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { breadcrumbNode, datasetNode } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";
import { getLiveCategoryCount } from "@/lib/prompt-store";
import { categoryFigure, howManyDescription, howManyTitle, ogAlt, OG_IMAGE, promptsInCategories, seoCounts } from "@/lib/seo-counts";
import { PROMPT_DEFINITION } from "@/lib/seo-copy";
import { getSeoStats } from "@/lib/seo-stats";
import LastUpdated from "@/components/LastUpdated";

export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const title = howManyTitle(counts);
  const description = howManyDescription(counts, liveCategories);
  const image = { ...OG_IMAGE, alt: ogAlt(counts, liveCategories) };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/prompts/how-many-ai-prompts" },
    openGraph: { title, description, url: `${SITE_URL}/prompts/how-many-ai-prompts`, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function HowManyPage() {
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const total = counts.ok ? counts.exact.total : counts.total;
  const cats = categoryFigure(counts, liveCategories);
  const description = howManyDescription(counts, liveCategories);
  const crumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Prompts", url: `${SITE_URL}/prompts` },
    { name: "How many AI prompts", url: `${SITE_URL}/prompts/how-many-ai-prompts` },
  ];
  return (
    <article className="prose">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@graph": [
          datasetNode({
            id: `${SITE_URL}/prompts/how-many-ai-prompts#dataset`,
            name: "AI Starter Kit prompt library",
            description: `One of the world's largest free AI prompt libraries, by our count. ${promptsInCategories(counts, liveCategories, { ai: true })}. The entire library is free to read and copy. Counted live from the site database.`,
            url: `${SITE_URL}/prompts/how-many-ai-prompts`,
            cats: counts.floored.cats,
            total: counts.floored.total,
            free: counts.floored.total,
          }),
          breadcrumbNode(crumbs),
        ],
      }} />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link> / How many AI prompts</p>
      <h1>How many AI prompts are on AI Starter Kit?</h1>
      <p className="muted" style={{ fontSize: 19 }}>{description}</p>
      <p>This is one of the world&apos;s largest free AI prompt libraries, by our count. <Link href="/largest-ai-prompt-library">See the live counts →</Link></p>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{cats.value}</b><span>categories{cats.completeNote}</span></div>
        <div className="stat"><b>{total}</b><span>prompts in total</span></div>
        <div className="stat"><b>100%</b><span>free to copy</span></div>
        <div className="stat"><b>No</b><span>sign-up needed</span></div>
      </div>
      {counts.ok ? <p>As of {counts.asOf}. Every counted prompt is free to read and copy. The totals are counted live from the site database.</p> : null}
      <LastUpdated at={counts.updatedAt} />
      <h2>What counts as one prompt</h2>
      <p>{PROMPT_DEFINITION}</p>
      <p>
        <Link href="/largest-ai-prompt-library/methodology">How the count works →</Link>
      </p>
      <p>
        <Link href="/prompts">Browse the library →</Link>
      </p>
    </article>
  );
}
