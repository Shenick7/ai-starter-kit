import Link from "next/link";
import type { Metadata } from "next";
import PromptCard from "@/components/PromptCard";
import { SignupForm } from "@/components/Forms";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { START_PROMPT_COUNT, resolveStartSections } from "@/lib/start-here";
import { SITE_URL } from "@/lib/util";

// "Start here": one clean page for small business owners with the 50 best
// hand-written prompts. Static: the prompts come from the business guides.
const URL = `${SITE_URL}/start`;
const TITLE = `${START_PROMPT_COUNT} Free ChatGPT Prompts for Small Business Owners`;
const DESCRIPTION = `${START_PROMPT_COUNT} free, hand-written ChatGPT prompts for shops and small businesses: WhatsApp replies, reviews, Instagram posts, festival offers and listings. No sign-up.`;

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | AI Starter Kit` },
  description: DESCRIPTION,
  alternates: { canonical: "/start" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function StartHerePage() {
  const sections = resolveStartSections();
  return (
    <div>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: SITE_URL }, { name: "Start here", url: URL }])} />
      <p className="crumbs"><Link href="/">Home</Link> / Start here</p>
      <div className="prose">
        <h1>{START_PROMPT_COUNT} free ChatGPT prompts for your shop or small business</h1>
        <p>
          <strong>Free. No sign-up. Works in ChatGPT, Claude, Gemini or Grok.</strong> Pick a job below, fill in the [brackets] with your own details, and tap <strong>ChatGPT</strong> to open it with the prompt ready, or <strong>Copy</strong> to paste it anywhere.
        </p>
        <p className="muted">Every prompt here was written and checked by hand. Read the answer before you send it to a customer.</p>
        <nav className="chips" aria-label="Jump to a section">
          {sections.map((s) => (
            <a key={s.id} className="chip-btn" href={`#${s.id}`}>{s.heading}</a>
          ))}
        </nav>
      </div>
      {sections.map((s) => (
        <section key={s.id} id={s.id}>
          <h2 className="sec">{s.heading}</h2>
          <p className="muted">{s.intro}</p>
          <div className="grid">
            {s.prompts.map((p) => (
              <div key={p.id}>
                <PromptCard prompt={{ id: p.id, title: p.title, category: "start", text: p.text }} example={p.answer} />
                <p className="muted" style={{ fontSize: 13, margin: "6px 2px 0" }}>
                  {p.answer ? "More prompts like this in" : "With a worked example in"} <Link href={`/learn/${p.guideSlug}`}>{p.guideTitle}</Link>
                </p>
              </div>
            ))}
          </div>
        </section>
      ))}
      <div className="prose">
        <section className="signup">
          <h2>Get one AI trick a week</h2>
          <p>One new prompt for your business every week. Free, and you can leave any time.</p>
          <SignupForm source="start" />
        </section>
        <h2>Want more?</h2>
        <ul>
          <li><Link href="/review-reply">Google review reply maker</Link>: paste a review and get a calm, polite owner reply.</li>
          <li><Link href="/shop-tools">Free shop calculators</Link>: GST, profit margin, discounts, EMI, a WhatsApp quote maker and more.</li>
          <li><Link href="/reel-hooks">Reel hooks for shops</Link>: opening lines for Instagram Reels and WhatsApp status, by type of shop.</li>
          <li><Link href="/festival-posts">Festival post maker</Link>: a WhatsApp status, Instagram post or poster for Pongal, New Year or any offer, in your language.</li>
          <li><Link href="/gift">A free AI kit for your shop</Link>: 3 ready-made prompts for posters, WhatsApp replies and your Google profile.</li>
          <li><Link href="/learn">A guide for each type of business</Link>, from bakeries to travel agents, with example answers.</li>
          <li><Link href="/prompts">Browse every prompt category</Link>.</li>
          <li><Link href="/submit-prompt">Share a prompt that works for your business</Link>.</li>
          <li>Need prompts written for your own shop, in your language? <Link href="/contact">Tell us what you sell</Link>.</li>
        </ul>
      </div>
    </div>
  );
}
