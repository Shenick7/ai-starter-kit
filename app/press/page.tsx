import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { SITE_NAME, SITE_URL } from "@/lib/util";
import { seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";

export const revalidate = 300;

const PAGE_TITLE = "Press and media";
const PAGE_DESCRIPTION = "Press information for AI Starter Kit: who runs the site, the live size of the prompt library, and how to get in touch.";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    alternates: { canonical: "/press" },
    openGraph: {
      title: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      url: `${SITE_URL}/press`,
      type: "website",
      siteName: SITE_NAME,
    },
    twitter: { card: "summary_large_image", title: PAGE_TITLE, description: PAGE_DESCRIPTION },
  };
}

export default async function PressPage() {
  const counts = seoCounts(await getSeoStats());
  return (
    <article className="prose">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: SITE_URL },
          { name: "Press and media", url: `${SITE_URL}/press` },
        ])}
      />
      <p className="crumbs"><Link href="/">Home</Link> / Press and media</p>
      <h1>Press and media</h1>

      <h2>What this is</h2>
      <p>
        This page is for press and media. It has the key facts about AI Starter Kit and the prompt library.
      </p>

      <h2>Key facts</h2>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{counts.ok ? counts.exact.cats : counts.cats}</b><span>categories today</span></div>
        <div className="stat"><b>{counts.ok ? counts.exact.total : counts.total}</b><span>prompts in total</span></div>
        <div className="stat"><b>{counts.ok ? counts.exact.free : counts.free}</b><span>free to copy now</span></div>
        <div className="stat"><b>10,000</b><span>categories — the target</span></div>
      </div>
      {counts.ok ? <p>As of {counts.asOf}.</p> : null}
      <p>
        The target is 10,000 categories and 10,250,000 prompts. In every category, 25 prompts are free to read and copy, and a 1,000-prompt pack costs ₹999.
      </p>
      <p>
        Browse the library: <Link href="/prompts">all prompt categories</Link> and <Link href="/collections">collections by use case</Link>.
      </p>

      <h2>Status</h2>
      <p>
        No record body has certified a record. We plan to propose one to Limca Book of Records and Guinness World Records. <Link href="/world-record">How the collection is counted →</Link>
      </p>

      <h2>Who</h2>
      <p>
        AI Starter Kit is owned and run by <Link href="/about/shenick-jain">Shenick Jain</Link> from Ambur, Tamil Nadu, India.
      </p>

      <h2>Contact</h2>
      <p>
        For press enquiries, email <a href="mailto:jainshenick@gmail.com">jainshenick@gmail.com</a> or use the <Link href="/contact">contact page</Link>.
      </p>
      <p>
        <Link href="/world-record/methodology">How the count works →</Link>
      </p>
    </article>
  );
}
