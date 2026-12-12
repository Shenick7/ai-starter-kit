import Link from "next/link";
import type { Metadata } from "next";
import GiftKitCard from "@/components/GiftKitCard";
import { SignupForm } from "@/components/Forms";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { GIFT_KITS } from "@/lib/gift-kits";
import { SITE_URL } from "@/lib/util";

// "Free AI kit for your shop": three long prompts that each set up an AI
// chat for one whole job. Free, no sign-up, nothing to follow or unlock.
const URL = `${SITE_URL}/gift`;
const TITLE = "Free AI Kit for Your Shop: 3 Ready-Made Prompts";
const DESCRIPTION = "Three free, ready-made AI prompts for small shops: festival posters and Instagram carousels, a WhatsApp reply helper, and a Google and Instagram profile makeover. Copy or download. No sign-up.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | AI Starter Kit` },
  description: DESCRIPTION,
  alternates: { canonical: "/gift" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const SHARE_TEXT = `Free AI kit for shop owners: posters, WhatsApp replies and a profile makeover. Copy and use. ${URL}`;

export default function GiftPage() {
  return (
    <div>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: SITE_URL }, { name: "Free AI kit", url: URL }])} />
      <p className="crumbs"><Link href="/">Home</Link> / Free AI kit</p>
      <div className="prose">
        <h1>A free AI kit for your shop 🎁</h1>
        <p>
          <strong>Three ready-made prompts that do a whole job for you.</strong> No designer, no software, no sign-up. Each one works in ChatGPT, Gemini or Claude, on your phone.
        </p>
        <h2>How it works</h2>
        <ol>
          <li><strong>Copy or download</strong> a prompt below.</li>
          <li><strong>Fill in the [brackets]</strong> with your shop name, what you sell and your town. You do this once.</li>
          <li><strong>Paste it into a new AI chat</strong> and answer its questions. Tell it what to change in plain words until you like it.</li>
        </ol>
        <nav className="chips" aria-label="Jump to a prompt">
          {GIFT_KITS.map((k) => (
            <a key={k.slug} className="chip-btn" href={`#${k.slug}`}>{k.emoji} {k.title}</a>
          ))}
        </nav>
      </div>
      <div className="grid" style={{ marginTop: 16 }}>
        {GIFT_KITS.map((k) => (
          <GiftKitCard key={k.slug} kit={k} />
        ))}
      </div>
      <div className="prose">
        <h2>Where to paste it</h2>
        <ul>
          <li><strong>ChatGPT:</strong> start a new chat and paste. To keep it, make a Project and paste the prompt into its instructions.</li>
          <li><strong>Gemini:</strong> paste into a new chat, or save it as a Gem so it is always ready.</li>
          <li><strong>Claude:</strong> paste into a new chat, or into a Project&apos;s instructions.</li>
        </ul>
        <p className="muted">Always read what the AI writes before you post it or send it to a customer. These prompts tell it never to make up prices or reviews, but you know your shop best.</p>
        <h2>Share it with a shop owner you know</h2>
        <p>
          Free to share, change and use for any business.{" "}
          <a href={`https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
        </p>
        <section className="signup">
          <h2>Get one AI trick a week</h2>
          <p>One new ready-made prompt for your shop every week. Free, and you can leave any time.</p>
          <SignupForm source="gift" />
        </section>
        <h2>Want more?</h2>
        <ul>
          <li><Link href="/start">50 short prompts for your business</Link>, for customers, reviews, posts and offers.</li>
          <li><Link href="/festival-posts">Festival post maker</Link>: a ready post for Pongal, New Year or any offer, in your language.</li>
          <li><Link href="/learn">A guide for each type of business</Link>, with example answers.</li>
          <li>Want a prompt made for your own shop, in your language? <Link href="/contact">Tell us what you sell</Link>.</li>
        </ul>
      </div>
    </div>
  );
}
