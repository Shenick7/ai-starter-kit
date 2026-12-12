"use client";
import { useMemo, useState } from "react";
import PromptCard from "@/components/PromptCard";
import {
  DEFAULT_MATH_INPUT,
  MATH_LANGUAGES,
  MATH_LEVELS,
  MATH_MODES,
  PROBLEM_MAX,
  WORKING_MAX,
  buildMathPrompt,
  type MathInput,
} from "@/lib/math-steps";

// Type a maths problem, pick what you want, get a ready prompt. Nothing is saved or sent.
export default function MathStepsMaker() {
  const [input, setInput] = useState<MathInput>(DEFAULT_MATH_INPUT);
  const text = useMemo(() => buildMathPrompt(input), [input]);
  const set = (key: keyof MathInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setInput((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="grid" style={{ alignItems: "start" }}>
      <form className="f" aria-label="Step-by-step maths helper" onSubmit={(e) => e.preventDefault()}>
        <label>
          Your maths problem
          <textarea value={input.problem} onChange={set("problem")} maxLength={PROBLEM_MAX} rows={3} placeholder="e.g. 2x + 5 = 17, or x^2 - 5x + 6 = 0, or a word problem" />
        </label>
        <label>
          What do you want?
          <select value={input.mode} onChange={set("mode")}>
            {MATH_MODES.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </label>
        {input.mode === "check" && (
          <label>
            Your working, one step per line
            <textarea value={input.working} onChange={set("working")} maxLength={WORKING_MAX} rows={5} placeholder={"e.g.\n2x = 17 - 5\n2x = 12\nx = 6"} />
          </label>
        )}
        <label>
          Your class
          <select value={input.level} onChange={set("level")}>
            {MATH_LEVELS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </label>
        <label>
          Answer language
          <select value={input.language} onChange={set("language")}>
            {MATH_LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </label>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>Nothing you type is saved or sent. It only goes into the prompt on this page.</p>
      </form>
      <div>
        <PromptCard prompt={{ id: "math-steps-maker", title: "Your ready prompt", category: "maths", text }} />
        <p className="muted" style={{ fontSize: 13, margin: "8px 2px 0" }}>
          Tap ChatGPT, Claude or Gemini. Read each step and the check at the end; if a step looks wrong, ask &quot;why?&quot; in the same chat.
        </p>
      </div>
    </div>
  );
}
