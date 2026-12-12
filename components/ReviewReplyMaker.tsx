"use client";
import { useMemo, useState } from "react";
import PromptCard from "@/components/PromptCard";
import {
  DEFAULT_REVIEW_INPUT,
  REVIEW_LANGUAGES,
  REVIEW_MAX,
  SHORT_MAX,
  buildReviewReplyPrompt,
  type ReviewInput,
} from "@/lib/review-reply";

// Paste a review, pick the stars, get a ready prompt. Nothing is saved or sent.
export default function ReviewReplyMaker() {
  const [input, setInput] = useState<ReviewInput>(DEFAULT_REVIEW_INPUT);
  const text = useMemo(() => buildReviewReplyPrompt(input), [input]);
  const set = (key: keyof ReviewInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setInput((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="grid" style={{ alignItems: "start" }}>
      <form className="f" aria-label="Google review reply maker" onSubmit={(e) => e.preventDefault()}>
        <label>
          Shop name
          <input value={input.shopName} onChange={set("shopName")} maxLength={SHORT_MAX} placeholder="e.g. Arun Mobiles" />
        </label>
        <label>
          Stars the customer gave
          <select value={input.stars} onChange={set("stars")}>
            {["5", "4", "3", "2", "1"].map((s) => (
              <option key={s} value={s}>{`${"★".repeat(Number(s))} (${s})`}</option>
            ))}
          </select>
        </label>
        <label>
          Paste the review
          <textarea value={input.review} onChange={set("review")} maxLength={REVIEW_MAX} rows={5} placeholder="Copy the review from Google Maps and paste it here" />
        </label>
        <label>
          Phone or WhatsApp for unhappy customers (optional)
          <input value={input.contact} onChange={set("contact")} maxLength={SHORT_MAX} placeholder="e.g. 98xxx xxxxx" />
        </label>
        <label>
          Reply language
          <select value={input.language} onChange={set("language")}>
            {REVIEW_LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </label>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>Nothing you type is saved or sent. It only goes into the prompt on this page.</p>
      </form>
      <div>
        <PromptCard prompt={{ id: "review-reply-maker", title: "Your ready prompt", category: "reviews", text }} />
        <p className="muted" style={{ fontSize: 13, margin: "8px 2px 0" }}>
          Tap ChatGPT, pick the reply you like, change anything that isn&apos;t true for your shop, then paste it under the review on Google.
        </p>
      </div>
    </div>
  );
}
