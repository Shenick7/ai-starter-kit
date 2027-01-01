import Link from "next/link";
import LinkedText from "@/components/LinkedText";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { breadcrumbNode, datasetNode, faqJsonLd, organizationJsonLd, personJsonLd } from "@/lib/jsonld";
import { getLiveCategoryCount, getRetiredCount } from "@/lib/prompt-store";
import { categoryFigure, COUNT_METHOD_PATH, formatExact, LARGEST_PATH, largestDescription, largestH1, largestTitle, ogAlt, OG_IMAGE, promptsInCategories, seoCounts } from "@/lib/seo-counts";
import { largestClaimAnswer, PROMPT_DEFINITION } from "@/lib/seo-copy";
import { getSeoStats } from "@/lib/seo-stats";
import { OWNER_EMAIL, SITE_NAME, SITE_URL } from "@/lib/util";
import { NewsletterSignup } from "@/components/Forms";
import LastUpdated from "@/components/LastUpdated";

export const revalidate = 86400;

const PAGE_URL = `${SITE_URL}${LARGEST_PATH}`;

// Milestones with a source we can check: the git history of this site and
// the created_at of prompts in the database (first prompt of the 10,000th
// complete category: 9 December 2026, 19:09 IST).
const MILESTONES = [
  { date: "10 November 2026", text: "AI Starter Kit goes live as a beginner's guide to AI tools." },
  { date: "14 November 2026", text: "The prompt library launches with 300 prompts." },
  { date: "25 November 2026", text: "The library grows to 12,300 prompts across 12 categories." },
  { date: "9 December 2026", text: "The library passes 10,000 complete categories, with more than 10 million prompts." },
];

export async function generateMetadata(): Promise<Metadata> {
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const title = largestTitle();
  const description = largestDescription(counts, liveCategories);
  const image = { ...OG_IMAGE, alt: ogAlt(counts, liveCategories) };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: LARGEST_PATH },
    openGraph: { title, description, url: PAGE_URL, type: "website", siteName: SITE_NAME, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function LargestPage() {
  const [stats, retired, liveCategories] = await Promise.all([getSeoStats(), getRetiredCount(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const total = counts.ok ? counts.exact.total : counts.total;
  const cats = categoryFigure(counts, liveCategories);
  const exactSpan = promptsInCategories(counts, liveCategories, { exact: true, ai: true });
  const asOf = counts.ok ? ` as of ${counts.asOf}` : "";
  const description = largestDescription(counts, liveCategories);
  const citation = `${SITE_NAME} — one of the world's largest free AI prompt libraries, by its own count. ${exactSpan}${asOf}. ${PAGE_URL}`;

  const faqs = [
    {
      q: "How many prompts does AI Starter Kit have?",
      a: `${exactSpan}${asOf}. The entire library is free to read and copy. The count is read live from our database.`,
    },
    {
      q: "Is AI Starter Kit the largest AI prompt collection?",
      a: largestClaimAnswer(counts, liveCategories),
    },
    {
      q: "How are duplicates excluded from the count?",
      a: `Every prompt gets an exact-text hash and a skeleton hash, which ignores the words inside [bracketed] slots and numbers. Prompts that repeat another prompt, or differ only by a swapped topic word, are retired and not counted.${counts.ok && retired != null && retired > 0 ? ` ${formatExact(retired)} prompts have been retired so far.` : ""} A near-duplicate check (MinHash and LSH) also rejects very similar new prompts at ingest.`,
    },
    {
      q: "What counts as a category?",
      a: "A category is counted once it is complete: 1,025 prompts. Every prompt in a counted category is free to read and copy. Categories that are still filling up are not in the category count.",
    },
    {
      q: "How can I cite AI Starter Kit?",
      a: `Use: "${citation}"`,
    },
  ];

  const crumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Live counts", url: PAGE_URL },
  ];

  return (
    <article className="prose">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            personJsonLd(),
            organizationJsonLd(description),
            {
              "@type": "WebPage",
              "@id": `${PAGE_URL}#webpage`,
              url: PAGE_URL,
              name: largestH1(),
              description,
              isPartOf: { "@id": `${SITE_URL}/#website` },
              about: { "@id": `${PAGE_URL}#dataset` },
            },
            datasetNode({
              id: `${PAGE_URL}#dataset`,
              name: largestH1(),
              description: `${description} Counted live from the site database after duplicate checks.`,
              url: `${SITE_URL}/prompts`,
              cats: counts.floored.cats,
              total: counts.floored.total,
              free: counts.floored.total,
            }),
            breadcrumbNode(crumbs, `${PAGE_URL}#crumbs`),
          ],
        }}
      />
      <JsonLd data={faqJsonLd(faqs)} />

      <p className="crumbs"><Link href="/">Home</Link> / Live counts</p>
      <p className="claim-line">By our count · 100% Free</p>
      <h1>{largestH1()}</h1>
      <p className="muted" style={{ fontSize: 19 }}>
        {promptsInCategories(counts, liveCategories, { ai: true })}, on one website. That is more than any other prompt site in <Link href={COUNT_METHOD_PATH}>our comparison</Link>.
      </p>

      <NewsletterSignup source="world-record" headingId="counts-newsletter" />

      <div className="stats" aria-label="Live prompt library size">
        <div className="stat"><b>{total}</b><span>prompts in total</span></div>
        <div className="stat"><b>{cats.value}</b><span>categories{cats.completeNote}</span></div>
        <div className="stat"><b>100%</b><span>free to copy</span></div>
        <div className="stat"><b>No</b><span>sign-up needed</span></div>
      </div>
      {counts.ok ? <p className="muted">Live counts, as of {counts.asOf}. Other sites&apos; figures are their own published claims; no outside body has checked our count yet.</p> : null}
      <LastUpdated at={counts.updatedAt} />

      <h2>How we count</h2>
      <p>{PROMPT_DEFINITION}</p>
      <ul>
        <li><b>One prompt, counted once.</b> A prompt is one non-retired row in the prompt database.</li>
        <li><b>Exact duplicates are out.</b> Prompt text is normalised (lowercased, extra spaces collapsed, punctuation and emoji removed) and hashed with SHA-256. Two prompts with the same hash are the same prompt.</li>
        <li><b>Topic-swap duplicates are out.</b> A skeleton hash replaces the words inside [bracketed] slots with [] and digits with #. Prompts that differ only by a swapped topic word or a number share a skeleton and are retired.</li>
        <li><b>Near-duplicates are rejected at ingest</b> by a MinHash and LSH similarity check.</li>
        <li><b>Only complete categories count.</b> A category is counted when it has 1,025 prompts. Every one of those prompts is free to read and copy.</li>
      </ul>
      {counts.ok && retired != null && retired > 0 ? (
        <p>{formatExact(retired)} prompts have been retired by these checks and are not in the totals above.</p>
      ) : null}
      <p>
        Full details: <Link href={COUNT_METHOD_PATH}>how the count works →</Link>
      </p>

      <h2>Milestones</h2>
      <ul>
        {MILESTONES.map((m) => (
          <li key={m.date}><b>{m.date}:</b> {m.text}</li>
        ))}
      </ul>

      <h2>Cite us</h2>
      <div className="box">
        <p style={{ marginTop: 0 }}>Writing about AI prompt collections? You&apos;re welcome to cite us:</p>
        <p className="prompt">{citation}</p>
        <p style={{ marginBottom: 0 }}>
          Link: <a href={PAGE_URL}>{PAGE_URL}</a>
        </p>
      </div>

      <h2>Questions</h2>
      {faqs.map((f) => (
        <div key={f.q}>
          <h3>{f.q}</h3>
          <p><LinkedText text={f.a} /></p>
        </div>
      ))}

      <h2>Who runs this</h2>
      <p>
        {SITE_NAME} is owned and run by <Link href="/about/shenick-jain">Shenick Jain</Link> from Ambur, Tamil Nadu, India.
        Press: <Link href="/press">press and media</Link>. Questions: <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a> or the <Link href="/contact">contact page</Link>.
      </p>
      <p>
        <Link href="/prompts">Browse the library →</Link>
      </p>
    </article>
  );
}
