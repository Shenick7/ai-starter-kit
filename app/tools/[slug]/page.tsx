import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CATEGORIES } from "@/lib/tools";
import { getEntries, getEntry } from "@/lib/db";
import { VerdictPill } from "@/components/ToolCard";
import ToolCard from "@/components/ToolCard";
import FaqBlock from "@/components/Faq";
import { toolFaqs } from "@/lib/faq";
import { mergeFaqs, toolExtra } from "@/lib/tool-extras";
import ToolQuickAnswer, { ToolReadNext } from "@/components/ToolQuickAnswer";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, faqJsonLd, softwareApplicationJsonLd } from "@/lib/jsonld";
import { SITE_URL, SITE_NAME, FREE_PLAN_LAST_CHECKED } from "@/lib/util";
import { toolSeoTitle, toolSeoDescription } from "@/lib/tool-seo";
import { listingLastChecked } from "@/lib/listing-corrections";
import { isDbUnavailable } from "@/lib/db-unavailable";
import DatabaseUnavailable from "@/components/DatabaseUnavailable";

export const revalidate = 604800;
export async function generateStaticParams() { return (await getEntries()).map((e) => ({ slug: e.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = await getEntry((await params).slug);
  if (!t) return {};
  return { title: toolSeoTitle(t.slug, t.name), description: toolSeoDescription(t.slug, t.name, t.tagline), alternates: { canonical: `/tools/${t.slug}` }, openGraph: { url: `${SITE_URL}/tools/${t.slug}`, type: "website", siteName: SITE_NAME } };
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let t;
  try {
    t = await getEntry(slug);
  } catch (e) {
    if (isDbUnavailable(e)) return <DatabaseUnavailable />;
    throw e;
  }
  if (!t) notFound();
  const cat = CATEGORIES.find((c) => c.slug === t.categories[0]);
  const related = (await getEntries()).filter((e) => e.slug !== t.slug && e.categories.includes(t.categories[0])).slice(0, 3);
  const crumbs = [
    { name: "Home", url: SITE_URL },
    ...(cat ? [{ name: cat.label, url: `${SITE_URL}/category/${cat.slug}` }] : []),
    { name: t.name, url: `${SITE_URL}/tools/${t.slug}` },
  ];
  const extra = toolExtra(t.slug);
  const faqs = extra ? mergeFaqs(extra.faqs, toolFaqs(t)) : toolFaqs(t);
  return (
    <div className="prose">
      <JsonLd data={softwareApplicationJsonLd(t, cat?.label ?? "AI tools")} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd data={faqJsonLd(faqs)} />
      <p className="crumbs"><Link href="/">Home</Link> / {cat && <Link href={`/category/${cat.slug}`}>{cat.label}</Link>}</p>
      {cat && <p className="for">Best for: {cat.blurb}</p>}
      <h1>{t.name}</h1>
      <p className="muted" style={{ fontSize: 19 }}>{t.tagline}</p>
      <div className="row"><VerdictPill v={t.verdict} /><a className="btn" href={`/go/${t.slug}`} rel="sponsored ugc nofollow">Open {t.name} ↗</a></div>
      {t.affiliateUrl && <p className="muted" style={{ fontSize: 14 }}>Partner link (#ad): if you sign up or pay through this link, we earn a commission at no extra cost to you. It never affects our free-plan verdict above.</p>}
      {extra ? <ToolQuickAnswer extra={extra} /> : null}
      {t.what && t.what.trim() !== t.tagline.trim() ? <><h2>What it is</h2><p>{t.what}</p></> : null}
      {t.start?.length ? <><h2>How to start in 5 minutes</h2><ol>{t.start.map((s, i) => <li key={i}>{s}</li>)}</ol></> : null}
      <h2>Is the free plan enough?</h2>
      <div className="box"><p><b>{t.verdictNote}</b></p><p>{t.freePlan}</p>
        <p className="muted" style={{ fontSize: 14 }}>Source: <a href={t.sourceUrl} rel="nofollow noopener" target="_blank">{t.name}'s own pricing page</a>, checked {listingLastChecked(t.slug, FREE_PLAN_LAST_CHECKED)}. Plans change; confirm before you pay.</p></div>
      {related.length > 0 && <><h2>Similar tools</h2><div className="grid">{related.map((r) => <ToolCard key={r.slug} t={r} />)}</div></>}
      <FaqBlock faqs={faqs} />
      {extra ? <ToolReadNext extra={extra} /> : null}
    </div>
  );
}
