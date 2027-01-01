import Link from "next/link";
import type { Metadata } from "next";
import { getLiveCategoryCount, getRetiredCount } from "@/lib/prompt-store";
import { categoryFigure, COUNT_METHOD_PATH, formatExact, LARGEST_PATH, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";
import { COMPARED_ON, COMPARED_SITES } from "@/lib/prompt-site-comparison";
import JsonLd from "@/components/JsonLd";
import LastUpdated from "@/components/LastUpdated";
import { breadcrumbJsonLd, methodologyJsonLd } from "@/lib/jsonld";
import { OWNER_EMAIL, SITE_NAME, SITE_URL } from "@/lib/util";

export const revalidate = 86400;

const PAGE_TITLE = "How the prompt count works and how we compare | AI Starter Kit";
const PAGE_DESCRIPTION =
  "How AI Starter Kit counts its free AI prompts, how duplicates are removed, and how the live count compares with other prompt sites' own published figures.";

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
    images: [{ url: "/opengraph-image", alt: "One of the World's Largest Free AI Prompt Libraries" }],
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
  const readAt = stats.updatedAt ? new Date(stats.updatedAt) : null;
  const readAtValid = readAt && !Number.isNaN(readAt.getTime()) ? readAt : null;
  const readAtIST = readAtValid ? readTimeIST(readAtValid) : null;
  const fmt = (n: number) => formatExact(n);
  return (
    <article className="prose">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: SITE_URL },
          { name: "Live counts", url: `${SITE_URL}${LARGEST_PATH}` },
          { name: "How the count works", url: `${SITE_URL}${COUNT_METHOD_PATH}` },
        ])}
      />
      <JsonLd
        data={methodologyJsonLd({
          title: PAGE_TITLE,
          description: PAGE_DESCRIPTION,
          freeLabel: counts.ok ? counts.exact.total : counts.total,
          dateModified: readAtValid ? readAtValid.toISOString() : null,
        })}
      />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href={LARGEST_PATH}>Live counts</Link> / How the count works</p>
      <h1>How the prompt count works and how we compare</h1>
      <LastUpdated at={readAtValid} />
      <p className="muted" style={{ fontSize: 19 }}>
        These figures are the live size of the AI Starter Kit prompt library, and the dated comparison below shows how it stands next to other prompt sites.
      </p>

      <h2>What the count is</h2>
      <p>
        AI Starter Kit is run by Shenick Jain. By our count, it is one of the world&apos;s largest free AI prompt libraries. The numbers on this page are read live from the site database. A category is counted only when it is complete, and duplicate prompts are left out.
      </p>

      <h2>What is counted</h2>
      <p>
        One prompt is one non-retired row in the prompt database. Retired prompts were removed for a uniqueness or quality reason, or replaced 1:1 by a better prompt. They are never counted.
      </p>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{counts.ok ? cats.value : fmt(stats.categoryCount)}</b><span>categories today{counts.ok ? cats.completeNote : ""}</span></div>
        <div className="stat"><b>{fmt(stats.totalCount)}</b><span>prompts in total</span></div>
        <div className="stat"><b>100%</b><span>free to copy</span></div>
        <div className="stat"><b>No</b><span>sign-up needed</span></div>
      </div>
      <p>
        All {fmt(stats.totalCount)} prompts counted are free to read and copy on this website. No sign-up and no payment.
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

      <h2>How we compare</h2>
      <p>
        These are the largest prompt collections we could find, each with the size it publishes about itself. We have not checked their counts, only read their own pages on {COMPARED_ON}. If you know a larger collection, or a figure here is out of date, please <Link href="/contact">tell us</Link> and we will update this table.
      </p>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr><th>Collection</th><th>Size</th><th>Free to read</th><th>Source</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><b>AI Starter Kit</b></td>
              <td>{fmt(stats.totalCount)} prompts</td>
              <td>All of them</td>
              <td>Live count on this page</td>
            </tr>
            {COMPARED_SITES.map((site) => (
              <tr key={site.name}>
                <td>{site.name}{site.note ? <><br /><span className="muted">{site.note}</span></> : null}</td>
                <td>{site.claim}</td>
                <td>{site.free}</td>
                <td><a href={site.source} rel="nofollow noopener" target="_blank">Their page</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        That is why we say &ldquo;one of the world&apos;s largest&rdquo; and not simply &ldquo;the world&apos;s largest&rdquo;. No outside body has checked our count yet, and a collection we have not found could be larger.
      </p>

      <h2>Links</h2>
      <p>
        <Link href={LARGEST_PATH}>Live counts →</Link> · <Link href="/about/shenick-jain">Shenick Jain</Link> · <Link href="/press">Press and media</Link>. For questions, email <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a> or use the <Link href="/contact">contact page</Link>.
      </p>
      {readAtIST ? <p className="muted">Counts read at {readAtIST}.</p> : null}
    </article>
  );
}
