import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ALL_GUIDES, guideBySlug } from "@/lib/all-guides";
import PromptCard from "@/components/PromptCard";
import { SignupForm } from "@/components/Forms";
import JsonLd from "@/components/JsonLd";
import LastUpdated from "@/components/LastUpdated";
import { articleJsonLd, breadcrumbJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";

export function generateStaticParams() { return ALL_GUIDES.map((g) => ({ slug: g.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = guideBySlug(slug);
  const image = { url: "/prompts/opengraph-image", width: 1200, height: 630, alt: g ? g.title : "AI Starter Kit" };
  return g ? { title: g.title, description: g.description, alternates: { canonical: `/learn/${g.slug}` }, openGraph: { type: "article", title: g.title, description: g.description, url: `${SITE_URL}/learn/${g.slug}`, images: [image] }, twitter: { card: "summary_large_image" as const, title: g.title, description: g.description, images: [image.url] } } : {};
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = guideBySlug(slug);
  if (!g) notFound();
  return (
    <article className="prose">
      <JsonLd data={articleJsonLd(g)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: SITE_URL }, { name: "Learn", url: `${SITE_URL}/learn` }, { name: g.title, url: `${SITE_URL}/learn/${g.slug}` }])} />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/learn">Learn</Link></p>
      <h1>{g.title}</h1><p className="muted">{g.minutes} min read</p>
      <LastUpdated at={g.updated} />
      {g.body.map((b, i) => {
        if (b.h) return <h2 key={i}>{b.h}</h2>;
        if (b.list) return <ul key={i}>{b.list.map((l, j) => <li key={j}>{l}</li>)}</ul>;
        if (b.prompt) {
          return (
            <div key={i} className="guide-prompt">
              <PromptCard prompt={{ id: `${g.slug}-${i}`, title: b.prompt.title, category: "guide", text: b.prompt.text }} />
              {b.prompt.answer ? (
                <div className="example-answer">
                  <p className="example-label">Example answer, written with an AI assistant for {g.exampleFor ?? "a sample shop"}</p>
                  <p className="example-text">{b.prompt.answer}</p>
                </div>
              ) : null}
            </div>
          );
        }
        return <p key={i}>{b.p}</p>;
      })}
      {g.related && g.related.length > 0 && (
        <>
          <h2>Prompts to try</h2>
          <ul>{g.related.map((r) => <li key={r.href}><Link href={r.href}>{r.label}</Link></li>)}</ul>
        </>
      )}
      {g.toolLinks && g.toolLinks.length > 0 && (
        <>
          <h2>Tools mentioned</h2>
          <ul>{g.toolLinks.map((r) => <li key={r.href}><Link href={r.href}>{r.label}</Link></li>)}</ul>
        </>
      )}
      <p><Link href="/">Find the right AI tool for your task →</Link></p>
      <section className="signup"><h2>Get one AI trick a week</h2><p>5 minutes, every week. Free.</p><SignupForm source={`guide:${g.slug}`} /></section>
    </article>
  );
}
