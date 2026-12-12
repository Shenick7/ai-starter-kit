"use client";
import { useMemo, useState } from "react";
import PromptCard from "@/components/PromptCard";
import {
  DEFAULT_INPUT,
  FESTIVALS,
  LANGUAGES,
  MAKER_FIELD_MAX,
  PLACES,
  buildFestivalPrompt,
  type MakerInput,
} from "@/lib/festival-posts";

// Fill in a few boxes and get a ready prompt. Nothing is sent anywhere:
// the prompt is built in the browser and opened or copied by the visitor.
export default function FestivalPostMaker() {
  const [input, setInput] = useState<MakerInput>(DEFAULT_INPUT);
  const text = useMemo(() => buildFestivalPrompt(input), [input]);
  const set = (key: keyof MakerInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setInput((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="grid" style={{ alignItems: "start" }}>
      <form className="f" aria-label="Festival post maker" onSubmit={(e) => e.preventDefault()}>
        <label>
          Shop name
          <input value={input.shopName} onChange={set("shopName")} maxLength={MAKER_FIELD_MAX} placeholder="e.g. Sri Murugan Silks" />
        </label>
        <label>
          What you sell
          <input value={input.sells} onChange={set("sells")} maxLength={MAKER_FIELD_MAX} placeholder="e.g. sarees and dhotis" />
        </label>
        <label>
          Your offer
          <input value={input.offer} onChange={set("offer")} maxLength={MAKER_FIELD_MAX} placeholder="e.g. 10% off till Sunday" />
        </label>
        <label>
          Festival
          <select value={input.festival} onChange={set("festival")}>
            {FESTIVALS.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </label>
        <label>
          Where you will post it
          <select value={input.place} onChange={set("place")}>
            {PLACES.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </label>
        <label>
          Language
          <select value={input.language} onChange={set("language")}>
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </label>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>Nothing you type is saved or sent. It only goes into the prompt on this page.</p>
      </form>
      <div>
        <PromptCard prompt={{ id: "festival-post-maker", title: "Your ready prompt", category: "festival", text }} />
        <p className="muted" style={{ fontSize: 13, margin: "8px 2px 0" }}>
          Tap ChatGPT to open it with the prompt ready, pick the version you like, and read it once before you post.
        </p>
      </div>
    </div>
  );
}
