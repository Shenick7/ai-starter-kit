"use client";
import { useState } from "react";
import Turnstile from "./Turnstile";
import { BAR_PRICE_LABEL, FEATURED_PRICE_LABEL, NEWSLETTER_PRICE_LABEL } from "@/lib/prices";

type State = { kind: "idle" | "busy" | "ok" | "err"; msg?: string };

async function post(url: string, form: HTMLFormElement) {
  const data = Object.fromEntries(new FormData(form).entries());
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Something went wrong. Please try again.");
  return j;
}

function useForm(url: string, okMsg: string) {
  const [s, set] = useState<State>({ kind: "idle" });
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    set({ kind: "busy" });
    try { const j = await post(url, form); set({ kind: "ok", msg: j.message || okMsg }); form.reset(); }
    catch (err: any) { set({ kind: "err", msg: err.message }); }
  };
  return { s, onSubmit };
}

const Hp = () => <label className="hp" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" aria-label="Leave this field empty" /></label>;
const Status = ({ s }: { s: State }) => s.kind === "ok" ? <p className="note ok" role="status">{s.msg}</p> : s.kind === "err" ? <p className="note err" role="alert">{s.msg}</p> : null;

export function SignupForm({ source = "site", button = "Get the weekly trick", showLabel = false, fieldId = "newsletter-email", describedBy }: { source?: string; button?: string; showLabel?: boolean; fieldId?: string; describedBy?: string }) {
  const { s, onSubmit } = useForm("/api/subscribe", "You're in! Look out for the next issue.");
  const email = (
    <input id={fieldId} type="email" name="email" required placeholder="you@email.com" aria-label={showLabel ? undefined : "Email address"} aria-describedby={describedBy} aria-invalid={s.kind === "err" ? true : undefined} autoComplete="email" />
  );
  return (
    <>
      <form onSubmit={onSubmit} aria-label="Newsletter signup" className={showLabel ? "signup-labeled" : undefined}>
        {showLabel ? <label className="signup-email" htmlFor={fieldId}>Email address{email}</label> : email}
        <input type="hidden" name="source" value={source} />
        <Hp />
        <Turnstile />
        <button className="btn" type="submit" disabled={s.kind === "busy"} aria-busy={s.kind === "busy"}>{s.kind === "busy" ? "Adding…" : button}</button>
      </form>
      <Status s={s} />
    </>
  );
}

/** Prominent weekly signup. Reuses the existing subscribe form, honeypot and Turnstile check. */
export function NewsletterSignup({ source, headingId }: { source: string; headingId: string }) {
  const noteId = `${headingId}-note`;
  return (
    <section className="signup" aria-labelledby={headingId}>
      <h2 id={headingId}>Get the best new AI prompts every Monday, free</h2>
      <p id={noteId}>Free, and you can unsubscribe anytime.</p>
      <SignupForm source={source} showLabel button="Subscribe free" fieldId={`${headingId}-email`} describedBy={noteId} />
    </section>
  );
}

export function RequestCategoryForm({ source = "site" }: { source?: string }) {
  const { s, onSubmit } = useForm("/api/category-requests", "Thanks! Your request is in the queue.");
  return (
    <>
      <form onSubmit={onSubmit} aria-label="Request a category">
        <input type="text" name="topic" required maxLength={120} placeholder="e.g. weekly meal plans for busy families" aria-label="Category you want" />
        <input type="hidden" name="source" value={source} />
        <Hp />
        <Turnstile />
        <button className="btn" disabled={s.kind === "busy"}>{s.kind === "busy" ? "Sending…" : "Request this category"}</button>
      </form>
      <Status s={s} />
    </>
  );
}

export function SubmitToolForm({ categories }: { categories: { slug: string; label: string }[] }) {
  const { s, onSubmit } = useForm("/api/submit", "Thanks! Your tool is in the review queue.");
  return (
    <form className="f" onSubmit={onSubmit}>
      <label>Tool name<input name="name" required maxLength={80} /></label>
      <label>Website (https://…)<input name="url" type="url" required maxLength={300} /></label>
      <label>Best for<select name="category" required defaultValue="">
        <option value="" disabled>Choose a task</option>
        {categories.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
      </select></label>
      <label>One-line description<input name="tagline" required maxLength={160} /></label>
      <label>What does the free plan include?<textarea name="free_plan" rows={3} maxLength={600} /></label>
      <label>Your email (so we can follow up)<input name="email" type="email" required maxLength={200} /></label>
      <Hp />
      <Turnstile />
      <button className="btn" disabled={s.kind === "busy"}>{s.kind === "busy" ? "Sending…" : "Submit for review"}</button>
      <Status s={s} />
    </form>
  );
}

export function ContactForm() {
  const { s, onSubmit } = useForm("/api/contact", "Thanks! Your message is on its way. I'll reply by email.");
  return (
    <form className="f" onSubmit={onSubmit}>
      <label>Name<input name="name" required maxLength={100} autoComplete="name" /></label>
      <label>Email<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
      <label>Message<textarea name="message" required minLength={5} maxLength={5000} rows={5} /></label>
      <Hp />
      <button className="btn" disabled={s.kind === "busy"}>{s.kind === "busy" ? "Sending…" : "Send message"}</button>
      <Status s={s} />
    </form>
  );
}

export function InquiryForm({ newsletterOpen = false }: { newsletterOpen?: boolean }) {
  const { s, onSubmit } = useForm("/api/inquiry", "Thanks! We'll reply by email within 2 working days.");
  return (
    <form className="f" onSubmit={onSubmit}>
      <label>Your name<input name="name" required maxLength={100} /></label>
      <label>Work email<input name="email" type="email" required maxLength={200} /></label>
      <label>Company / tool name<input name="company" maxLength={120} /></label>
      <label>Tool website<input name="tool_url" type="url" maxLength={300} /></label>
      <label>Interested in<select name="slot" defaultValue="featured">
        <option value="featured">Featured tool slot: {FEATURED_PRICE_LABEL}</option>
        <option value="bar">Site-wide bar slot: {BAR_PRICE_LABEL}</option>
        {newsletterOpen ? <option value="newsletter">Newsletter ad: {NEWSLETTER_PRICE_LABEL}</option> : null}
        <option value="other">Something else</option>
      </select></label>
      <label>Message<textarea name="message" rows={4} maxLength={2000} /></label>
      <Hp />
      <button className="btn" disabled={s.kind === "busy"}>{s.kind === "busy" ? "Sending…" : "Get in touch"}</button>
      <Status s={s} />
    </form>
  );
}

export function SubmitPromptForm() {
  const { s, onSubmit } = useForm("/api/submit-prompt", "Thanks! Your prompt is in the review queue. We'll email you if it goes live.");
  return (
    <>
      <form onSubmit={onSubmit} aria-label="Submit a prompt" className="f">
        <label>Prompt title<input type="text" name="title" required maxLength={120} placeholder="e.g. Turn meeting notes into a to-do list" /></label>
        <label>The prompt<textarea name="text" required minLength={40} maxLength={4000} rows={8} placeholder="Paste the full prompt. Use [square brackets] for the parts people should fill in." /></label>
        <label>What is it for? (optional)<input type="text" name="useCase" maxLength={200} placeholder="e.g. small business owners after a team meeting" /></label>
        <label>Name to credit<input type="text" name="name" required maxLength={100} placeholder="Your name or handle" /></label>
        <label>Email (not shown publicly)<input type="email" name="email" required placeholder="you@email.com" /></label>
        <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontWeight: 400 }}>
          <input type="checkbox" name="agree" value="yes" required style={{ width: "auto", marginTop: 4 }} />
          <span>I wrote this prompt myself (or it is mine to share), and I agree that AI Starter Kit may publish it under the CC BY 4.0 licence with credit to the name above.</span>
        </label>
        <Hp />
        <Turnstile />
        <button className="btn" disabled={s.kind === "busy"}>{s.kind === "busy" ? "Sending…" : "Submit prompt for review"}</button>
      </form>
      <Status s={s} />
    </>
  );
}
