import Link from "next/link";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { unstable_cache } from "next/cache";
import { tooManyHits } from "@/lib/memory-limit";
import { PROMPT_CATEGORIES, getPromptCategory } from "@/lib/prompt-categories";
import { searchPrompts } from "@/lib/prompt-store";
import { getPromptStats } from "@/lib/prompt-store";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, itemListJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";
import PromptsSearch from "@/components/PromptsSearch";
import PromptCard from "@/components/PromptCard";

export const revalidate = 3600;

const cachedStats = unstable_cache(() => getPromptStats(), ["prompt-stats-v1"], { revalidate: 3600 });
const cachedSearch = unstable_cache(
  (q: string, cursor: string) => searchPrompts(q, cursor || null),
  ["prompt-search-v1"],
  { revalidate: 300 },
);

function categoryNames(): string {
  return PROMPT_CATEGORIES.map((c) => c.label).join(", ").replace(/, ([^,]*)$/, " and $1");
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string; cursor?: string }> }): Promise<Metadata> {
  const sp = await searchParams;
  const stats = await cachedStats();
  const free = stats.freeCount.toLocaleString("en-IN");
  const count = PROMPT_CATEGORIES.length;
  const querying = Boolean((sp.q || "").trim() || sp.cursor);
  return {
    title: `${free} free copy-ready AI prompts for beginners`,
    description: `${free} free original prompts in ${count} categories — ${categoryNames()}. Copy one, paste it into any AI tool, and get a useful answer. Free, no sign-up. Each category also has a 1,000-prompt pack for ₹999.`,
    alternates: { canonical: "/prompts" },
    robots: querying ? { index: false, follow: true } : undefined,
    openGraph: {
      title: `${free} free copy-ready AI prompts for beginners`,
      description: `${free} free original prompts in ${count} categories. Copy one into any AI tool and go — plus 1,000-prompt packs for ₹999.`,
      images: [{ url: "/opengraph-image", alt: `${free} free AI prompts for beginners — copy one into any AI tool` }],
    },
  };
}

function href(q: string, cursor: string | null): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (cursor) params.set("cursor", cursor);
  const s = params.toString();
  return s ? `/prompts?${s}` : "/prompts";
}

export default async function PromptsPage({ searchParams }: { searchParams: Promise<{ q?: string; cursor?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 80);
  const cursor = sp.cursor || "";
  const stats = await cachedStats();
  const ip = ((await headers()).get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const limited = q.length >= 2 && tooManyHits(`prompts:${ip}`, 40, 60_000);
  const results = q.length >= 2 && !limited ? await cachedSearch(q, cursor) : null;
  const crumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Prompts", url: `${SITE_URL}/prompts` },
  ];
  return (
    <div>
      <JsonLd data={itemListJsonLd(PROMPT_CATEGORIES.map((c) => ({ name: `${c.label} prompts`, url: `${SITE_URL}/prompts/${c.slug}` })))} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <p className="crumbs"><Link href="/">Home</Link> / Prompts</p>
      <div className="prose">
        <h1>{stats.freeCount.toLocaleString("en-IN")} free prompts that work in any AI</h1>
        <p className="muted" style={{ fontSize: 19 }}>
          Copy a prompt, paste it into ChatGPT, Claude, Gemini or any other AI tool, and replace the [bracketed] parts with your own details. No sign-up, no payment — just useful words. Want more? Every category has a 1,000-prompt pack for ₹999.
        </p>
      </div>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{PROMPT_CATEGORIES.length}</b><span>categories</span></div>
        <div className="stat"><b>{stats.totalCount.toLocaleString("en-IN")}</b><span>prompts in total</span></div>
        <div className="stat"><b>{stats.freeCount.toLocaleString("en-IN")}</b><span>free to copy now</span></div>
        <div className="stat"><b>₹999</b><span>per 1,000-prompt pack</span></div>
      </div>
      <PromptsSearch freeCount={stats.freeCount} query={q} />
      {q.length >= 2 && (
        <div aria-live="polite">
          {limited ? (
            <p className="note err">Too many searches. Wait a minute and try again.</p>
          ) : results?.failed ? (
            <p className="note err">That search took too long. Try a more specific word.</p>
          ) : (
            <>
              <p className="muted" style={{ fontSize: 14 }}>
                Showing {results?.prompts.length ?? 0} matching prompts
              </p>
              {results && results.prompts.length === 0 ? (
                <p>No prompts match that yet. Try another word, or browse a category below.</p>
              ) : (
                <div className="grid">
                  {results?.prompts.map((p) => (
                    <div key={p.id}>
                      <PromptCard prompt={p} />
                      <p style={{ fontSize: 13, margin: "6px 0 0" }}>
                        <Link href={`/prompts/${p.category}`}>{getPromptCategory(p.category)?.label}</Link>
                      </p>
                    </div>
                  ))}
                </div>
              )}
              {(results?.hasPrev || results?.nextCursor) && (
                <p className="row">
                  {results.hasPrev ? <Link href={href(q, results.prevCursor)}>← Previous</Link> : null}
                  {results.hasPrev && results.nextCursor ? <span aria-hidden="true">·</span> : null}
                  {results.nextCursor ? <Link href={href(q, results.nextCursor)}>More matching prompts →</Link> : null}
                </p>
              )}
            </>
          )}
        </div>
      )}
      <h2 className="sec">Browse by category</h2>
      <div className="grid">
        {PROMPT_CATEGORIES.map((c) => (
          <article key={c.slug} className="card">
            <Link href={`/prompts/${c.slug}`} className="card-link">
              <h3>{c.emoji} {c.label}</h3>
              {c.caption ? <p className="muted" style={{ fontStyle: "italic" }}>{c.caption}</p> : null}
              <p>{c.blurb}</p>
              <small className="muted">25 free prompts →</small>
              <br />
              <small className="muted">1,000-prompt pack — ₹999</small>
            </Link>
          </article>
        ))}
        <article className="card featured">
          <Link href="/prompts/generator" className="card-link">
            <h3>Make your own prompt →</h3>
            <p>Pick a role and say what you want. The generator builds a ready-to-copy prompt for you — free, no sign-up.</p>
          </Link>
        </article>
      </div>
      <div className="prose">
        <h2>How to use these prompts</h2>
        <ul>
          <li><b>Copy</b> a prompt with the button under it.</li>
          <li><b>Paste</b> it into your favourite AI tool.</li>
          <li><b>Replace</b> anything in [square brackets] with your own details.</li>
          <li><b>Ask a follow-up</b> if the first answer is not quite right — “make it shorter”, “use Indian examples”, “explain it simply”.</li>
        </ul>
        <p>New to AI? Start with our <Link href="/learn">5-minute beginner guides</Link> first.</p>
      </div>
    </div>
  );
}
