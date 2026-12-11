import Link from "next/link";
import { categoryPromptHref } from "@/lib/prompt-paging";

export default function PromptPager({ slug, page, pageCount }: { slug: string; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  const prev = page > 1 ? categoryPromptHref(slug, page - 1) : null;
  const next = page < pageCount ? categoryPromptHref(slug, page + 1) : null;
  return (
    <nav className="pager" aria-label="Prompt pages">
      {prev ? <Link href={prev} rel="prev">← Previous</Link> : <span className="muted">← Previous</span>}
      <span>Page {page} of {pageCount}</span>
      {next ? <Link href={next} rel="next">Next →</Link> : <span className="muted">Next →</span>}
    </nav>
  );
}
