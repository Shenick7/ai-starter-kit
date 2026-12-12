import Link from "next/link";
import type { Metadata } from "next";
import PromptCard from "@/components/PromptCard";
import ReelHookMaker from "@/components/ReelHookMaker";
import { SignupForm } from "@/components/Forms";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { HOOK_COUNT, HOOK_GROUPS, HOOK_STYLES, buildScriptPrompt } from "@/lib/reel-hooks";
import { SITE_URL } from "@/lib/util";

// Reel hooks for shops: hand-written opening lines grouped by business type,
// the kinds of hook explained, and a hook maker. Static page.
const URL = `${SITE_URL}/reel-hooks`;
const TITLE = `${HOOK_COUNT} Reel Hooks for Shops and Small Businesses (Free, with a Hook Maker)`;
const DESCRIPTION = `${HOOK_COUNT} free opening lines for Instagram Reels, YouTube Shorts and WhatsApp status, for saree shops, bakeries, salons, tuition centres, repair shops and travel agents. Plus a free ChatGPT hook maker for your own shop.`;
const SHARE_TEXT = `${HOOK_COUNT} free Reel opening lines for shops, plus a hook maker for your own business: ${URL}`;
const styleName = (id: string) => HOOK_STYLES.find((s) => s.id === id)?.name ?? "";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | AI Starter Kit` },
  description: DESCRIPTION,
  alternates: { canonical: "/reel-hooks" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function ReelHooksPage() {
  return (
    <div>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: SITE_URL }, { name: "Reel hooks", url: URL }])} />
      <p className="crumbs"><Link href="/">Home</Link> / Reel hooks</p>
      <div className="prose">
        <h1>{`${HOOK_COUNT} Reel hooks for your shop 🎬`}</h1>
        <p>
          The first line of a Reel decides whether people keep watching. Here are {HOOK_COUNT} opening lines written for small businesses, grouped by the kind of shop. <strong>Free. No sign-up.</strong> Change the words in [brackets] and film it on your phone.
        </p>
        <nav className="chips" aria-label="Jump to a section">
          <a className="chip-btn" href="#maker">Hook maker</a>
          {HOOK_GROUPS.map((g) => (
            <a key={g.id} className="chip-btn" href={`#${g.id}`}>{`${g.emoji} ${g.name}`}</a>
          ))}
        </nav>
      </div>

      <section id="maker">
        <h2 className="sec">Make hooks for your own shop</h2>
        <ReelHookMaker />
      </section>

      {HOOK_GROUPS.map((group) => (
        <section key={group.id} id={group.id}>
          <h2 className="sec">{`${group.emoji} ${group.name}`}</h2>
          <div className="grid" style={{ alignItems: "start" }}>
            <ol className="prose" style={{ margin: 0 }}>
              {group.hooks.map((h) => (
                <li key={h.text}>
                  {h.text} <span className="muted" style={{ fontSize: 13 }}>({styleName(h.style)})</span>
                </li>
              ))}
            </ol>
            <PromptCard prompt={{ id: `reel-hooks-${group.id}`, title: "Turn these into 15-second scripts", category: "reel-hooks", text: buildScriptPrompt(group) }} />
          </div>
        </section>
      ))}

      <div className="prose">
        <h2>The {HOOK_STYLES.length} kinds of hook</h2>
        <p>Every line above is one of these. Try a different kind each week and keep the ones your customers watch to the end.</p>
        <ul>
          {HOOK_STYLES.map((s) => (
            <li key={s.id}><strong>{s.name}:</strong> {s.how}</li>
          ))}
        </ul>
        <h2>Send this to a friend with a shop</h2>
        <p>
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
        </p>
        <section className="signup">
          <h2>Get new hooks every week</h2>
          <p>One AI trick a week for your business, with fresh Reel ideas. Free, and you can leave any time.</p>
          <SignupForm source="reel-hooks" />
        </section>
        <h2>Want more?</h2>
        <ul>
          <li><Link href="/festival-posts">Festival post maker</Link>: a ready post for Pongal, New Year or any offer.</li>
          <li><Link href="/review-reply">Google review reply maker</Link>: paste a review and get a polite owner reply.</li>
          <li><Link href="/start">50 free ChatGPT prompts for your shop</Link>: WhatsApp replies, reviews, offers and listings.</li>
          <li><Link href="/gift">A free AI kit for your shop</Link>: 3 ready-made prompts to copy or download.</li>
        </ul>
      </div>
    </div>
  );
}
