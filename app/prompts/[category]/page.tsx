import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { getBrowseCategory, categoryPreviewPack, getLiveCategoryCount, listCategoryPrompts } from "@/lib/prompt-store";
import JsonLd from "@/components/JsonLd";
import { categoryCollectionJsonLd, faqJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";
import PromptCard from "@/components/PromptCard";
import PackBuyPanel from "@/components/PackBuyPanel";
import { categoryDescription, categoryOgTitle, categoryTitle, formatExact, ogAlt, OG_IMAGE, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";
import { categoryStatus } from "@/lib/seo-http";
import { isCategoryIndexable } from "@/lib/seo-index-gate";
import { collectionsForCategory } from "@/lib/seo-collections";
import { getCategoryOpeningShare, getPopularCategoryCards, getRelatedCategories } from "@/lib/seo-queries";
import { PRIORITY_CATEGORIES, PRIORITY_SLUGS, isPriorityCategory, priorityCategory } from "@/lib/priority-categories";
import { buildPriorityContent } from "@/lib/priority-content";
import { PriorityFooter, PriorityIntro } from "@/components/PriorityCategoryContent";

export const revalidate = 3600;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

const cachedPreviewPack = unstable_cache(
  (category: string) => categoryPreviewPack(category),
  ["prompt-preview-pack-v2"],
  { revalidate: 3600, tags: ["prompt-preview"] },
);

const loadCategory = cache((slug: string) => getBrowseCategory(slug));

const CATEGORY_NOTES: Record<string, string> = {
  legal: "These are starting drafts for everyday letters and documents, not legal advice. For anything important, check with a lawyer.",
  health: "These prompts give general information only, not medical advice. Always check with a doctor for health decisions.",
};

async function load(category: string) {
  if (categoryStatus(category, true) === 404) return null;
  const c = await loadCategory(category);
  if (!c || categoryStatus(category, true) === 404) return null;
  return c;
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const c = await load(category);
  if (!c) notFound();
  const [stats, liveCategories, share] = await Promise.all([getSeoStats(), getLiveCategoryCount(), getCategoryOpeningShare(c.slug)]);
  const counts = seoCounts(stats);
  const indexable = isCategoryIndexable(c.freeCount, share);
  const title = categoryTitle(c.name);
  const description = categoryDescription({ name: c.name, promptCount: c.promptCount, blurb: c.blurb, cats: counts.cats });
  const ogTitle = categoryOgTitle(c.name);
  const image = { ...OG_IMAGE, alt: ogAlt(counts, liveCategories) };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/prompts/${c.slug}` },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: { title: ogTitle, description, url: `${SITE_URL}/prompts/${c.slug}`, images: [image] },
    twitter: { card: "summary_large_image", title: ogTitle, description, images: [image.url] },
  };
}

export default async function PromptCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const c = await load(category);
  if (!c) notFound();
  const counts = seoCounts(await getSeoStats());
  const [page, preview, related] = await Promise.all([
    listCategoryPrompts(c.slug, null),
    cachedPreviewPack(c.slug),
    c.groupSlug ? getRelatedCategories(c.groupSlug, c.slug) : Promise.resolve([]),
  ]);
  const previewTitles = preview.titles;
  const previewSamples = preview.samples;
  const collections = collectionsForCategory(c.slug);
  const priority = isPriorityCategory(c.slug) && !page.failed
    ? buildPriorityContent({ name: c.name, groupName: c.groupName ?? null, blurb: c.blurb ?? "", promptCount: c.promptCount, freeCount: c.freeCount, prompts: page.prompts })
    : null;
  const priorityRelated = priority
    ? await (async () => {
        const mine = priorityCategory(c.slug);
        const wanted = PRIORITY_CATEGORIES.filter((p) => p.group === mine?.group && p.slug !== c.slug).slice(0, 6).map((p) => p.slug);
        const cards = await getPopularCategoryCards(PRIORITY_SLUGS);
        const by = new Map(cards.map((x) => [x.slug, x]));
        return wanted.flatMap((slug) => { const card = by.get(slug); return card ? [card] : []; });
      })()
    : [];
  const canonical = `${SITE_URL}/prompts/${c.slug}`;
  const description = categoryDescription({ name: c.name, promptCount: c.promptCount, blurb: c.blurb, cats: counts.cats });
  const crumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Prompts", url: `${SITE_URL}/prompts` },
    ...(c.groupName && c.groupSlug ? [{ name: c.groupName, url: `${SITE_URL}/prompts/groups/${c.groupSlug}` }] : []),
    { name: c.name, url: canonical },
  ];
  return (
    <div>
      <JsonLd data={categoryCollectionJsonLd({ url: canonical, name: `${c.name} AI prompts`, description, crumbs, items: page.failed ? [] : page.prompts.map((p) => p.title) })} />
      {priority ? <JsonLd data={faqJsonLd(priority.faqs)} /> : null}
      <p className="crumbs">
        <Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link>
        {c.groupName && c.groupSlug ? <> / <Link href={`/prompts/groups/${c.groupSlug}`}>{c.groupName}</Link></> : null}
        {" / "}{c.name}
      </p>
      <div className="prose">
        <h1><span aria-hidden="true">{c.emoji} </span>{c.name} AI prompts</h1>
        {c.blurb ? <p className="muted" style={{ fontSize: 19 }}>{c.blurb}</p> : null}
        {c.groupName ? (
          <p>
            {counts.ok ? `As of ${counts.asOf}, ${c.name} is one of ${counts.exact.cats} categories` : `${c.name} is one of ${counts.cats} categories`} in the {c.groupName} group of the AI Starter Kit prompt library. This category has {formatExact(c.promptCount)} prompts: the {formatExact(c.freeCount)} below are free, the rest are in a 1,000-prompt pack for ₹999.
          </p>
        ) : null}
        <p>
          These prompts work in any AI — ChatGPT, Claude, Gemini and others. Copy one, paste it into your favourite AI tool, and replace the [bracketed] parts with your own details.
        </p>
        <p>
          The {formatExact(c.freeCount)} prompts below are free. Want the full {c.name.toLowerCase()} pack? It is ₹999 — see below.
        </p>
        {CATEGORY_NOTES[c.slug] && <p className="note ok">{CATEGORY_NOTES[c.slug]}</p>}
      </div>
      {priority ? <PriorityIntro name={c.name} content={priority} /> : null}
      <div className="chips" aria-label="Prompt filter">
        <span className="chip on" aria-current="true">Free</span>
      </div>
      {page.failed ? (
        <p className="note err">These prompts are taking too long to load. Please try again.</p>
      ) : (
        <div className="grid">
          {page.prompts.map((p) => (
            <PromptCard key={p.id} prompt={p} />
          ))}
        </div>
      )}
      {page.nextCursor ? <p><Link href={`/prompts/${c.slug}/more`}>More free prompts →</Link></p> : null}
      {related.length > 0 && (
        <>
          <h2 className="sec">More from {c.groupName}</h2>
          <div className="grid">
            {related.map((r) => (
              <article key={r.slug} className="card">
                <Link href={`/prompts/${r.slug}`} className="card-link">
                  <h3><span aria-hidden="true">{r.emoji} </span>{r.name}</h3>
                  <small className="muted">25 free prompts</small>
                </Link>
              </article>
            ))}
          </div>
        </>
      )}
      {collections.length > 0 && (
        <p className="row">
          Collections: {collections.map((col, i) => (
            <span key={col.slug}>{i > 0 ? " · " : ""}<Link href={`/collections/${col.slug}`}>{col.h1}</Link></span>
          ))}
        </p>
      )}
      {priority ? <PriorityFooter name={c.name} content={priority} related={priorityRelated} /> : null}
      <PackBuyPanel label={c.name} previewTitles={previewTitles} previewSamples={previewSamples} />
      <div className="prose">
        {related.length === 0 ? <h2>{c.groupName ? `More from ${c.groupName}` : "More prompts"}</h2> : null}
        <p>
          {c.groupSlug ? <><Link href={`/prompts/groups/${c.groupSlug}`}>Browse {c.groupName} →</Link> · </> : null}
          <Link href="/prompts">Browse categories →</Link> · <Link href="/prompts/generator">Make your own prompt →</Link>
        </p>
      </div>
    </div>
  );
}
