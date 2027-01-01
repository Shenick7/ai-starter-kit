import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { listingPageJsonLd } from "@/lib/jsonld";
import { FREE_TOOLS } from "@/lib/free-tools";
import { SITE_URL } from "@/lib/util";
import { ogBase } from "@/lib/og-defaults";

const URL = `${SITE_URL}/free-tools`;
const TITLE = "Free AI Tools for Shops and Small Businesses";
const DESCRIPTION = "Free tools for shop owners: 50 business prompts, a festival post maker, a Google review reply maker, Reel hooks, shop calculators and Claude skills. No sign-up.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/free-tools" },
  openGraph: { ...ogBase(), title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function FreeToolsPage() {
  return (
    <div>
      <JsonLd data={listingPageJsonLd({
        url: URL,
        name: TITLE,
        description: DESCRIPTION,
        crumbs: [{ name: "Home", url: SITE_URL }, { name: "Free tools", url: URL }],
        items: FREE_TOOLS.map((t) => ({ name: t.name, url: `${SITE_URL}${t.href}` })),
      })} />
      <p className="crumbs"><Link href="/">Home</Link> / Free tools</p>
      <div className="prose">
        <h1>Free tools for your shop</h1>
        <p className="muted" style={{ fontSize: 19 }}>
          Ready-made helpers for everyday shop work. Free, no sign-up, and they work on your phone.
        </p>
      </div>
      <div className="grid tool-tiles">
        {FREE_TOOLS.map((t) => (
          <article key={t.href} className="card">
            <Link href={t.href} className="card-link">
              <h3><span aria-hidden="true">{t.emoji} </span>{t.name}</h3>
              <p>{t.blurb}</p>
              <small className="muted">Open →</small>
            </Link>
          </article>
        ))}
      </div>
      <div className="prose">
        <h2>Looking for prompts?</h2>
        <p>
          The <Link href="/prompts">prompt library</Link> has free prompts for work, study, travel, food, festivals and more.
          You can also <Link href="/prompts/search">search the library</Link> or see the <Link href="/tools">AI tools we suggest for beginners</Link>.
        </p>
      </div>
    </div>
  );
}
