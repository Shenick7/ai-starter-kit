"use client";
import { useMemo, useState } from "react";
import type { Prompt } from "@/lib/prompt-types";
import { GEMINI_APP_URL, chatGptUrl, claudeUrl, grokUrl } from "@/lib/ai-launch";
import { useSavedPrompts } from "@/components/useSavedPrompts";
import { fillBlanks, findBlanks } from "@/lib/blanks";
import { useBlankValues } from "@/components/useBlankValues";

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

// example: a worked answer for a made-up sample shop, shown folded under the
// buttons so people can see what they will get before they try it.
export default function PromptCard({ prompt, example }: { prompt: Prompt; example?: string }) {
  const [copied, setCopied] = useState(false);
  const [geminiNote, setGeminiNote] = useState<string | null>(null);
  const { saved, toggle } = useSavedPrompts();
  const isSaved = saved.some((p) => p.text === prompt.text);
  const blanks = useMemo(() => findBlanks(prompt.text), [prompt.text]);
  const { values, set: setValue, clear: clearValues } = useBlankValues();
  const text = useMemo(() => fillBlanks(prompt.text, values), [prompt.text, values]);
  const filled = blanks.filter((l) => values[l.toLowerCase()]?.trim()).length;
  async function onCopy() {
    const ok = await copyText(text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }
  async function onGemini() {
    const ok = await copyText(text);
    setGeminiNote(ok ? "Copied — paste in Gemini" : "Couldn’t copy. Select the prompt and paste it in Gemini.");
    window.setTimeout(() => setGeminiNote(null), 2500);
    if (ok) window.open(GEMINI_APP_URL, "_blank", "noopener,noreferrer");
  }
  return (
    <article className="card">
      <h3>{prompt.title}</h3>
      {prompt.useCase ? <p className="muted" style={{ fontSize: 13 }}>Use: {prompt.useCase}</p> : null}
      <p className="prompt">{text}</p>
      {blanks.length ? (
        <details className="blanks">
          <summary>
            Fill in your details ({blanks.length})
            {filled ? <span className="blanks-filled"> · {filled} filled</span> : null}
          </summary>
          <div className="blanks-grid">
            {blanks.map((label) => (
              <label key={label}>
                <span>{label}</span>
                <input
                  type="text"
                  value={values[label.toLowerCase()] ?? ""}
                  onChange={(e) => setValue(label, e.target.value)}
                  placeholder={label}
                  maxLength={120}
                  autoComplete="off"
                />
              </label>
            ))}
          </div>
          <p className="muted" style={{ fontSize: 12, margin: 0 }}>
            Saved only in this browser, so the same blanks fill in on every prompt. Copy and the Open buttons use your words.{" "}
            {blanks.some((l) => values[l.toLowerCase()]) ? (
              <button type="button" className="linkbtn" onClick={clearValues}>Clear my details</button>
            ) : null}
          </p>
        </details>
      ) : null}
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
          <LaunchLink href={chatGptUrl(text)} label="ChatGPT" />
          <LaunchLink href={claudeUrl(text)} label="Claude" />
          <LaunchLink href={grokUrl(text)} label="Grok" />
          <button type="button" className="chip-btn" onClick={onGemini} aria-label="Open in Gemini">
            Gemini
          </button>
        </div>
      </div>
      {geminiNote ? <p className="prompt-toast" role="status">{geminiNote}</p> : null}
      {example ? (
        <details className="example">
          <summary>See an example answer</summary>
          <p className="example-text">{example}</p>
          <p className="muted" style={{ fontSize: 12, margin: 0 }}>For a made-up sample shop. Your answer will use your own details.</p>
        </details>
      ) : null}
    </article>
  );
}
