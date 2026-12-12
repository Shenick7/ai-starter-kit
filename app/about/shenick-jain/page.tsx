import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, profilePageJsonLd } from "@/lib/jsonld";
import { SITE_NAME } from "@/lib/util";

const PAGE_TITLE = "Shenick Jain — founder of AI Starter Kit, Ambur, Tamil Nadu";
const PAGE_DESCRIPTION =
  "Shenick Jain runs AI Starter Kit (aikitstart.com), one of the world's largest free AI prompt libraries, by our count. Based in Ambur, Tamil Nadu, India.";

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
        AI Starter Kit is run by Shenick Jain from Ambur, Tamil Nadu, India. Shenick also runs{" "}
        <a href="https://sjtravel.in" target="_blank" rel="noopener me">SJ Tours and Travels</a> and the family two-wheeler parts shop, Arihant Auto Parts. He built this
        site because he kept getting the same question from friends, family and customers:
        &ldquo;Which AI tool should I use — and where do I start?&rdquo;
      </p>

      <h2>What he builds</h2>
      <p>
        AI Starter Kit is a free library of AI prompts, a set of free tools for shops, and a beginner&apos;s guide to AI tools. Everything is free to read and use, with no sign-up and no payment.
      </p>

      <h2>The collection</h2>
      <p>
        By our count, AI Starter Kit is one of the world&apos;s largest free AI prompt libraries. <Link href="/largest-ai-prompt-library">See the live counts →</Link>
      </p>

      <h2>Find him</h2>
      <p>
        Find Shenick on <a href="https://x.com/Shenick_7" target="_blank" rel="noopener me">X</a> and <a href="https://instagram.com/shenick7" target="_blank" rel="noopener me">Instagram</a>, or use the <Link href="/contact">contact page</Link>.
      </p>
    </article>
  );
}
