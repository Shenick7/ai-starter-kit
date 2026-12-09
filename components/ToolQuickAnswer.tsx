import Link from "next/link";
import { CHECKED_ON, type ToolExtra } from "@/lib/tool-extras";

export default function ToolQuickAnswer({ extra }: { extra: ToolExtra }) {
  return (
    <section aria-labelledby="quick-answer">
      <h2 id="quick-answer">{extra.heading}</h2>
      <div className="box">
        <p><b>{extra.answer}</b></p>
        <ul>{extra.points.map((p) => <li key={p}>{p}</li>)}</ul>
        <p className="muted" style={{ fontSize: 14 }}>
          Checked {CHECKED_ON}. Sources:{" "}
          {extra.sources.map((s, i) => (
            <span key={s.url}>{i > 0 ? " · " : ""}<a href={s.url} rel="nofollow noopener" target="_blank">{s.label}</a></span>
          ))}
          . Plans change; confirm before you pay.
        </p>
      </div>
      <h3>Start in 3 steps</h3>
      <ol>{extra.howToStart.map((s) => <li key={s}>{s}</li>)}</ol>
    </section>
  );
}

export function ToolReadNext({ extra }: { extra: ToolExtra }) {
  return (
    <section aria-labelledby="read-next">
      <h2 id="read-next">Read next</h2>
      <ul>{extra.links.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>
    </section>
  );
}
