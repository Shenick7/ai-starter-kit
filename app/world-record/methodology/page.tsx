import Link from "next/link";
import type { Metadata } from "next";
import { getRetiredCount } from "@/lib/prompt-store";
import { formatExact, seoCounts } from "@/lib/seo-counts";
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
  const stats = await getSeoStats();
  const counts = seoCounts(stats);
  const retired = await getRetiredCount();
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
        AI Starter Kit, run by Shenick Jain, is working towards a record for the largest collection of AI prompts on one website. No record body has certified this yet. We plan to propose a record to Limca Book of Records and Guinness World Records. Neither has accepted or certified anything yet.
      </p>

      <h2>What is counted</h2>
      <p>
        One prompt is one non-retired row in the prompt database. A retired prompt is one that was removed from the count because it failed a uniqueness check. It is not deleted, but it is not counted.
      </p>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{fmt(stats.categoryCount)}</b><span>categories today</span></div>
        <div className="stat"><b>{fmt(stats.totalCount)}</b><span>prompts in total</span></div>
        <div className="stat"><b>{fmt(stats.freeCount)}</b><span>free to copy now</span></div>
        <div className="stat"><b>{fmt(paid)}</b><span>in paid packs</span></div>
      </div>
      <p>
        Of the {fmt(stats.totalCount)} prompts counted, {fmt(stats.freeCount)} are free to read and copy without payment, and {fmt(paid)} are in the ₹999 prompt packs.
      </p>

      <h2>What counts as unique</h2>
      <p>
        A prompt is counted once. The exact-text check normalises the prompt — lowercased, with extra whitespace collapsed and punctuation and emoji removed — and hashes it with SHA-256. Two prompts with the same hash are the same prompt. The skeleton check hashes that normalised text again after masking. Until 8 December 2026 the mask replaced the words inside every [bracketed] slot with [] and every digit with #. From 8 December 2026 a new prompt also masks the category name, the words in its slug, and obvious subtopic tokens, so two new prompts that differ only by a swapped category name or subtopic share a skeleton and the later one is not counted. A swapped topic word outside [brackets] did not by itself make the same skeleton for prompts counted before that date.
      </p>
      <p>
        {fmt(retired)} prompts have been retired after a uniqueness check and are not counted. Categories counted before 8 December 2026 are being re-audited.
      </p>

      <h2>How prompts are made and checked</h2>
      <p>
        Prompts are generated by AI. No person reviews each individual prompt. Each prompt is checked by automated checks before it is counted. Prompts that fail a check are not counted. Each prompt is one clear task, usually 25 to 60 words, with [bracketed] parts to replace with your own details.
      </p>
      <p>
        A near-duplicate check also runs at ingest, from 3 December 2026. Until 7 December 2026, each new prompt was compared, with its [bracketed] parts and digits masked, against already-counted prompts that fell into the same MinHash/LSH bucket, and it was rejected if the 5-word overlap was 50% or more. To keep ingest fast, very crowded buckets (over 200 entries) were skipped and at most the newest 5,000 candidates per upload batch were scored, so that check reduced repeats but did not guarantee there were none. Prompts counted before 3 December 2026 were checked by the exact-text and skeleton checks only.
      </p>
      <p>
        From 8 December 2026 the near-duplicate check still rejects a new prompt when the 5-word overlap with a prompt in the same bucket is 50% or more. Crowded buckets are no longer skipped. Each is sampled at 200 index entries. The scan stops after 200, so the sample is not a uniform random draw and it is not guaranteed to be the newest rows. At most the newest 5,000 candidates per upload batch are scored. The same upload is also compared with itself: two prompts in one batch are near-duplicates when their 3-word overlap is 50% or more. That comparison does not use the bucket sample.
      </p>
      <p>
        From 8 December 2026 a batch is also held back when one sentence appears in more than 10% of its prompts, when a disclaimer or professional-advice line appears in more than 20% of prompts on a topic that is not finance, legal, or health, or when a finance, legal, or medical disclaimer is used outside its own topic. Health, legal, and finance prompts may still say to check with a qualified professional. The same sentence still cannot be copied across more than 10% of the batch. Among the 25 free prompts, a new prompt is held back when one entity or title stem would be used more than 3 times, or when the free set would be left with fewer than 12 distinct subtopics and it is still possible to reach 12. These checks reduce repeats. They do not prove that a category counted before 8 December 2026 is free of them. Those categories are being re-audited.
      </p>

      <h2>How the count will be verified</h2>
      <p>
        No record body has certified this. We plan to propose a record to Limca Book of Records and Guinness World Records. These are plans and may change.
      </p>

      <h2>Links</h2>
      <p>
        Read more about the attempt: <Link href="/about/shenick-jain">Shenick Jain</Link> and <Link href="/press">Press and media</Link>. For questions, email <a href={`mailto:${OWNER_EMAIL}`}>{OWNER_EMAIL}</a> or use the <Link href="/contact">contact page</Link>.
      </p>
      <p className="muted">Counts read at {readAtIST}.</p>
    </article>
  );
}
