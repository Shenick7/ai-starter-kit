"use client";
import { useState } from "react";
import type { GiftKit } from "@/lib/gift-kits";
import { copyText } from "@/components/PromptCard";

// One gift prompt: what it does, what you get, and Copy / Download buttons.
// The full prompt sits behind "Show the prompt" so the page stays short.
export default function GiftKitCard({ kit }: { kit: GiftKit }) {
  const [copied, setCopied] = useState(false);
  async function onCopy() {
    const ok = await copyText(kit.prompt);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }
  return (
    <article className="card" id={kit.slug}>
      <h3>
        <span aria-hidden="true">{kit.emoji} </span>
        {kit.title}
      </h3>
      <p>{kit.oneLiner}</p>
      <ul style={{ margin: "4px 0", paddingLeft: 20, fontSize: 14.5 }}>
        {kit.youGet.map((g) => (
          <li key={g}>{g}</li>
        ))}
      </ul>
      <p className="muted" style={{ fontSize: 13 }}>Works best in: {kit.bestIn}</p>
      <div className="prompt-actions" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" className={`btn copybtn${copied ? " copied" : ""}`} onClick={onCopy} aria-label={`Copy the full prompt: ${kit.title}`}>
          {copied ? "Copied!" : "Copy the prompt"}
        </button>
        <a className="btn ghost" href={`/gift/download/${kit.slug}`} download={`aikitstart-${kit.slug}.txt`}>
          Download (.txt)
        </a>
      </div>
      <details>
        <summary style={{ cursor: "pointer", fontWeight: 700 }}>Show the prompt</summary>
        <p className="prompt" style={{ whiteSpace: "pre-wrap", marginTop: 8 }}>{kit.prompt}</p>
      </details>
    </article>
  );
}
