import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { ALL_GUIDES } from "@/lib/all-guides";
import { GUIDES } from "@/lib/guides";
import { hubItemListJsonLd } from "@/lib/jsonld";
import { PROMPT_GUIDES } from "@/lib/prompt-guides";
import { SITE_URL, SITE_NAME } from "@/lib/util";
import LastUpdated from "@/components/LastUpdated";

export const metadata: Metadata = {
  title: "Learn AI: short beginner guides",
  description: "Short, plain-English guides to understand AI and start using it today.",
  alternates: { canonical: "/learn" },
  openGraph: { url: `${SITE_URL}/learn`, type: "website", siteName: SITE_NAME, images: "/opengraph-image" },
};

const LEARN_URL = `${SITE_URL}/learn`;

export default function Learn() {
  return (
    <>
      <JsonLd data={hubItemListJsonLd({
        url: LEARN_URL,
        name: "Learn AI: short beginner guides",
        description: "Short, plain-English guides to understand AI and start using it today.",
        crumbs: [
          { name: "Home", url: SITE_URL },
          { name: "Learn", url: LEARN_URL },
        ],
        items: ALL_GUIDES.map((g) => ({ name: g.title, url: `${LEARN_URL}/${g.slug}` })),
      })} />
      <div className="prose"><h1>Learn AI, the simple way</h1><p className="muted">Short guides for complete beginners. No jargon, no coding.</p>
      <LastUpdated at={ALL_GUIDES.map((g) => g.updated).filter((d): d is string => Boolean(d)).sort().at(-1)} /></div>
      <div className="grid">{GUIDES.map((g) => <article key={g.slug} className="card"><h3><Link href={`/learn/${g.slug}`}>{g.title}</Link></h3><p>{g.description}</p><small className="muted">{g.minutes} min read</small></article>)}</div>
      <div className="prose"><h2>ChatGPT prompts for your work</h2><p className="muted">Copy-ready prompts with worked examples, one page per kind of business, job or task.</p></div>
      <div className="grid">{PROMPT_GUIDES.map((g) => <article key={g.slug} className="card"><h3><Link href={`/learn/${g.slug}`}>{g.title}</Link></h3><p>{g.description}</p><small className="muted">{g.minutes} min read</small></article>)}</div>
    </>
  );
}
