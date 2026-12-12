import Link from "next/link";
import type { Metadata } from "next";
import PromptCard from "@/components/PromptCard";
import { PROMPTS_CHAT, openPage } from "@/lib/open-collections";
import { SITE_NAME, SITE_URL } from "@/lib/util";

const c = PROMPTS_CHAT;

export const metadata: Metadata = {
  title: "prompts.chat community prompts, with credit",
  description: `${c.prompts.length} community prompts from prompts.chat, public domain under CC0 1.0, shown with credit. Copy or open in ChatGPT, Claude or Gemini.`,
  alternates: { canonical: `/open-prompts/${c.slug}` },
  // Stays out of Google until a reviewed sample passes the quality check.
  robots: c.reviewed ? undefined : { index: false, follow: true },
  openGraph: { url: `${SITE_URL}/open-prompts/${c.slug}`, type: "website", siteName: SITE_NAME, images: "/opengraph-image" },
};

type Search = Promise<{ page?: string; q?: string }>;

export default async function PromptsChatPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const r = openPage(c, Number(sp.page) || 1, q);
  const href = (p: number) => `/open-prompts/${c.slug}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) }).toString()}`;
  return (
    <div>
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/open-prompts">Open collections</Link> / prompts.chat</p>
      <div className="prose">
        <h1>prompts.chat community prompts</h1>
        <p className="muted" style={{ fontSize: 19 }}>
          {c.prompts.length.toLocaleString("en-IN")} prompts written by the prompts.chat community. Copy one, or open it in your AI tool with one click.
        </p>
        <p className="note ok">
          Credit: {c.credit} Source: <a href={c.sourceUrl} rel="noopener">{c.sourceName}</a>. Licence: <a href={c.licenseUrl} rel="noopener">{c.licenseName}</a>. Imported {c.importedOn}. These prompts keep their CC0 licence, not our CC BY 4.0 licence, and are not counted in the AI Starter Kit prompt total.
        </p>
        <form method="get" action={`/open-prompts/${c.slug}`} className="search" role="search">
          <input type="search" name="q" defaultValue={q} placeholder="Search these prompts, e.g. translator" aria-label="Search prompts.chat prompts" maxLength={80} />
          <button className="btn">Search</button>
        </form>
        <p className="muted">
          {r.total === 0 ? "No prompts match that search." : `Showing ${(r.page - 1) * 50 + 1}–${(r.page - 1) * 50 + r.prompts.length} of ${r.total.toLocaleString("en-IN")}.`}
        </p>
      </div>
      <div className="grid">
        {r.prompts.map((p) => (
          <div key={p.id}>
            <PromptCard prompt={{ id: p.id, title: p.title, category: c.slug, text: p.text }} />
            {p.contributor ? <p className="muted" style={{ fontSize: 13 }}>Contributed by {p.contributor} on prompts.chat</p> : null}
          </div>
        ))}
      </div>
      {r.pageCount > 1 && (
        <p className="row">
          {r.page > 1 ? <Link href={href(r.page - 1)}>← Previous</Link> : null}
          <span className="muted">Page {r.page} of {r.pageCount}</span>
          {r.page < r.pageCount ? <Link href={href(r.page + 1)}>Next →</Link> : null}
        </p>
      )}
      <div className="prose">
        <p><Link href="/prompts">Browse AI Starter Kit categories →</Link> · <Link href="/submit-prompt">Submit your own prompt →</Link></p>
      </div>
    </div>
  );
}
