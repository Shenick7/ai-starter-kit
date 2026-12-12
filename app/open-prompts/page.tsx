import Link from "next/link";
import type { Metadata } from "next";
import { OPEN_COLLECTIONS } from "@/lib/open-collections";
import { SITE_NAME, SITE_URL } from "@/lib/util";

export const metadata: Metadata = {
  title: "Open prompt collections, with credit",
  description: "Openly licensed AI prompt collections from other projects, shown with full credit and their original licence.",
  alternates: { canonical: "/open-prompts" },
  robots: { index: false, follow: true },
  openGraph: { url: `${SITE_URL}/open-prompts`, type: "website", siteName: SITE_NAME, images: "/opengraph-image" },
};

export default function OpenPromptsHub() {
  return (
    <div>
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link> / Open collections</p>
      <div className="prose">
        <h1>Open prompt collections</h1>
        <p className="muted" style={{ fontSize: 19 }}>
          Prompt collections that other people published under open licences. We show each one with credit and its original licence. They are not counted in our own prompt total.
        </p>
      </div>
      <div className="grid">
        {OPEN_COLLECTIONS.map((c) => (
          <article key={c.slug} className="card">
            <Link href={`/open-prompts/${c.slug}`} className="card-link">
              <h3>{c.name}</h3>
              <p>{c.prompts.length.toLocaleString("en-IN")} prompts from {c.sourceName}.</p>
              <small className="muted">Licence: {c.licenseName}</small>
            </Link>
          </article>
        ))}
      </div>
      <div className="prose">
        <p>Have a prompt of your own to share? <Link href="/submit-prompt">Submit a prompt →</Link></p>
      </div>
    </div>
  );
}
