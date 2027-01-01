import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { groupCollectionJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";
import { formatExact, groupDescription, isGenericBlurb } from "@/lib/seo-counts";
import { GROUP_PAGE_SIZE, type SeoCategoryCard, type SeoGroup } from "@/lib/seo-queries";

export default function PromptGroupPage({ group, page, categories }: { group: SeoGroup; page: number; categories: SeoCategoryCard[] }) {
  const pageCount = Math.ceil(group.categories / GROUP_PAGE_SIZE);
  const description = groupDescription(group.name, group.blurb, group.categories);
  const path = page <= 1 ? `/prompts/groups/${group.slug}` : `/prompts/groups/${group.slug}/${page}`;
  const url = `${SITE_URL}${path}`;
  const crumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Prompts", url: `${SITE_URL}/prompts` },
    { name: group.name, url: `${SITE_URL}/prompts/groups/${group.slug}` },
  ];
  const prev = page > 2 ? `/prompts/groups/${group.slug}/${page - 1}` : page === 2 ? `/prompts/groups/${group.slug}` : null;
  const next = page < pageCount ? `/prompts/groups/${group.slug}/${page + 1}` : null;
  return (
    <div>
      <JsonLd data={groupCollectionJsonLd({
        url,
        name: `${group.name} AI prompts`,
        description,
        crumbs,
        items: categories.map((c) => ({ name: `${c.name} AI prompts`, url: `${SITE_URL}/prompts/${c.slug}` })),
      })} />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link> / {group.name}</p>
      <div className="prose">
        <h1><span aria-hidden="true">{group.emoji} </span>{group.name} AI prompts</h1>
        <p className="muted" style={{ fontSize: 19 }}>{group.blurb}</p>
        <p>
          Browse {formatExact(group.categories)} {group.name} prompt categories. Every prompt is free to copy into ChatGPT, Claude or Gemini. No sign-up.
          {pageCount > 1 ? ` Page ${page} of ${pageCount}.` : ""}
        </p>
      </div>
      <div className="grid">
        {categories.map((c) => (
          <article key={c.slug} className="card">
            <Link href={`/prompts/${c.slug}`} className="card-link">
              <h3><span aria-hidden="true">{c.emoji} </span>{c.name}</h3>
              {c.caption ? <p className="muted" style={{ fontStyle: "italic" }}>{c.caption}</p> : null}
              {!isGenericBlurb(c.blurb) ? <p>{c.blurb}</p> : null}
              <small className="muted">{formatExact(c.promptCount)} prompts · free</small>
            </Link>
          </article>
        ))}
      </div>
      {(prev || next) && (
        <p className="row">
          {prev ? <Link href={prev}>← Previous</Link> : null}
          {next ? <Link href={next}>Next →</Link> : null}
        </p>
      )}
    </div>
  );
}
