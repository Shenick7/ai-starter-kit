import Link from "next/link";
import PromptCard from "@/components/PromptCard";
import type { PriorityContent } from "@/lib/priority-content";
import type { SeoCategoryCard } from "@/lib/seo-queries";
import { formatExact } from "@/lib/seo-counts";

// Sections that only render on priority categories. Everything shown comes
// from lib/priority-content.ts, which reads the category's own prompts.

export function PriorityIntro({ name, content }: { name: string; content: PriorityContent }) {
  return (
    <section aria-labelledby="priority-about">
      <div className="prose">
        <h2 id="priority-about">About these {name.toLowerCase()} prompts</h2>
        {content.intro.map((p, i) => <p key={i}>{p}</p>)}
        {content.audience ? <p>{content.audience}</p> : null}
      </div>
      <h2 className="sec">Start with these 5 {name.toLowerCase()} prompts</h2>
      <div className="grid">
        {content.best.map((b) => (
          <div key={b.prompt.id}>
            <PromptCard prompt={b.prompt} />
            <small className="muted">{b.why}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

export function PriorityFooter({ name, content, related }: { name: string; content: PriorityContent; related: SeoCategoryCard[] }) {
  return (
    <section aria-labelledby="priority-faq">
      <div className="prose">
        <h2 id="priority-faq">{name} prompts: questions</h2>
        {content.faqs.map((f) => (
          <div key={f.q}>
            <h3>{f.q}</h3>
            <p>{f.a}</p>
          </div>
        ))}
      </div>
      {related.length > 0 && (
        <>
          <h2 className="sec">Related popular categories</h2>
          <div className="grid">
            {related.map((r) => (
              <article key={r.slug} className="card">
                <Link href={`/prompts/${r.slug}`} className="card-link">
                  <h3><span aria-hidden="true">{r.emoji} </span>{r.name}</h3>
                  <small className="muted">{formatExact(r.promptCount)} prompts · free</small>
                </Link>
              </article>
            ))}
          </div>
        </>
      )}
      <p><Link href="/prompts/popular">All popular prompt categories →</Link></p>
    </section>
  );
}
