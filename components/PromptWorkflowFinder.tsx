"use client";

import Link from "next/link";
import { useState } from "react";
import {
  FINDER_GOALS,
  FINDER_TOOLS,
  getWorkflowRecommendation,
  type FinderToolId,
} from "@/lib/workflow-finder";

export default function PromptWorkflowFinder() {
  const [goalId, setGoalId] = useState<string>(FINDER_GOALS[0].id);
  const [toolId, setToolId] = useState<FinderToolId>("chatgpt");
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const { goal, tool, launchUrl } = getWorkflowRecommendation(goalId, toolId);

  function resetCopyState() {
    setCopied(false);
    setCopyFailed(false);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(goal.starterPromptText);
      setCopied(true);
      setCopyFailed(false);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  }

  return (
    <section className="wf-finder" id="workflow-finder" aria-labelledby="wf-finder-h">
      <div className="wf-head">
        <p className="wf-eyebrow">Interactive 10-second picker · 100% Free</p>
        <h2 className="sec" id="wf-finder-h">Find your starter prompt workflow</h2>
        <p className="muted">
          Pick what you want to get done and which AI tool you use. Get tailored categories and a ready-to-paste prompt immediately.
        </p>
      </div>

      <div className="wf-controls">
        <div>
          <p className="wf-label">1. What are you working on?</p>
          <div className="wf-chips" role="group" aria-label="Choose your goal">
            {FINDER_GOALS.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`chip wf-chip${g.id === goal.id ? " wf-active" : ""}`}
                aria-pressed={g.id === goal.id}
                onClick={() => { setGoalId(g.id); resetCopyState(); }}
              >
                <span aria-hidden="true">{g.emoji} </span>{g.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="wf-label">2. Which AI tool do you use?</p>
          <div className="wf-chips" role="group" aria-label="Choose your AI tool">
            {FINDER_TOOLS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`chip wf-chip${t.id === tool.id ? " wf-active" : ""}`}
                aria-pressed={t.id === tool.id}
                onClick={() => { setToolId(t.id); resetCopyState(); }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="wf-result" aria-live="polite">
        <div className="wf-prompt-box">
          <div className="wf-prompt-top">
            <div>
              <strong>{goal.starterPromptTitle}</strong>
              <p className="muted wf-tip">{tool.label} tip: {tool.tip}</p>
              {tool.id === "gemini" ? (
                <p className="muted wf-tip">Gemini doesn&apos;t prefill prompts from URLs — click Copy prompt, then paste into Gemini</p>
              ) : null}
            </div>
            <div className="wf-actions">
              <button type="button" className="btn" onClick={handleCopy}>
                {copied ? "Copied!" : "Copy prompt"}
              </button>
              <a
                className="btn ghost"
                href={launchUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {tool.id === "gemini" ? "Open Gemini ↗" : `Open in ${tool.label} ↗`}
              </a>
            </div>
          </div>
          {copyFailed ? (
            <p className="note err wf-copy-error" role="alert">
              Could not copy automatically — select the prompt text below to copy
            </p>
          ) : null}
          <p className="wf-prompt-text">{goal.starterPromptText}</p>
        </div>

        <p className="wf-label">Recommended prompt categories for {goal.label}</p>
        <div className="grid wf-grid">
          {goal.categories.map((c) => (
            <article key={c.slug} className="card">
              <Link href={`/prompts/${c.slug}`} className="card-link">
                <h3>{c.name} prompts →</h3>
                <p className="muted">{c.why}</p>
              </Link>
            </article>
          ))}
        </div>

        <p className="wf-guide-link">
          Step-by-step guide: <Link href={`/learn/${goal.guide.slug}`}>{goal.guide.title} →</Link>
        </p>
      </div>
    </section>
  );
}
