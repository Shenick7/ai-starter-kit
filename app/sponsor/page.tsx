import type { Metadata } from "next";
import { getStats } from "@/lib/stats";
import { InquiryForm } from "@/components/Forms";
import { BAR_PRICE_LABEL, FEATURED_PRICE_LABEL, NEWSLETTER_AD_MIN_SUBSCRIBERS, NEWSLETTER_PRICE_LABEL } from "@/lib/prices";
import { SITE_URL, SITE_NAME } from "@/lib/util";

export const metadata: Metadata = {
  title: "Advertise on AI Starter Kit",
  description: `Put your AI tool in front of beginners choosing their first AI tool. Featured slot from ${FEATURED_PRICE_LABEL}.`,
  alternates: { canonical: "/sponsor" },
  openGraph: { url: `${SITE_URL}/sponsor`, type: "website", siteName: SITE_NAME, images: "/opengraph-image" },
};
export const dynamic = "force-dynamic";

export default async function Sponsor() {
  const s = await getStats();
  const fmt = (n: number) => n.toLocaleString("en-US");
  const newsletterOpen = s.subscribers >= NEWSLETTER_AD_MIN_SUBSCRIBERS;
  return (
    <div>
      <div className="prose">
        <h1>Advertise on AI Starter Kit</h1>
        <p className="muted">Our readers are beginners actively choosing which AI tool to try. These numbers come straight from our database and update live. We're new, so they're small and honest.</p>
        <p className="muted" style={{ fontSize: 14 }}>Built and run by Shenick Jain · <a href="https://x.com/Shenick_7" target="_blank" rel="noopener me">X</a> · <a href="https://instagram.com/shenick7" target="_blank" rel="noopener me">Instagram</a></p>
      </div>
      <div className="stats">
        <div className="stat"><b>{fmt(s.pageviews30d)}</b><span>page views, last 30 days</span></div>
        <div className="stat"><b>{fmt(s.subscribers)}</b><span>newsletter subscribers</span></div>
        <div className="stat"><b>{fmt(s.tools)}</b><span>tools listed</span></div>
        <div className="stat"><b>{fmt(s.sponsorClicks30d)}</b><span>outbound clicks, last 30 days</span></div>
      </div>
      <p className="muted" style={{ fontSize: 14 }}>Page views are counted by our own first-party counter{s.since ? ` since ${s.since}` : ""}. No bots filtering beyond basics, so treat as approximate.</p>
      <div className="grid" style={{ marginTop: 18 }}>
        <article className="card featured"><span className="pill">Available now</span><h3>Featured tool slot</h3>
          <p>Your tool at the top of the home page picks and in the site-wide bar for a month, clearly labelled "Sponsored". All clicks go through a tracked link and we share the click count.</p><p><b>{FEATURED_PRICE_LABEL}</b></p></article>
        <article className="card"><span className="pill">Available now</span><h3>Site-wide bar slot</h3>
          <p>Your tool's name in the slim bar at the top of every page for a month, clearly labelled "Sponsored". A lighter way to be seen everywhere without the featured placement.</p><p><b>{BAR_PRICE_LABEL}</b></p></article>
        {newsletterOpen ? (
          <article className="card"><span className="pill">Available now</span><h3>Newsletter ad</h3>
            <p>A "Sponsored by" line in the weekly email to our {fmt(s.subscribers)} subscribers.</p><p><b>{NEWSLETTER_PRICE_LABEL}</b></p></article>
        ) : (
          <article className="card"><span className="pill">Coming later</span><h3>Newsletter ad</h3>
            <p>A "Sponsored by" line in the weekly email. We'll open this once the list passes {fmt(NEWSLETTER_AD_MIN_SUBSCRIBERS)} subscribers, so you only pay for real readers.</p></article>
        )}
        <article className="card"><span className="pill">Always free</span><h3>Regular listing</h3><p>Listings are free and editorial: we only list tools that are beginner-friendly, and we never sell a "free plan is enough" verdict.</p></article>
      </div>
      <div className="prose">
        <h2>How it works</h2>
        <ul>
          <li>Every paid spot is labelled "Sponsored", and its links are marked as sponsored for search engines.</li>
          <li>You get the click count for your link at the end of the month.</li>
          <li>The price you agree is fixed for the month you book. Prices may go up for new bookings as traffic grows.</li>
          <li>We don't promise sales, rankings or a set number of clicks.</li>
        </ul>
      </div>
      <div className="prose"><h2>Get in touch</h2><p className="muted">No payment here. Tell us about your tool and we'll reply by email with available dates.</p></div>
      <InquiryForm newsletterOpen={newsletterOpen} />
    </div>
  );
}
