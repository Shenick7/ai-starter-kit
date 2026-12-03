import Link from "next/link";
import type { Metadata } from "next";
import { getPromptStats } from "@/lib/prompt-store";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { SITE_NAME } from "@/lib/util";

export const revalidate = 300;

const PAGE_TITLE = "Press and media — AI Starter Kit record attempt | Shenick Jain";
const PAGE_DESCRIPTION =
  "Press and media information about AI Starter Kit and its attempt at the world's largest prompt collection. No record body has certified this yet.";

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/press" },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: "https://aikitstart.com/press",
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

export default async function PressPage() {
  const stats = await getPromptStats();
  return (
    <article className="prose">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: "https://aikitstart.com" },
          { name: "Press and media", url: "https://aikitstart.com/press" },
        ])}
      />
      <p className="crumbs"><Link href="/">Home</Link> / Press and media</p>
      <h1>Press and media</h1>

      <h2>What this is</h2>
      <p>
        This page is for press and media. It has the key facts about AI Starter Kit and the record attempt for the world&apos;s largest prompt collection.
      </p>

      <h2>Key facts</h2>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{stats.categoryCount.toLocaleString("en-IN")}</b><span>categories today</span></div>
        <div className="stat"><b>{stats.totalCount.toLocaleString("en-IN")}</b><span>prompts in total</span></div>
        <div className="stat"><b>{stats.freeCount.toLocaleString("en-IN")}</b><span>free to copy now</span></div>
        <div className="stat"><b>10,000</b><span>categories — the target</span></div>
      </div>
      <p>
        The target is 10,000 categories and 10,250,000 prompts. In every category, 25 prompts are free to read and copy, and a 1,000-prompt pack costs ₹999.
      </p>

      <h2>Status</h2>
      <p>
        No record body has certified this. We plan to propose a record to Limca Book of Records and Guinness World Records.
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
