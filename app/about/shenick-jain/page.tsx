import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, profilePageJsonLd } from "@/lib/jsonld";
import { SITE_NAME } from "@/lib/util";

const PAGE_TITLE = "Shenick Jain — Founder of AI Starter Kit, Ambur, Tamil Nadu";
const PAGE_DESCRIPTION =
  "Shenick Jain founded AI Starter Kit (aikitstart.com), a library of AI prompts and a beginner's guide to AI tools, and is attempting the world's largest prompt collection. Based in Ambur, Tamil Nadu, India.";

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/about/shenick-jain" },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: "https://aikitstart.com/about/shenick-jain",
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

export default function ShenickJainPage() {
  return (
    <article className="prose">
      <JsonLd data={profilePageJsonLd()} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: "https://aikitstart.com" },
          { name: "About", url: "https://aikitstart.com/about" },
          { name: "Shenick Jain", url: "https://aikitstart.com/about/shenick-jain" },
        ])}
      />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/about">About</Link> / Shenick Jain</p>
      <h1>Shenick Jain</h1>

      <h2>Who he is</h2>
      <p>
        AI Starter Kit is founded by Shenick Jain from Ambur, Tamil Nadu, India. Shenick also runs
        SJ Tours and Travels and the family auto-parts shop, Arihant Auto Parts. He built this
        site because he kept getting the same question from friends, family and customers:
        &ldquo;Which AI tool should I use — and where do I start?&rdquo;
      </p>

      <h2>What he builds</h2>
      <p>
        AI Starter Kit is a library of AI prompts and a beginner&apos;s guide to AI tools. In every category, 25 are free to read and copy, and a 1,000-prompt pack costs ₹999.
      </p>

      <h2>The record attempt</h2>
      <p>
        He is attempting the world&apos;s largest prompt collection on one website. No record body has certified it yet — see the <Link href="/world-record">world record page</Link>.
      </p>

      <h2>Find him</h2>
      <p>
        Find Shenick on <a href="https://x.com/Shenick_7" target="_blank" rel="noopener me">X</a> and <a href="https://instagram.com/shenick7" target="_blank" rel="noopener me">Instagram</a>, or use the <Link href="/contact">contact page</Link>.
      </p>
    </article>
  );
}
