import Link from "next/link";
import type { Metadata } from "next";
import { getPromptStats } from "@/lib/prompt-store";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const stats = await getPromptStats();
  return {
    title: "World record attempt — largest prompt collection",
    description: `AI Starter Kit, run by Shenick Jain, is attempting the world record for the largest collection of AI prompts in one place: ${stats.categoryCount.toLocaleString("en-IN")} categories and ${stats.totalCount.toLocaleString("en-IN")} original prompts today, on the way to 10,000 categories and 10,250,000 prompts.`,
    alternates: { canonical: "/world-record" },
    openGraph: {
      title: "World record attempt — largest prompt collection | AI Starter Kit",
      description: `AI Starter Kit, run by Shenick Jain, is attempting the world record for the largest collection of AI prompts in one place.`,
    },
  };
}

export default async function WorldRecordPage() {
  const prompts = await getPromptStats();
  return (
    <div>
      <p className="crumbs"><Link href="/">Home</Link> / World record</p>
      <div className="prose">
        <h1>World record attempt: the largest prompt collection</h1>
        <p className="muted" style={{ fontSize: 19 }}>
          AI Starter Kit, run by Shenick Jain, is attempting the world record for the largest collection of AI prompts in one place. Every prompt is written fresh, organised by category, and free to read — 25 free in every category, with a 1,000-prompt pack for ₹999.
        </p>
      </div>
      <div className="stats" aria-label="Prompt library size">
        <div className="stat"><b>{prompts.categoryCount.toLocaleString("en-IN")}</b><span>categories today</span></div>
        <div className="stat"><b>{prompts.totalCount.toLocaleString("en-IN")}</b><span>prompts in total</span></div>
        <div className="stat"><b>{prompts.freeCount.toLocaleString("en-IN")}</b><span>free to copy now</span></div>
        <div className="stat"><b>10,000</b><span>categories — the target</span></div>
      </div>
      <div className="prose">
        <h2>Where the attempt stands</h2>
        <p>
          The library started in November 2026 and grows every day — one new category daily, plus new waves of 25 categories as they are written and checked. The target is 10,000 categories and 10,250,000 prompts. Once the library reaches 10,000 categories, we apply for the world record with Guinness World Records and the Indian record books.
        </p>
        <h2>What counts as one prompt</h2>
        <p>
          One prompt is one original, complete instruction written for an AI tool — a title and a text of 25 to 60 words, with [bracketed] parts to replace with your own details. Every category holds exactly 1,025 prompts: 25 free on this website and 1,000 in the ₹999 pack. No prompt is copied from anywhere, and no prompt is counted twice.
        </p>
        <h2>Who runs this</h2>
        <p>
          AI Starter Kit is owned and run by Shenick Jain from Ambur, Tamil Nadu, India. Every prompt is written fresh by his team and checked twice before it goes live.
        </p>
        <p>
          Browse the library: <Link href="/prompts">all prompt categories →</Link>
        </p>
      </div>
    </div>
  );
}
