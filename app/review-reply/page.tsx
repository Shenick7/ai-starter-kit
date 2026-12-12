import Link from "next/link";
import type { Metadata } from "next";
import ReviewReplyMaker from "@/components/ReviewReplyMaker";
import { SignupForm } from "@/components/Forms";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";

// Google review reply maker for shop owners. Static; the maker runs in the browser.
const URL = `${SITE_URL}/review-reply`;
const TITLE = "Free Google Review Reply Maker for Shops (ChatGPT Prompt)";
const DESCRIPTION =
  "Paste a Google review, pick the stars and get a ready ChatGPT prompt for a calm, honest owner reply, in English, Tamil, Hindi and more. Free, no sign-up, nothing saved.";
const SHARE_TEXT = `Free Google review reply maker for shop owners: paste the review, get a polite reply. ${URL}`;

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | AI Starter Kit` },
  description: DESCRIPTION,
  alternates: { canonical: "/review-reply" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function ReviewReplyPage() {
  return (
    <div>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: SITE_URL }, { name: "Review reply maker", url: URL }])} />
      <p className="crumbs"><Link href="/">Home</Link> / Review reply maker</p>
      <div className="prose">
        <h1>Reply to a Google review in a minute ⭐</h1>
        <p>
          <strong>Free. No sign-up.</strong> Paste the review, pick the stars and tap <strong>ChatGPT</strong>. You get 2 polite replies to choose from, one warm and one formal.
        </p>
      </div>

      <section id="maker">
        <h2 className="sec">Make your reply</h2>
        <ReviewReplyMaker />
      </section>

      <div className="prose">
        <h2>Three things that make a good reply</h2>
        <ul>
          <li><strong>Reply to every review</strong>, the good ones too. People reading reviews look at how the owner answers.</li>
          <li><strong>For a bad review, stay calm and take it offline.</strong> Say sorry for their experience and give a number to call. Never argue in public.</li>
          <li><strong>Never offer anything for a review.</strong> Google&apos;s rules don&apos;t allow paying or giving discounts for reviews, or for changing one.</li>
        </ul>
        <h2>Send this to a friend with a shop</h2>
        <p>
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
        </p>
        <section className="signup">
          <h2>Get one AI trick a week</h2>
          <p>One new prompt for your business every week. Free, and you can leave any time.</p>
          <SignupForm source="review-reply" />
        </section>
        <h2>Want more?</h2>
        <ul>
          <li><Link href="/start#reviews">More prompts for reviews and complaints</Link> on the Start here page.</li>
          <li><Link href="/festival-posts">Festival post maker</Link>: a ready post for Pongal, New Year or any offer.</li>
          <li><Link href="/reel-hooks">Reel hooks for shops</Link>: opening lines that make people watch your Reels.</li>
          <li><Link href="/gift">A free AI kit for your shop</Link>: 3 ready-made prompts to copy or download.</li>
        </ul>
      </div>
    </div>
  );
}
