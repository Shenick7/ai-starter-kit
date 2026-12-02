import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { getBrowseCategory, categoryPreviewSamples, categoryPreviewTitles, listCategoryPrompts } from "@/lib/prompt-store";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, itemListJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";
import PromptCard from "@/components/PromptCard";
import PackBuyPanel from "@/components/PackBuyPanel";

export const revalidate = 3600;

const cachedList = unstable_cache(
  (category: string, cursor: string) => listCategoryPrompts(category, cursor || null),
  ["prompt-category-v1"],
  { revalidate: 3600, tags: ["prompt-category"] },
);
const cachedPreview = unstable_cache(
  (category: string) => categoryPreviewTitles(category, 5),
  ["prompt-preview-v1"],
  { revalidate: 3600, tags: ["prompt-preview"] },
);

const cachedSamples = unstable_cache(
  (category: string) => categoryPreviewSamples(category, 3),
  ["prompt-preview-samples-v1"],
  { revalidate: 3600, tags: ["prompt-preview"] },
);

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ cursor?: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const cursor = (await searchParams).cursor;
  const c = await getBrowseCategory(category);
  if (!c) return {};
  return {
    title: `25 free ${c.name} prompts that work in any AI`,
    description: `25 free original ${c.name.toLowerCase()} prompts for beginners. ${c.blurb} Copy one and paste it into ChatGPT, Claude, Gemini or any AI tool. Free, no sign-up. The full 1,000-prompt pack is ₹999.`,
    alternates: { canonical: `/prompts/${c.slug}` },
    robots: cursor ? { index: false, follow: true } : undefined,
        openGraph: { title: `25 free ${c.name} prompts`, description: c.blurb, url: `${SITE_URL}/prompts/${c.slug}` },
  };
}

const CATEGORY_NOTES: Record<string, string> = {
  legal: "These are starting drafts for everyday letters and documents, not legal advice. For anything important, check with a lawyer.",
  health: "These prompts give general information only, not medical advice. Always check with a doctor for health decisions.",
};

function pageHref(slug: string, cursor: string | null): string {
  return cursor ? `/prompts/${slug}?cursor=${encodeURIComponent(cursor)}` : `/prompts/${slug}`;
}

export default async function PromptCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { category } = await params;
  const cursor = (await searchParams).cursor || "";
  const c = await getBrowseCategory(category);
  if (!c) notFound();
  const [page, previewTitles, previewSamples] = await Promise.all([cachedList(c.slug, cursor), cachedPreview(c.slug), cachedSamples(c.slug)]);
  const crumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Prompts", url: `${SITE_URL}/prompts` },
    { name: c.name, url: `${SITE_URL}/prompts/${c.slug}` },
  ];
  return (
    <div>
      <JsonLd data={itemListJsonLd(page.prompts.map((p) => ({ name: p.title, url: `${SITE_URL}/prompts/${c.slug}` })))} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link> / {c.name}</p>
      <div className="prose">
        <h1>{c.emoji} {c.name} prompts</h1>
        <p className="muted" style={{ fontSize: 19 }}>{c.blurb}</p>
        <p>
          These prompts work in any AI — ChatGPT, Claude, Gemini and others. Copy one, paste it into your favourite AI tool, and replace the [bracketed] parts with your own details.
        </p>
        <p>
          The 25 prompts below are free. Want all 1,000 {c.name.toLowerCase()} prompts? The full pack is ₹999 — see below.
        </p>
        {CATEGORY_NOTES[c.slug] && <p className="note ok">{CATEGORY_NOTES[c.slug]}</p>}
      </div>
      <div className="chips" aria-label="Prompt filter">
        <span className="chip on" aria-current="true">Free</span>
      </div>
      {page.failed ? (
        <p className="note err">These prompts are taking too long to load. Please try again.</p>
      ) : (
        <div className="grid">
          {page.prompts.map((p) => (
            <PromptCard key={p.id} prompt={p} />
          ))}
        </div>
      )}
      {(page.hasPrev || page.nextCursor) && (
        <p className="row">
          {page.hasPrev ? <Link href={pageHref(c.slug, page.prevCursor)}>← Previous</Link> : null}
          {page.hasPrev && page.nextCursor ? <span aria-hidden="true">·</span> : null}
          {page.nextCursor ? <Link href={pageHref(c.slug, page.nextCursor)}>Next 25 free prompts →</Link> : null}
        </p>
      )}
      <PackBuyPanel label={c.name} previewTitles={previewTitles} previewSamples={previewSamples} />
      <div className="prose">
        <h2>More prompts</h2>
        <p>
          <Link href="/prompts">Browse categories →</Link> · <Link href="/prompts/generator">Make your own prompt →</Link>
        </p>
      </div>
    </div>
  );
}
