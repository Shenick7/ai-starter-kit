import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { popularCategoriesJsonLd } from "@/lib/jsonld";
import { PRIORITY_SLUGS } from "@/lib/priority-categories";
import { getPopularCategoryCards } from "@/lib/seo-queries";
import { formatExact, OG_IMAGE } from "@/lib/seo-counts";
import { SITE_URL } from "@/lib/util";
import { ogBase } from "@/lib/og-defaults";

export const revalidate = 86400;

const URL = `${SITE_URL}/prompts/popular`;

export async function generateMetadata(): Promise<Metadata> {
  const cards = await getPopularCategoryCards(PRIORITY_SLUGS);
  const n = formatExact(cards.length);
  const title = cards.length ? `Popular AI Prompt Categories: ${n} Free Topics` : "Popular AI Prompt Categories";
  const description = cards.length
    ? `${n} popular AI prompt categories, from cooking and exams to jobs and travel. Every prompt is free to copy into ChatGPT, Claude or Gemini.`
    : "Popular AI prompt categories with free prompts to copy into ChatGPT, Claude or Gemini.";
  return {
    title: { absolute: `${title} | AI Starter Kit` },
    description,
    alternates: { canonical: "/prompts/popular" },
    openGraph: { ...ogBase(OG_IMAGE), title, description, url: URL },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PopularCategoriesPage() {
  const cards = await getPopularCategoryCards(PRIORITY_SLUGS);
  const groups = new Map<string, typeof cards>();
  for (const c of cards) {
    const key = c.groupName || "More";
    const list = groups.get(key);
    if (list) list.push(c);
    else groups.set(key, [c]);
  }
  const ordered = [...groups.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  const crumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Prompts", url: `${SITE_URL}/prompts` },
    { name: "Popular categories", url: URL },
  ];
  return (
    <div>
      <JsonLd
        data={popularCategoriesJsonLd({
          url: URL,
          name: "Popular AI prompt categories",
          description: "Popular AI prompt categories with free prompts to copy into any AI chat.",
          crumbs,
          items: cards.map((c) => ({ name: `${c.name} AI prompts`, url: `${SITE_URL}/prompts/${c.slug}` })),
        })}
      />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link> / Popular categories</p>
      <div className="prose">
        <h1>Popular AI prompt categories</h1>
        {cards.length > 0 ? (
          <p>
            {formatExact(cards.length)} categories we picked because their prompts cover many different tasks instead of repeating one idea. Every prompt is free to copy into ChatGPT, Claude or Gemini. No sign-up.
          </p>
        ) : (
          <p>The popular categories are loading. Try again in a minute, or <Link href="/prompts">browse every category</Link>.</p>
        )}
      </div>
      {ordered.map(([group, list]) => (
        <section key={group}>
          <h2 className="sec">{group}</h2>
          <div className="grid">
            {list.map((c) => (
              <article key={c.slug} className="card">
                <Link href={`/prompts/${c.slug}`} className="card-link">
                  <h3><span aria-hidden="true">{c.emoji} </span>{c.name}</h3>
                  {c.blurb ? <p>{c.blurb}</p> : null}
                  <small className="muted">{formatExact(c.promptCount)} prompts · free</small>
                </Link>
              </article>
            ))}
          </div>
        </section>
      ))}
      <p><Link href="/prompts">Browse all categories →</Link></p>
    </div>
  );
}
