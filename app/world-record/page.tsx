import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { faqJsonLd, worldRecordJsonLd } from "@/lib/jsonld";
import { SITE_NAME, SITE_URL } from "@/lib/util";
import { categoryFigure, ogAlt, OG_IMAGE, seoCounts, worldRecordDescription, worldRecordH1, worldRecordTitle } from "@/lib/seo-counts";
import { worldRecordSections } from "@/lib/seo-copy";
import { getSeoStats } from "@/lib/seo-stats";
import { getLiveCategoryCount } from "@/lib/prompt-store";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const title = worldRecordTitle(counts);
  const description = worldRecordDescription(counts, liveCategories);
  const image = { ...OG_IMAGE, alt: ogAlt(counts, liveCategories) };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/world-record" },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/world-record`,
      type: "website",
      siteName: SITE_NAME,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function WorldRecordPage() {
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const title = worldRecordTitle(counts);
  const description = worldRecordDescription(counts, liveCategories);
  const sections = worldRecordSections(counts, liveCategories);
  const cats = categoryFigure(counts, liveCategories);
  return (
    <div>
      <JsonLd
        data={worldRecordJsonLd({
          title,
          description,
          categoryCount: counts.floored.cats,
          totalCount: counts.floored.total,
          freeCount: counts.floored.free,
        })}
      />
      <JsonLd data={faqJsonLd(sections)} />
      <p className="crumbs"><Link href="/">Home</Link> / World record</p>
      <div className="prose">
        <h1>{worldRecordH1(counts)}</h1>
        <p className="muted" style={{ fontSize: 19 }}>No record body has certified this yet.</p>
        <p className="muted" style={{ fontSize: 19 }}>
          AI Starter Kit, run by Shenick Jain, is working towards a record for the largest collection of AI prompts on one website. The prompts are organised by category. In every category, 25 are free to read and copy, and a 1,000-prompt pack costs ₹999.
        </p>
      </div>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{cats.value}</b><span>categories today{cats.completeNote}</span></div>
        <div className="stat"><b>{counts.ok ? counts.exact.total : counts.total}</b><span>prompts in total</span></div>
        <div className="stat"><b>{counts.ok ? counts.exact.free : counts.free}</b><span>free to copy now</span></div>
        <div className="stat"><b>10,000</b><span>categories — the target</span></div>
      </div>
      <div className="prose">
        {counts.ok ? <p>As of {counts.asOf}.</p> : null}
        {sections.map((s) => (
          <div key={s.q}>
            <h2>{s.q}</h2>
            <p>{s.a}</p>
          </div>
        ))}
        <h2>Where the attempt stands</h2>
        <p>
          The library started in November 2026 and grows in waves of new categories. The target is 10,000 categories and 10,250,000 prompts. We plan to propose a record to India Book of Records and Guinness World Records. Neither has accepted or certified anything yet. The numbers above are counted live from our database; the number we would claim is the number left after duplicates are removed.
        </p>
        <h2>What counts as one prompt</h2>
        <p>
          One prompt is one complete instruction for an AI tool: a title and a text, usually 25 to 60 words, with [bracketed] parts to replace with your own details. Each category is planned to hold 1,025 prompts: 25 free on this website and 1,000 in the ₹999 pack.
        </p>
        <h2>Who runs this</h2>
        <p>
          AI Starter Kit is owned and run by <Link href="/about/shenick-jain">Shenick Jain</Link> from Ambur, Tamil Nadu, India.
        </p>
        <p>
          Browse the library: <Link href="/prompts">all prompt categories →</Link> · <Link href="/collections">collections →</Link> · <Link href="/prompts/how-many-ai-prompts">how many prompts →</Link>
        </p>
        <p>
          <Link href="/press">Press and media →</Link>
        </p>
        <p>
          <Link href="/world-record/methodology">How the count works →</Link>
        </p>
      </div>
    </div>
  );
}
