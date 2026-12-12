import Link from "next/link";
import type { Metadata } from "next";
import PromptCard from "@/components/PromptCard";
import FestivalPostMaker from "@/components/FestivalPostMaker";
import { SignupForm } from "@/components/Forms";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { FESTIVAL_PACKS, packWeekday } from "@/lib/festival-posts";
import { SITE_URL } from "@/lib/util";

// Festival posts for shops: a free post maker plus ready prompt packs for the
// next festivals. Static page; the maker runs in the browser.
const URL = `${SITE_URL}/festival-posts`;
const TITLE = "Free Festival Post Maker for Shops: Pongal, New Year and Republic Day";
const DESCRIPTION =
  "Make a festival offer post for your shop in 30 seconds: WhatsApp status, Instagram or a poster, in Tamil, Hindi or English. Free ChatGPT prompts for Pongal, New Year and Republic Day. No sign-up.";
const SHARE_TEXT = `Free festival post maker for shops: WhatsApp status, Instagram and posters in Tamil, Hindi or English. ${URL}`;

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | AI Starter Kit` },
  description: DESCRIPTION,
  alternates: { canonical: "/festival-posts" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function FestivalPostsPage() {
  return (
    <div>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: SITE_URL }, { name: "Festival posts", url: URL }])} />
      <p className="crumbs"><Link href="/">Home</Link> / Festival posts</p>
      <div className="prose">
        <h1>Festival posts for your shop, ready in 30 seconds 🪔</h1>
        <p>
          <strong>Free. No sign-up.</strong> Type your shop name and offer, pick the festival and the language, then tap <strong>ChatGPT</strong>. You get 3 versions of your post to choose from.
        </p>
        <nav className="chips" aria-label="Jump to a section">
          <a className="chip-btn" href="#maker">Post maker</a>
          {FESTIVAL_PACKS.map((p) => (
            <a key={p.id} className="chip-btn" href={`#${p.id}`}>{`${p.emoji} ${p.name}`}</a>
          ))}
        </nav>
      </div>

      <section id="maker">
        <h2 className="sec">Make your post</h2>
        <FestivalPostMaker />
      </section>

      {FESTIVAL_PACKS.map((pack) => (
        <section key={pack.id} id={pack.id}>
          <h2 className="sec">{`${pack.emoji} ${pack.name}: ${packWeekday(pack)}`}</h2>
          <p className="muted">{pack.intro} {pack.dateNote}</p>
          <div className="grid">
            {pack.prompts.map((p, i) => (
              <PromptCard key={p.title} prompt={{ id: `festival-${pack.id}-${i + 1}`, title: p.title, category: "festival", text: p.text }} />
            ))}
          </div>
        </section>
      ))}

      <div className="prose">
        <h2>Send this to a friend with a shop</h2>
        <p>
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
        </p>
        <section className="signup">
          <h2>Get next month&apos;s festival prompts</h2>
          <p>One AI trick a week, with festival prompts a week before each big day. Free, and you can leave any time.</p>
          <SignupForm source="festival-posts" />
        </section>
        <h2>Want more?</h2>
        <ul>
          <li><Link href="/start">50 free ChatGPT prompts for your shop</Link>: WhatsApp replies, reviews, offers and listings.</li>
          <li><Link href="/review-reply">Google review reply maker</Link>: paste a review and get a polite owner reply.</li>
          <li><Link href="/reel-hooks">Reel hooks for shops</Link>: opening lines that make people watch your Reels.</li>
          <li><Link href="/gift">A free AI kit for your shop</Link>: 3 ready-made prompts to copy or download.</li>
          <li><Link href="/learn">A guide for each type of business</Link>, with example answers.</li>
          <li>Need posts written for your own shop every festival? <Link href="/contact">Tell us what you sell</Link>.</li>
        </ul>
      </div>
    </div>
  );
}
