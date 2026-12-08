import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getBrowseCategory, listCategoryPrompts } from "@/lib/prompt-store";
import PromptCard from "@/components/PromptCard";
import { categoryStatus } from "@/lib/seo-http";

// Extra free prompts past the first 25. Dynamic and noindex so the category
// page itself can stay cached. Canonical points at the category URL.
export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  if (categoryStatus(category, true) === 404) notFound();
  const c = await getBrowseCategory(category);
  if (!c) notFound();
  return {
    title: `More free ${c.name} prompts`,
    robots: { index: false, follow: true },
    alternates: { canonical: `/prompts/${c.slug}` },
  };
}

export default async function MoreFreePrompts({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { category } = await params;
  const cursor = ((await searchParams).cursor || "").trim();
  if (categoryStatus(category, true) === 404) notFound();
  const c = await getBrowseCategory(category);
  if (!c) notFound();
  const head = await listCategoryPrompts(c.slug, null);
  const start = cursor || head.nextCursor;
  if (!start) notFound();
  const page = cursor ? await listCategoryPrompts(c.slug, cursor) : await listCategoryPrompts(c.slug, start);
  return (
    <div>
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link> / <Link href={`/prompts/${c.slug}`}>{c.name}</Link> / More</p>
      <div className="prose">
        <h1>More free {c.name} prompts</h1>
        <p className="muted">These are extra free prompts. The main category page stays the indexed URL.</p>
      </div>
      {page.failed ? <p className="note err">These prompts are taking too long to load. Please try again.</p> : (
        <div className="grid">
          {page.prompts.map((p) => <PromptCard key={p.id} prompt={p} />)}
        </div>
      )}
      <p className="row">
        <Link href={`/prompts/${c.slug}`}>← {c.name} prompts</Link>
        {page.nextCursor ? <Link href={`/prompts/${c.slug}/more?cursor=${encodeURIComponent(page.nextCursor)}`}>Next 25 free prompts →</Link> : null}
      </p>
    </div>
  );
}
