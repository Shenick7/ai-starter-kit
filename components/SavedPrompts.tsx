"use client";
import Link from "next/link";
import PromptCard from "@/components/PromptCard";
import { useSavedPrompts } from "@/components/useSavedPrompts";
import { writeSaved } from "@/lib/saved-prompts";

export default function SavedPrompts() {
  const { saved, loaded } = useSavedPrompts();
  if (!loaded) return <p className="muted">Loading your saved prompts…</p>;
  if (saved.length === 0) {
    return (
      <div className="prose">
        <p>You haven&apos;t saved any prompts yet. Press <strong>☆ Save</strong> on any prompt and it shows up here.</p>
        <p><Link href="/prompts">Browse prompts →</Link> · <Link href="/prompts/popular">Popular categories →</Link></p>
      </div>
    );
  }
  return (
    <>
      <p className="muted">
        {saved.length === 1 ? "1 saved prompt" : `${saved.length} saved prompts`}, newest first.{" "}
        <button
          type="button"
          className="chip-btn"
          onClick={() => { if (window.confirm("Remove all saved prompts from this browser?")) writeSaved([]); }}
        >
          Clear all
        </button>
      </p>
      <div className="grid">
        {saved.map((p) => (
          <PromptCard key={p.text} prompt={{ id: `saved-${p.savedAt}`, title: p.title, text: p.text, category: p.category, useCase: p.useCase }} />
        ))}
      </div>
    </>
  );
}
