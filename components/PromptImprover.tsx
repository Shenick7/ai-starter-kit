"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  EXAMPLE_PROMPTS,
  PROMPT_GOALS,
  PROMPT_TONES,
  TARGET_AIS,
  improvePrompt,
  parseShareParams,
  shareHref,
  type PromptGoal,
  type PromptTone,
  type TargetAi,
} from "@/lib/prompt-improver";

const GOAL_LABEL: Record<PromptGoal, string> = {
  work: "Work",
  coding: "Coding",
  study: "Study",
  content: "Content",
  travel: "Travel",
  business: "Business",
};

const TONE_LABEL: Record<PromptTone, string> = {
  direct: "Direct",
  friendly: "Friendly",
  executive: "Executive",
  "step-by-step": "Step-by-step",
};

const AI_LABEL: Record<TargetAi, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  perplexity: "Perplexity",
  grok: "Grok",
  gemini: "Gemini",
};

async function copyWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the older execCommand path.
    }
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="pi-score">
      <div className="pi-score-top">
        <span>{label}</span>
        <b>{value}/100</b>
      </div>
      <div className="pi-bar" aria-hidden="true">
        <span style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default function PromptImprover() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const initial = parseShareParams(searchParams);

  const [rawPrompt, setRawPrompt] = useState(initial.rawPrompt);
  const [goal, setGoal] = useState<PromptGoal>(initial.goal);
  const [tone, setTone] = useState<PromptTone>(initial.tone);
  const [targetAi, setTargetAi] = useState<TargetAi>(initial.targetAi);
  const [copied, setCopied] = useState<"prompt" | "share" | null>(null);
  const [copyFailed, setCopyFailed] = useState<"prompt" | "share" | null>(null);
  const [manualShareUrl, setManualShareUrl] = useState<string | null>(null);
  const [geminiHint, setGeminiHint] = useState(false);

  const hasPrompt = rawPrompt.trim().length > 0;
  const result = useMemo(
    () => improvePrompt({ rawPrompt, goal, tone, targetAi }),
    [rawPrompt, goal, tone, targetAi],
  );
  const afterScore = hasPrompt ? result.after.total : 0;
  const added = hasPrompt ? result.added : [];

  useEffect(() => {
    const next = parseShareParams(searchParams);
    setRawPrompt(next.rawPrompt);
    setGoal(next.goal);
    setTone(next.tone);
    setTargetAi(next.targetAi);
  }, [searchParams]);

  function applyExample(id: string) {
    const example = EXAMPLE_PROMPTS.find((e) => e.id === id);
    if (!example) return;
    setRawPrompt(example.rawPrompt);
    setGoal(example.goal);
    setTone(example.tone);
    setTargetAi(example.targetAi);
    setCopied(null);
    setCopyFailed(null);
    setManualShareUrl(null);
  }

  async function copy(kind: "prompt" | "share", text: string) {
    const ok = await copyWithFallback(text);
    if (ok) {
      setCopied(kind);
      setCopyFailed(null);
      if (kind === "share") setManualShareUrl(null);
      window.setTimeout(() => setCopied((cur) => (cur === kind ? null : cur)), 2000);
    } else {
      setCopied(null);
      setCopyFailed(kind);
      if (kind === "share") setManualShareUrl(text);
    }
  }

  function shareUrl() {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://aikitstart.com";
    return `${origin}${shareHref(pathname, { rawPrompt, goal, tone, targetAi })}`;
  }

  async function copyShareLink() {
    await copy("share", shareUrl());
  }

  async function openSelectedAi() {
    if (result.selectedLaunch.requiresManualPaste) {
      const ok = await copyWithFallback(result.upgradedPrompt);
      setGeminiHint(true);
      if (!ok) setCopyFailed("prompt");
      window.open(result.selectedLaunch.url, "_blank", "noopener,noreferrer");
      return;
    }
    window.open(result.selectedLaunch.url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="pi">
      <form
        className="f pi-form"
        onSubmit={(e) => {
          e.preventDefault();
        }}
      >
        <label>
          Your rough prompt
          <textarea
            value={rawPrompt}
            onChange={(e) => setRawPrompt(e.target.value)}
            rows={5}
            maxLength={4000}
            placeholder="e.g. Write a leave email to my manager"
            aria-label="Your rough prompt"
          />
        </label>
        <div className="row" aria-label="Example prompts">
          {EXAMPLE_PROMPTS.map((example) => (
            <button key={example.id} type="button" className="chip" onClick={() => applyExample(example.id)}>
              {example.label}
            </button>
          ))}
        </div>
        <div className="pi-controls">
          <label>
            Goal
            <select value={goal} onChange={(e) => setGoal(e.target.value as PromptGoal)}>
              {PROMPT_GOALS.map((id) => (
                <option key={id} value={id}>{GOAL_LABEL[id]}</option>
              ))}
            </select>
          </label>
          <label>
            Tone
            <select value={tone} onChange={(e) => setTone(e.target.value as PromptTone)}>
              {PROMPT_TONES.map((id) => (
                <option key={id} value={id}>{TONE_LABEL[id]}</option>
              ))}
            </select>
          </label>
          <label>
            Target AI
            <select value={targetAi} onChange={(e) => setTargetAi(e.target.value as TargetAi)}>
              {TARGET_AIS.map((id) => (
                <option key={id} value={id}>{AI_LABEL[id]}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
          Runs in your browser. Nothing is saved or sent. Scores are a checklist, not an AI grade.
        </p>
      </form>

      <div className="pi-scores" aria-live="polite">
        <ScoreBar label="Before" value={result.before.total} />
        <ScoreBar label="After" value={afterScore} />
      </div>

      {added.length ? (
        <div className="row pi-badges" aria-label="What the upgrade added">
          {added.map((badge) => (
            <span key={badge} className="pill v-yes">{badge}</span>
          ))}
        </div>
      ) : null}

      <div className="box pi-result">
        <h2 style={{ marginTop: 0 }}>Upgraded prompt</h2>
        <p className="prompt">{hasPrompt ? result.upgradedPrompt : "Paste a rough prompt or tap an example to see the upgrade."}</p>
        <div className="prompt-actions">
          <button type="button" className="btn" disabled={!hasPrompt} onClick={() => copy("prompt", result.upgradedPrompt)}>
            {copied === "prompt" ? "Copied ✓" : "Copy upgraded prompt"}
          </button>
          <button type="button" className="btn ghost" disabled={!hasPrompt} onClick={openSelectedAi}>
            Open in {AI_LABEL[targetAi]} ↗
          </button>
          <button type="button" className="btn ghost" onClick={() => void copyShareLink()}>
            {copied === "share" ? "Link copied ✓" : "Copy shareable link"}
          </button>
        </div>
        <p className="muted pi-privacy-note">
          A share link contains your prompt text. Opening ChatGPT, Claude, Perplexity, Grok, or Gemini sends the prompt to that provider.
        </p>
        {copyFailed === "prompt" ? (
          <p className="note err" role="alert">Could not copy automatically — select the upgraded prompt and copy it yourself.</p>
        ) : null}
        {copyFailed === "share" && manualShareUrl ? (
          <div className="note err pi-share-fallback" role="alert">
            <p>Could not copy the link automatically. Select the share URL below and copy it yourself.</p>
            <input
              className="pi-share-url"
              readOnly
              value={manualShareUrl}
              aria-label="Shareable link"
              onFocus={(e) => e.currentTarget.select()}
            />
          </div>
        ) : null}
        {targetAi === "gemini" || geminiHint ? (
          <p className="note ok">Gemini does not prefill from a URL. Copy the upgraded prompt, then paste it into Gemini.</p>
        ) : null}
      </div>

      <details className="box">
        <summary>How the 0–100 score works</summary>
        <ul>
          {result.after.criteria.map((c) => (
            <li key={c.id}>
              <b>{c.label}</b> — before {result.before.criteria.find((b) => b.id === c.id)?.score ?? 0}/20, after {hasPrompt ? c.score : 0}/20
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
