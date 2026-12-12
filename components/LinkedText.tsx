import Link from "next/link";
import type { ReactNode } from "react";

// FAQ answers are plain text (they also feed structured data), and some name
// a page as "the live counts (/largest-ai-prompt-library)". On the page we
// show the words as a link and hide the raw path.
const PATH = /([A-Za-z][A-Za-z ]*?) \((\/[a-z0-9/-]*)\)/g;

export default function LinkedText({ text }: { text?: string | null }) {
  if (typeof text !== "string") return null;
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(PATH)) {
    const phrase = m[1];
    const lead = /^(?:.*?\b(?:See|see|and) )?/.exec(phrase)?.[0] ?? "";
    const words = phrase.slice(lead.length);
    out.push(text.slice(last, m.index), lead, <Link key={m.index} href={m[2]}>{words}</Link>);
    last = (m.index ?? 0) + m[0].length;
  }
  out.push(text.slice(last));
  return <>{out}</>;
}
