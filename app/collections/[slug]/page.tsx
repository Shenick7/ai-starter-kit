import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import JsonLd from "@/components/JsonLd";
import PromptCard from "@/components/PromptCard";
import { hubCollectionJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";
import { categoryPreviewSamples, getLiveCategoryCount } from "@/lib/prompt-store";
import { collectionBySlug } from "@/lib/seo-collections";
import { collectionDescription, collectionTitle, floorFreeTotal, formatExact, isGenericBlurb, ogAlt, OG_IMAGE, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";
import { getPublishedCollections } from "@/lib/seo-queries";

export const revalidate = 604800;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

const cachedSamples = unstable_cache(
  (slug: string) => categoryPreviewSamples(slug, 3),
  ["seo-collection-samples-v1"],
  { revalidate: 604800 },
);

async function load(slug: string) {
  const def = collectionBySlug(slug);
  if (!def) return null;
  const published = await getPublishedCollections();
  const mine = published.find((p) => p.slug === slug);
  if (!mine) return null;
  return { def, mine, published };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const loaded = await load(slug);
  if (!loaded) notFound();
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const freeN = floorFreeTotal(loaded.mine.categories.reduce((n, c) => n + Number(c.promptCount), 0));
  const title = collectionTitle(loaded.def.titlePhrase, freeN);
  const description = collectionDescription(loaded.def.descPhrase, loaded.mine.categories.length);
  const image = { ...OG_IMAGE, alt: ogAlt(counts, liveCategories) };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/collections/${loaded.def.slug}` },
    openGraph: { title: `${loaded.def.titlePhrase}: ${formatExact(freeN)}+ Free Prompts`, description, url: `${SITE_URL}/collections/${loaded.def.slug}`, images: [image] },
    twitter: { card: "summary_large_image", title: `${loaded.def.titlePhrase}: ${formatExact(freeN)}+ Free Prompts`, description, images: [image.url] },
  };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const loaded = await load(slug);
  if (!loaded) notFound();
  const { def, mine, published } = loaded;
  const samples = await Promise.all(mine.categories.slice(0, 3).map(async (c) => ({ category: c, prompts: await cachedSamples(c.slug) })));
  const related = published.filter((p) => p.slug !== def.slug).slice(0, 3);
  const url = `${SITE_URL}/collections/${def.slug}`;
  const description = collectionDescription(def.descPhrase, mine.categories.length);
  const crumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Collections", url: `${SITE_URL}/collections` },
    { name: def.h1, url },
  ];
  return (
    <div>
      <JsonLd data={hubCollectionJsonLd({
        url,
        name: def.h1,
        description,
        crumbs,
        items: mine.categories.slice(0, 50).map((c) => ({ name: c.name, url: `${SITE_URL}/prompts/${c.slug}` })),
      })} />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/collections">Collections</Link> / {def.h1}</p>
      <div className="prose">
        <h1>{def.h1}</h1>
        {def.intro.map((p) => <p key={p}>{p}</p>)}
      </div>
      <h2 className="sec">Browse {mine.categories.length} categories</h2>
      <div className="grid">
        {mine.categories.map((c) => (
          <article key={c.slug} className="card">
            <Link href={`/prompts/${c.slug}`} className="card-link">
              <h3><span aria-hidden="true">{c.emoji} </span>{c.name}</h3>
              {!isGenericBlurb(c.blurb) ? <p>{c.blurb}</p> : null}
              <small className="muted">{formatExact(c.promptCount)} prompts · free</small>
            </Link>
          </article>
        ))}
      </div>
      {samples.some((s) => s.prompts.length > 0) && (
        <>
          <h2 className="sec">Prompts you can copy</h2>
          {samples.map((s) => s.prompts.length === 0 ? null : (
            <div key={s.category.slug}>
              <h3 className="sec"><Link href={`/prompts/${s.category.slug}`}>{s.category.emoji} {s.category.name}</Link></h3>
              <div className="grid">
                {s.prompts.map((p, i) => (
                  <PromptCard key={`${s.category.slug}-${i}`} prompt={{ id: `${s.category.slug}-${i}`, title: p.title, category: s.category.slug, text: p.text }} />
                ))}
              </div>
            </div>
          ))}
        </>
      )}
      {related.length > 0 && (
        <>
          <h2 className="sec">Related collections</h2>
          <div className="grid">
            {related.map((p) => {
              const other = collectionBySlug(p.slug);
              if (!other) return null;
              return (
                <article key={p.slug} className="card">
                  <Link href={`/collections/${p.slug}`} className="card-link">
                    <h3>{other.h1}</h3>
                    <p>{other.descPhrase}</p>
                  </Link>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
