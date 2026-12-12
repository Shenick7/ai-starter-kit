"use client";
import { useState } from "react";
import type { Prompt } from "@/lib/prompt-types";
import { GEMINI_APP_URL, chatGptUrl, claudeUrl, grokUrl } from "@/lib/ai-launch";
import { useSavedPrompts } from "@/components/useSavedPrompts";

// One prompt with Copy and one-click launch buttons. Works without sign-up.
export function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => fallbackCopy(text),
    );
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    return true;
  } catch {
    return false;
  }
}

function LaunchLink({ href, label }: { href: string; label: string }) {
  return (
    <a className="chip-btn" href={href} target="_blank" rel="noopener noreferrer" aria-label={`Open in ${label}`}>
      {label}
    </a>
  );
}

export default function PromptCard({ prompt }: { prompt: Prompt }) {
  const [copied, setCopied] = useState(false);
  const [geminiNote, setGeminiNote] = useState<string | null>(null);
  const { saved, toggle } = useSavedPrompts();
  const isSaved = saved.some((p) => p.text === prompt.text);
  async function onCopy() {
    const ok = await copyText(prompt.text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }
  async function onGemini() {
    const ok = await copyText(prompt.text);
    setGeminiNote(ok ? "Copied — paste in Gemini" : "Couldn’t copy. Select the prompt and paste it in Gemini.");
    window.setTimeout(() => setGeminiNote(null), 2500);
    if (ok) window.open(GEMINI_APP_URL, "_blank", "noopener,noreferrer");
  }
  return (
    <article className="card">
      <h3>{prompt.title}</h3>
      {prompt.useCase ? <p className="muted" style={{ fontSize: 13 }}>Use: {prompt.useCase}</p> : null}
      <p className="prompt">{prompt.text}</p>
      <div className="prompt-actions">
        <button type="button" className={`btn ghost copybtn${copied ? " copied" : ""}`} onClick={onCopy} aria-label={`Copy prompt: ${prompt.title}`}>
          {copied ? "Copied!" : "Copy"}
        </button>
        <button
          type="button"
          className={`btn ghost savebtn${isSaved ? " saved" : ""}`}
          onClick={() => toggle(prompt)}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove from saved: ${prompt.title}` : `Save prompt: ${prompt.title}`}
          title={isSaved ? "Saved in this browser. Click to remove." : "Save to your list in this browser"}
        >
          {isSaved ? "★ Saved" : "☆ Save"}
        </button>
        <div className="launch">
          <span className="launch-label">Open in</span>
          <LaunchLink href={chatGptUrl(prompt.text)} label="ChatGPT" />
          <LaunchLink href={claudeUrl(prompt.text)} label="Claude" />
          <LaunchLink href={grokUrl(prompt.text)} label="Grok" />
          <button type="button" className="chip-btn" onClick={onGemini} aria-label="Open in Gemini">
            Gemini
          </button>
        </div>
      </div>
      {geminiNote ? <p className="prompt-toast" role="status">{geminiNote}</p> : null}
    </article>
  );
}
