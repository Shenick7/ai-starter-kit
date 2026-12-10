import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { hubCollectionJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";
import { collectionBySlug } from "@/lib/seo-collections";
import { collectionsHubDescription, collectionsHubTitle, ogAlt, OG_IMAGE, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";
import { getLiveCategoryCount, listBrowseGroups } from "@/lib/prompt-store";
import { getPublishedCollections } from "@/lib/seo-queries";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const title = collectionsHubTitle();
  const description = collectionsHubDescription(counts);
  const image = { ...OG_IMAGE, alt: ogAlt(counts, liveCategories) };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/collections" },
    openGraph: { title: "AI Prompt Collections by Use Case", description, url: `${SITE_URL}/collections`, images: [image] },
    twitter: { card: "summary_large_image", title: "AI Prompt Collections by Use Case", description, images: [image.url] },
  };
}

export default async function CollectionsPage() {
  const [counts, published, groups] = await Promise.all([
    getSeoStats().then(seoCounts),
    getPublishedCollections(),
    listBrowseGroups(),
  ]);
  const description = collectionsHubDescription(counts);
  const items = published.flatMap((p) => {
    const def = collectionBySlug(p.slug);
    return def ? [{ name: def.h1, url: `${SITE_URL}/collections/${p.slug}` }] : [];
  });
  return (
    <div>
      <JsonLd data={hubCollectionJsonLd({
        url: `${SITE_URL}/collections`,
        name: "AI prompt collections by use case",
        description,
        crumbs: [
          { name: "Home", url: SITE_URL },
          { name: "Collections", url: `${SITE_URL}/collections` },
        ],
        items,
      })} />
      <p className="crumbs"><Link href="/">Home</Link> / Collections</p>
      <div className="prose">
        <h1>AI prompt collections by use case</h1>
        <p className="muted" style={{ fontSize: 19 }}>
          Curated sets of categories already on this site: students, business, marketing, coding, resumes, writing and more. Each category has 25 free prompts you can copy into ChatGPT, Claude or Gemini. No sign-up.
        </p>
      </div>
      <div className="grid">
        {published.map((p) => {
          const def = collectionBySlug(p.slug);
          if (!def) return null;
          return (
            <article key={p.slug} className="card">
              <Link href={`/collections/${p.slug}`} className="card-link">
                <h3>{def.h1}</h3>
                <p>{def.descPhrase}</p>
                <small className="muted">{p.categories.length} categories →</small>
              </Link>
            </article>
          );
        })}
      </div>
      {groups.length > 0 && (
        <>
          <h2 className="sec">Browse by group</h2>
          <p className="row">
            {groups.map((g) => (
              <Link key={g.slug} href={`/prompts/groups/${g.slug}`}>{g.emoji} {g.name}</Link>
            ))}
          </p>
        </>
      )}
    </div>
  );
}
