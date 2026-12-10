import Link from "next/link";
import type { Metadata } from "next";
import { getLiveCategoryCount, getRetiredCount } from "@/lib/prompt-store";
import { categoryFigure, formatExact, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, methodologyJsonLd } from "@/lib/jsonld";
import { OWNER_EMAIL, SITE_NAME } from "@/lib/util";

export const revalidate = 300;

const PAGE_TITLE = "How the prompt count works | AI Starter Kit";
const PAGE_DESCRIPTION =
  "How AI Starter Kit counts its prompts: what one prompt is, how duplicates are removed, and how the live count is read. Record attempt, not yet certified.";

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/world-record/methodology" },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: "https://aikitstart.com/world-record/methodology",
    type: "website",
    siteName: SITE_NAME,
    images: [{ url: "/opengraph-image", alt: PAGE_TITLE }],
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
          { name: "Home", url: "https://aikitstart.com" },
          { name: "World record", url: "https://aikitstart.com/world-record" },
          { name: "How the count works", url: "https://aikitstart.com/world-record/methodology" },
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
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/world-record">World record</Link> / How the count works</p>
      <h1>How the prompt count works</h1>

      <h2>What is attempted</h2>
      <p>
        AI Starter Kit, run by Shenick Jain, is working towards a record for the largest collection of AI prompts on one website. No record body has certified this yet. We plan to propose a record to India Book of Records and Guinness World Records. Neither has accepted or certified anything yet.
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

      <h2>How the count will be verified</h2>
      <p>
        No record body has certified this. We plan to propose a record to India Book of Records and Guinness World Records. These are plans and may change.
      </p>

      <h2>Links</h2>
      <p>
        Read more about the attempt: <Link href="/about/shenick-jain">Shenick Jain</Link> and <Link href="/press">Press and media</Link>. For questions, email <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a> or use the <Link href="/contact">contact page</Link>.
      </p>
      <p className="muted">Counts read at {readAtIST}.</p>
    </article>
  );
}
