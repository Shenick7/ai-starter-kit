import Link from "next/link";
import type { Metadata } from "next";
import { getLiveCategoryCount, getRetiredCount } from "@/lib/prompt-store";
import { categoryFigure, COUNT_METHOD_PATH, formatExact, LARGEST_PATH, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, methodologyJsonLd } from "@/lib/jsonld";
import { OWNER_EMAIL, SITE_NAME, SITE_URL } from "@/lib/util";

export const revalidate = 300;

const PAGE_TITLE = "How the prompt count works | AI Starter Kit";
const PAGE_DESCRIPTION =
  "How AI Starter Kit counts the world's largest AI prompt collection: what one prompt is, how duplicates are removed, and how the live count is read.";

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  alternates: { canonical: COUNT_METHOD_PATH },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: `${SITE_URL}${COUNT_METHOD_PATH}`,
    type: "website",
    siteName: SITE_NAME,
    images: [{ url: "/opengraph-image", alt: "World's Largest AI Prompt Collection" }],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
  },
};

function readTimeIST(date: Date): string {
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date) + " IST"
  );
}

export default async function MethodologyPage() {
  const [stats, retired, liveCategories] = await Promise.all([getSeoStats(), getRetiredCount(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const cats = categoryFigure(counts, liveCategories);
  const paid = Math.max(0, stats.totalCount - stats.freeCount);
  const readAt = stats.updatedAt ? new Date(stats.updatedAt) : new Date();
  const readAtIST = readTimeIST(Number.isNaN(readAt.getTime()) ? new Date() : readAt);
  const fmt = (n: number) => formatExact(n);
  return (
    <article className="prose">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: SITE_URL },
          { name: "World's largest collection", url: `${SITE_URL}${LARGEST_PATH}` },
          { name: "How the count works", url: `${SITE_URL}${COUNT_METHOD_PATH}` },
        ])}
      />
      <JsonLd
        data={methodologyJsonLd({
          title: PAGE_TITLE,
          description: PAGE_DESCRIPTION,
          freeLabel: counts.free,
          dateModified: readAt.toISOString(),
        })}
      />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href={LARGEST_PATH}>World&apos;s largest collection</Link> / How the count works</p>
      <h1>How the prompt count works</h1>
      <p className="muted" style={{ fontSize: 19 }}>
        These figures are the live size of the world&apos;s largest AI prompt collection — the largest in the world and in India.
      </p>

      <h2>What the count is</h2>
      <p>
        AI Starter Kit, run by Shenick Jain, is the world&apos;s largest AI prompt collection, and the largest in the world and in India. The numbers on this page are read live from the site database. A category is counted only when it is complete, and duplicate prompts are left out.
      </p>

      <h2>What is counted</h2>
      <p>
        One prompt is one non-retired row in the prompt database. Retired prompts were removed for a uniqueness or quality reason, or replaced 1:1 by a better prompt. They are never counted.
      </p>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{counts.ok ? cats.value : fmt(stats.categoryCount)}</b><span>categories today{counts.ok ? cats.completeNote : ""}</span></div>
        <div className="stat"><b>{fmt(stats.totalCount)}</b><span>prompts in total</span></div>
        <div className="stat"><b>{fmt(stats.freeCount)}</b><span>free to copy now</span></div>
        <div className="stat"><b>{fmt(paid)}</b><span>in paid packs</span></div>
      </div>
      <p>
        Of the {fmt(stats.totalCount)} prompts counted, {fmt(stats.freeCount)} are free to read and copy without payment, and {fmt(paid)} are in the ₹999 prompt packs.
      </p>

      <h2>What counts as unique</h2>
      <p>
        A prompt is counted once. Two checks decide whether a prompt is unique. First, the exact-text check: the prompt text is normalised — lowercased, with extra whitespace collapsed and punctuation and emoji removed — and hashed with SHA-256. Two prompts with the same hash are the same prompt. Second, the skeleton check: the same normalised text with the words inside every [bracketed] slot replaced by [] and every digit replaced by #, then hashed with SHA-256. Two prompts with the same skeleton hash differ only by the words in the slots or by numbers.
      </p>
      <p>
        Prompts that differ only by a swapped topic word share a skeleton hash. They are retired and not counted.
        {retired != null ? ` ${fmt(retired)} prompts have been retired and are not counted.` : null}
      </p>

      <h2>How prompts are made and checked</h2>
      <p>
        Prompts are generated by AI. No person reviews each individual prompt. Each prompt is checked by automated uniqueness checks before it is counted: the exact-text hash check and the skeleton-hash check. Prompts that fail a check are not counted. A near-duplicate check also runs at ingest: each new prompt is compared with prompts already counted using MinHash and LSH, and it is rejected if it is too similar to one already counted. Each prompt is one clear task, usually 25 to 60 words, with [bracketed] parts to replace with your own details.
      </p>

      <h2>Why these numbers are the claim</h2>
      <p>
        AI Starter Kit is the world&apos;s largest AI prompt collection, largest in the world and India, because of the live totals above. Complete categories and the prompts inside them are counted from the database after the duplicate checks on this page.
      </p>

      <h2>Links</h2>
      <p>
        <Link href={LARGEST_PATH}>Live counts →</Link> · <Link href="/about/shenick-jain">Shenick Jain</Link> · <Link href="/press">Press and media</Link>. For questions, email <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a> or use the <Link href="/contact">contact page</Link>.
      </p>
      <p className="muted">Counts read at {readAtIST}.</p>
    </article>
  );
}
