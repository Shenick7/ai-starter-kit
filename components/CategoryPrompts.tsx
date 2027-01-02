import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getBrowseCategory, getLiveCategoryCount, listCategoryPrompts } from "@/lib/prompt-store";
import JsonLd from "@/components/JsonLd";
import LastUpdated from "@/components/LastUpdated";
import { categoryCollectionJsonLd, faqJsonLd } from "@/lib/jsonld";
import { SITE_NAME, SITE_URL } from "@/lib/util";
import PromptCard from "@/components/PromptCard";
import FaqBlock from "@/components/Faq";
import { buildCategoryFaqs } from "@/lib/category-faq";
import PromptPager from "@/components/PromptPager";
import { SignupForm } from "@/components/Forms";
import { categoryDescription, categoryOgTitle, categoryTitle, formatExact, ogAlt, OG_IMAGE, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";
import { categoryStatus } from "@/lib/seo-http";
import { isCategoryIndexable, needsOpeningShareCheck } from "@/lib/seo-index-gate";
import { collectionsForCategory } from "@/lib/seo-collections";
import { guidesForCategory } from "@/lib/category-guides";
import { getCategoryOpeningShare, getPopularCategoryCards, getRelatedCategories } from "@/lib/seo-queries";
import { PRIORITY_CATEGORIES, PRIORITY_SLUGS, isPriorityCategory, priorityCategory } from "@/lib/priority-categories";
import { buildPriorityContent } from "@/lib/priority-content";
import { PriorityFooter, PriorityIntro } from "@/components/PriorityCategoryContent";
import { PROMPT_PAGE_SIZE, categoryPromptHref, parsePromptPage, visiblePageCount } from "@/lib/prompt-paging";
import { isDbUnavailable } from "@/lib/db-unavailable";
import DatabaseUnavailable from "@/components/DatabaseUnavailable";

const CATEGORY_NOTES: Record<string, string> = {
  legal: "These are starting drafts for everyday letters and documents, not legal advice. For anything important, check with a lawyer.",
  health: "These prompts give general information only, not medical advice. Always check with a doctor for health decisions.",
};

const loadCategory = cache((slug: string) => getBrowseCategory(slug));

async function load(category: string) {
  if (categoryStatus(category, true) === 404) return null;
  const c = await loadCategory(category);
  if (!c || categoryStatus(category, true) === 404) return null;
  return c;
}

export async function categoryMetadata(category: string, page: number): Promise<Metadata> {
  const c = await load(category);
  if (!c) notFound();
  const [stats, liveCategories, share] = await Promise.all([
    getSeoStats(),
    getLiveCategoryCount(),
    page === 1 && needsOpeningShareCheck(c.slug) ? getCategoryOpeningShare(c.slug) : Promise.resolve(null),
  ]);
  const counts = seoCounts(stats);
  // Catalog pages index on prompt count. Hand-checked template pages still
  // need the opening-share sample. Other template pages stay noindex.
  const indexable = page === 1 && isCategoryIndexable(c.slug, c.promptCount, share);
  const title = page > 1 ? `${c.name} AI prompts — page ${page}` : categoryTitle(c.name);
  const description = categoryDescription({ name: c.name, promptCount: c.promptCount, blurb: c.blurb, cats: counts.cats });
  const ogTitle = page > 1 ? title : categoryOgTitle(c.name);
  const image = { ...OG_IMAGE, alt: ogAlt(counts, liveCategories) };
  const canonical = categoryPromptHref(c.slug, page);
  return {
    title: page > 1 ? title : { absolute: title },
    description,
    alternates: { canonical },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: { type: "website", siteName: SITE_NAME, title: ogTitle, description, url: `${SITE_URL}${canonical}`, images: [image] },
    twitter: { card: "summary_large_image", title: ogTitle, description, images: [image.url] },
  };
}

export function parsedCategoryPage(raw: string | undefined): number | null {
  return parsePromptPage(raw);
}

export default async function CategoryPrompts({ category, page }: { category: string; page: number }) {
  let c;
  try {
    c = await load(category);
  } catch (e) {
    if (isDbUnavailable(e)) return <DatabaseUnavailable />;
    throw e;
  }
  if (!c) notFound();
  if (!Number.isInteger(page) || page < 1) notFound();
  const counts = seoCounts(await getSeoStats());
  const [result, related] = await Promise.all([
    listCategoryPrompts(c.slug, page),
    c.groupSlug ? getRelatedCategories(c.groupSlug, c.slug) : Promise.resolve([]),
  ]);
  if (page > 1 && !result.failed && result.prompts.length === 0) notFound();
  const pageCount = visiblePageCount({
    promptCount: c.promptCount,
    page,
    promptsOnPage: result.prompts.length,
    hasNext: Boolean(result.nextCursor),
  });
  if (!result.failed && page > pageCount) notFound();
  const collections = collectionsForCategory(c.slug);
  const guides = page === 1 ? guidesForCategory(c.slug) : [];
  const priority = page === 1 && isPriorityCategory(c.slug) && !result.failed
    ? buildPriorityContent({ name: c.name, groupName: c.groupName ?? null, blurb: c.blurb ?? "", promptCount: c.promptCount, freeCount: c.promptCount, prompts: result.prompts })
    : null;
  const categoryFaqs = page === 1 && !priority && !result.failed && result.prompts.length > 0
    ? buildCategoryFaqs({ slug: c.slug, name: c.name, groupName: c.groupName ?? null, promptCount: c.promptCount, prompts: result.prompts })
    : [];
  const priorityRelated = priority
    ? await (async () => {
        const mine = priorityCategory(c.slug);
        const wanted = PRIORITY_CATEGORIES.filter((p) => p.group === mine?.group && p.slug !== c.slug).slice(0, 6).map((p) => p.slug);
        const cards = await getPopularCategoryCards(PRIORITY_SLUGS);
        const by = new Map(cards.map((x) => [x.slug, x]));
        return wanted.flatMap((slug) => { const card = by.get(slug); return card ? [card] : []; });
      })()
    : [];
  const canonical = `${SITE_URL}${categoryPromptHref(c.slug, page)}`;
  const description = categoryDescription({ name: c.name, promptCount: c.promptCount, blurb: c.blurb, cats: counts.cats });
  const crumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Prompts", url: `${SITE_URL}/prompts` },
    ...(c.groupName && c.groupSlug ? [{ name: c.groupName, url: `${SITE_URL}/prompts/groups/${c.groupSlug}` }] : []),
    { name: c.name, url: `${SITE_URL}/prompts/${c.slug}` },
  ];
  const shown = result.failed ? 0 : result.prompts.length;
  const from = shown === 0 ? 0 : (page - 1) * PROMPT_PAGE_SIZE + 1;
  const to = shown === 0 ? 0 : from + shown - 1;
  return (
    <div>
      <JsonLd data={categoryCollectionJsonLd({ url: canonical, name: `${c.name} AI prompts`, description, crumbs, items: result.failed ? [] : result.prompts.map((p) => p.title), dateModified: counts.updatedAt })} />
      {priority && priority.faqs.length > 0 ? <JsonLd data={faqJsonLd(priority.faqs)} /> : null}
      <p className="crumbs">
        <Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link>
        {c.groupName && c.groupSlug ? <> / <Link href={`/prompts/groups/${c.groupSlug}`}>{c.groupName}</Link></> : null}
        {" / "}{page > 1 ? <Link href={`/prompts/${c.slug}`}>{c.name}</Link> : c.name}
        {page > 1 ? ` / Page ${page}` : null}
      </p>
      <div className="prose">
        <h1><span aria-hidden="true">{c.emoji} </span>{c.name} AI prompts{page > 1 ? ` — page ${page}` : ""}</h1>
        {c.blurb ? <p className="muted" style={{ fontSize: 19 }}>{c.blurb}</p> : null}
        {c.groupName ? (
          <p>
            {counts.ok ? `As of ${counts.asOf}, ${c.name} is one of ${counts.exact.cats} categories` : `${c.name} is one of ${counts.cats} categories`} in the AI Starter Kit prompt library, filed under {c.groupName}. This category has {formatExact(c.promptCount)} prompts, and every one of them is free to read and copy.
          </p>
        ) : (
          <p>This category has {formatExact(c.promptCount)} prompts, and every one of them is free to read and copy.</p>
        )}
        <p>
          These prompts work in ChatGPT, Claude, Gemini, Grok and other AI tools. Copy one, or open it in the tool with one click, and replace the [bracketed] parts with your own details. No sign-up.
        </p>
        {shown > 0 ? <p className="muted">Showing {formatExact(from)}–{formatExact(to)} of {formatExact(c.promptCount)}. 100% free.</p> : null}
        <LastUpdated at={counts.updatedAt} />
        {CATEGORY_NOTES[c.slug] && <p className="note ok">{CATEGORY_NOTES[c.slug]}</p>}
        <p>
          <a className="btn" href={`/api/prompts/${c.slug}/pdf`} download={`aikitstart-${c.slug}-prompts.pdf`}>Download All Prompts (PDF)</a>
        </p>
        <p className="muted">Every prompt in this category, as a branded PDF. Free to share under <Link href="/open-source">CC BY 4.0</Link> if you credit aikitstart.com.</p>
      </div>
      {priority ? <PriorityIntro name={c.name} content={priority} /> : null}
      {priority && shown > 0 ? <h2 className="sec">All {shown} {c.name.toLowerCase()} prompts on this page</h2> : null}
      {result.failed ? (
        <p className="note err">These prompts are taking too long to load. Please try again.</p>
      ) : (
        <div className="grid">
          {result.prompts.map((p) => (
            <PromptCard key={p.id} prompt={p} />
          ))}
        </div>
      )}
      <PromptPager slug={c.slug} page={page} pageCount={pageCount} />
      <section className="signup"><h2>Get one AI trick a week</h2><p>5 minutes, every week. Free.</p><SignupForm source={`category:${c.slug}`} /></section>
      {related.length > 0 && (
        <>
          <h2 className="sec">More from {c.groupName}</h2>
          <div className="grid">
            {related.map((r) => (
              <article key={r.slug} className="card">
                <Link href={`/prompts/${r.slug}`} className="card-link">
                  <h3><span aria-hidden="true">{r.emoji} </span>{r.name}</h3>
                  <small className="muted">Free to copy</small>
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
      {guides.length > 0 && (
        <p className="row">
          Guides: {guides.map((g, i) => (
            <span key={g.slug}>{i > 0 ? " · " : ""}<Link href={`/learn/${g.slug}`}>{g.title}</Link></span>
          ))}
        </p>
      )}
      {priority ? <PriorityFooter name={c.name} content={priority} related={priorityRelated} /> : categoryFaqs.length > 0 ? <FaqBlock faqs={categoryFaqs} /> : null}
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
