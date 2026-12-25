import Link from "next/link";
import type { Metadata } from "next";
import { SignupForm } from "@/components/Forms";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { ALTERNATIVE_COUNT, LICENCE_NOTES, PAID_SWAPS, repoUrl } from "@/lib/free-alternatives";
import { TOOLS } from "@/lib/tools";
import { SITE_URL } from "@/lib/util";
import { ogBase } from "@/lib/og-defaults";

// Free, open-source alternatives to paid AI tools. Our own curation; facts from each GitHub repo.
const URL = `${SITE_URL}/free-alternatives`;
const TITLE = "Free Open-Source Alternatives to Paid AI Tools (2027)";
const DESCRIPTION = `${ALTERNATIVE_COUNT} free, open-source swaps for ChatGPT Plus, Midjourney, ElevenLabs, Otter.ai, Zapier, Grammarly and more, with the licence and how hard each is to set up, in plain words.`;
const SHARE_TEXT = `Free open-source swaps for paid AI tools like ChatGPT Plus, Midjourney and ElevenLabs, with licences in plain words: ${URL}`;

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | AI Starter Kit` },
  description: DESCRIPTION,
  alternates: { canonical: "/free-alternatives" },
  openGraph: { ...ogBase(), title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const lowerFirst = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);

const toolBySlug = new Map(TOOLS.map((t) => [t.slug, t]));

export default function FreeAlternativesPage() {
  return (
    <div className="prose">
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: SITE_URL }, { name: "AI tools", url: `${SITE_URL}/tools` }, { name: "Free alternatives", url: URL }])} />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/tools">AI tools</Link> / Free alternatives</p>
      <h1>Free alternatives to paid AI tools 💸</h1>
      <p>
        Paying every month for an AI tool? For most of them there is a free, open-source version you can run on your own computer. Your files stay with you, and there is no monthly bill. <strong>Each pick below links to its own GitHub page.</strong>
      </p>
      <p className="muted">
        &quot;Download and open&quot; means it has a normal installer. &quot;Needs setup&quot; means you follow a few technical steps, or ask someone who codes to help. Most need a computer with 8 GB of memory or more; image tools work best with a graphics card.
      </p>
      <nav className="chips" aria-label="Jump to a paid tool">
        {PAID_SWAPS.map((s) => (
          <a key={s.id} className="chip-btn" href={`#${s.id}`}>{s.paid}</a>
        ))}
      </nav>

      {PAID_SWAPS.map((s) => {
        const hosted = (s.noSetup ?? []).map((slug) => toolBySlug.get(slug)).filter((t): t is NonNullable<typeof t> => Boolean(t));
        return (
          <section key={s.id} id={s.id}>
            <h2>
              Instead of {s.paidSlug && toolBySlug.has(s.paidSlug) ? <Link href={`/tools/${s.paidSlug}`}>{s.paid}</Link> : lowerFirst(s.paid).startsWith("paid ") ? lowerFirst(s.paid) : s.paid}
            </h2>
            <p className="muted">{s.job}</p>
            <ul>
              {s.repos.map((r) => (
                <li key={r.repo}>
                  <a href={repoUrl(r)} target="_blank" rel="noopener noreferrer nofollow"><strong>{r.name}</strong></a>
                  {`: ${r.what} `}
                  <span className="muted">{`(${r.setup === "app" ? "Download and open" : "Needs setup"} · Licence: ${r.licence})`}</span>
                </li>
              ))}
            </ul>
            {hosted.length > 0 && (
              <p>
                {"No setup? Try "}
                {hosted.map((t, i) => (
                  <span key={t.slug}>
                    {i > 0 ? " or " : ""}
                    <Link href={`/tools/${t.slug}`}>{t.name}</Link>
                    {` (${lowerFirst(t.verdictNote.replace(/\.$/, ""))})`}
                  </span>
                ))}
                .
              </p>
            )}
          </section>
        );
      })}

      <h2>What the licences mean</h2>
      <ul>
        <li><strong>MIT, Apache and BSD:</strong> {LICENCE_NOTES.permissive}</li>
        <li><strong>GPL, AGPL and LGPL:</strong> {LICENCE_NOTES.copyleft}</li>
        <li><strong>Own, fair-code or &quot;see repo&quot;:</strong> {LICENCE_NOTES.custom}</li>
      </ul>
      <p className="muted">
        The licence above covers the app&apos;s code. AI models you download inside it can have their own terms, so check the model&apos;s page before using its output for clients. Licences and repos change; this list was checked against each GitHub page on 13 December 2026.
      </p>

      <h2>Send this to a friend who pays for AI</h2>
      <p>
        <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
      </p>
      <section className="signup">
        <h2>Get one free AI find a week</h2>
        <p>Free, and you can leave any time.</p>
        <SignupForm source="free-alternatives" />
      </section>
      <h2>Want more?</h2>
      <ul>
        <li><Link href="/tools">AI tools with honest free-plan checks</Link>: is the free plan enough?</li>
        <li><Link href="/compare">Compare AI tools</Link> side by side.</li>
        <li><Link href="/free-tools">Our own free tools</Link>: prompts, calculators and helpers with no login.</li>
      </ul>
    </div>
  );
}
