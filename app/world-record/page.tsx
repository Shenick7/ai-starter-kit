import Link from "next/link";
import type { Metadata } from "next";
import { getPromptStats } from "@/lib/prompt-store";
import JsonLd from "@/components/JsonLd";
import { worldRecordJsonLd } from "@/lib/jsonld";
import { SITE_NAME } from "@/lib/util";

export const revalidate = 300;

const PAGE_TITLE = "Attempting the world's largest prompt collection | Shenick Jain";

function recordDescription(stats: { categoryCount: number; totalCount: number }): string {
  return `Shenick Jain is attempting the world's largest prompt collection on one website. Not yet certified. Live count: ${stats.categoryCount.toLocaleString("en-IN")} categories, ${stats.totalCount.toLocaleString("en-IN")} prompts. Target: 10,000 categories and 10,250,000 prompts.`;
}

// Meta description only (meta description, og:description, twitter:description):
// counts with international grouping. The visible page text and the JSON-LD
// description keep the Indian grouping above.
function recordMetaDescription(stats: { categoryCount: number; totalCount: number }): string {
  return `Shenick Jain is attempting the world's largest prompt collection on one website. Not yet certified. Live count: ${stats.categoryCount.toLocaleString("en-US")} categories, ${stats.totalCount.toLocaleString("en-US")} prompts. Target: 10,000 categories and 10,250,000 prompts.`;
}

export async function generateMetadata(): Promise<Metadata> {
  const stats = await getPromptStats();
  const description = recordMetaDescription(stats);
  return {
    title: { absolute: PAGE_TITLE },
    description,
    alternates: { canonical: "/world-record" },
    openGraph: {
      title: PAGE_TITLE,
      description,
      url: "https://aikitstart.com/world-record",
      type: "website",
      siteName: SITE_NAME,
      images: [{ url: "/opengraph-image", alt: PAGE_TITLE }],
    },
    twitter: {
      card: "summary_large_image",
      title: PAGE_TITLE,
      description,
    },
  };
}

export default async function WorldRecordPage() {
  const prompts = await getPromptStats();
  const description = recordDescription(prompts);
  return (
    <div>
      <JsonLd
        data={worldRecordJsonLd({
          title: PAGE_TITLE,
          description,
          categoryCount: prompts.categoryCount,
          totalCount: prompts.totalCount,
          freeCount: prompts.freeCount,
        })}
      />
      <p className="crumbs"><Link href="/">Home</Link> / World record</p>
      <div className="prose">
        <h1>Our attempt at the world&apos;s largest prompt collection</h1>
        <p className="muted" style={{ fontSize: 19 }}>No record body has certified this yet.</p>
        <p className="muted" style={{ fontSize: 19 }}>
          AI Starter Kit, run by Shenick Jain, is working towards a record for the largest collection of AI prompts on one website. The prompts are organised by category. In every category, 25 are free to read and copy, and a 1,000-prompt pack costs ₹999.
        </p>
      </div>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{prompts.categoryCount.toLocaleString("en-IN")}</b><span>categories today</span></div>
        <div className="stat"><b>{prompts.totalCount.toLocaleString("en-IN")}</b><span>prompts in total</span></div>
        <div className="stat"><b>{prompts.freeCount.toLocaleString("en-IN")}</b><span>free to copy now</span></div>
        <div className="stat"><b>10,000</b><span>categories — the target</span></div>
      </div>
      <div className="prose">
        <h2>Where the attempt stands</h2>
        <p>
          The library started in November 2026 and grows in waves of new categories. The target is 10,000 categories and 10,250,000 prompts. We plan to propose a record to Limca Book of Records and Guinness World Records. Neither has accepted or certified anything yet. The numbers above are counted live from our database; the number we would claim is the number left after duplicates are removed.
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
          Browse the library: <Link href="/prompts">all prompt categories →</Link>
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
