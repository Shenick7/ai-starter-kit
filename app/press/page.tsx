import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { SITE_NAME, SITE_URL } from "@/lib/util";
import { getLiveCategoryCount } from "@/lib/prompt-store";
import { categoryFigure, promptsInCategories, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";

export const revalidate = 300;

const PAGE_TITLE = "Press and media";
const PAGE_DESCRIPTION = "Press information for AI Starter Kit, the world's largest AI prompt collection: who runs the site, the live size of the library, and how to get in touch.";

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
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const cats = categoryFigure(counts, liveCategories);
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

      <h2>Boilerplate</h2>
      <p>
        AI Starter Kit (<a href={SITE_URL}>aikitstart.com</a>) is the world&apos;s largest AI prompt collection, and the largest in the world and in India. It holds {promptsInCategories(counts, liveCategories, { ai: true })} on one website, counted live from the site database, and is run by Shenick Jain from Ambur, Tamil Nadu, India. In every category, 25 prompts are free to read and copy into ChatGPT, Claude, Gemini or any other AI tool, and a 1,000-prompt pack costs ₹999. The site also helps beginners pick their first AI tool for a task, with plain-English steps.
      </p>

      <h2>Key stats</h2>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{counts.ok ? counts.exact.total : counts.total}</b><span>prompts in total</span></div>
        <div className="stat"><b>{cats.value}</b><span>categories{cats.completeNote}</span></div>
        <div className="stat"><b>{counts.ok ? counts.exact.free : counts.free}</b><span>free to copy now</span></div>
        <div className="stat"><b>₹999</b><span>per 1,000-prompt pack</span></div>
      </div>
      {counts.ok ? <p>Live counts, as of {counts.asOf}.</p> : null}
      <p>
        How the numbers are counted: <Link href="/largest-ai-prompt-library">World&apos;s largest collection — live counts →</Link>
      </p>
      <p>
        Browse the library: <Link href="/prompts">all prompt categories</Link> and <Link href="/collections">collections by use case</Link>.
      </p>

      <h2>Who</h2>
      <p>
        AI Starter Kit is owned and run by <Link href="/about/shenick-jain">Shenick Jain</Link> from Ambur, Tamil Nadu, India.
      </p>

      <h2>Contact</h2>
      <p>
        For press enquiries, use the <Link href="/contact">contact form</Link> or email <a href="mailto:jainshenick@gmail.com">jainshenick@gmail.com</a>.
      </p>
    </article>
  );
}
