"use client";
import { useMemo, useState } from "react";
import PromptCard from "@/components/PromptCard";
import {
  DEFAULT_HOOK_INPUT,
  FORMATS,
  HOOK_FIELD_MAX,
  HOOK_LANGUAGES,
  buildHookPrompt,
  type HookInput,
} from "@/lib/reel-hooks";

// Fill in a few boxes and get a ready prompt for 10 hooks. Nothing is sent
// anywhere: the prompt is built in the browser and copied or opened by the visitor.
export default function ReelHookMaker() {
  const [input, setInput] = useState<HookInput>(DEFAULT_HOOK_INPUT);
  const text = useMemo(() => buildHookPrompt(input), [input]);
  const set = (key: keyof HookInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setInput((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="grid" style={{ alignItems: "start" }}>
      <form className="f" aria-label="Reel hook maker" onSubmit={(e) => e.preventDefault()}>
        <label>
          Shop name
          <input value={input.shopName} onChange={set("shopName")} maxLength={HOOK_FIELD_MAX} placeholder="e.g. Ambur Sweets" />
        </label>
        <label>
          What you sell
          <input value={input.sells} onChange={set("sells")} maxLength={HOOK_FIELD_MAX} placeholder="e.g. sweets and snacks" />
        </label>
        <label>
          Town or area
          <input value={input.town} onChange={set("town")} maxLength={HOOK_FIELD_MAX} placeholder="e.g. Vellore" />
        </label>
        <label>
          Where it goes
          <select value={input.format} onChange={set("format")}>
            {FORMATS.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </label>
        <label>
          Language
          <select value={input.language} onChange={set("language")}>
            {HOOK_LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </label>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>Nothing you type is saved or sent. It only goes into the prompt on this page.</p>
      </form>
      <div>
        <PromptCard prompt={{ id: "reel-hook-maker", title: "Your ready prompt", category: "reel-hooks", text }} />
        <p className="muted" style={{ fontSize: 13, margin: "8px 2px 0" }}>
          Tap ChatGPT to get 10 hooks with a shot idea for each, then film the two you like best.
        </p>
      </div>
    </div>
  );
}
