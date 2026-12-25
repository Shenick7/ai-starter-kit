import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Calistoga, DM_Sans } from "next/font/google";
import "./globals.css";

// Display serif for headings + clean sans for body, matching the
// reference site's type pairing (our own text and content, new look).
const displayFont = Calistoga({ weight: "400", subsets: ["latin"], variable: "--font-display" });
const sansFont = DM_Sans({ subsets: ["latin"], variable: "--font-sans" });
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import SponsorBar from "@/components/SponsorBar";
import CookieNotice from "@/components/CookieNotice";
import MainNav from "@/components/MainNav";
import Pageview from "@/components/Pageview";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import { activeSponsor } from "@/lib/db";
import { SITE_NAME, SITE_URL } from "@/lib/util";
import { LOWEST_PRICE_LABEL } from "@/lib/prices";
import { collectionBySlug, FOOTER_COLLECTION_SLUGS } from "@/lib/seo-collections";
import { FREE_TOOLS } from "@/lib/free-tools";

// The lowest revalidate of a route's layouts and page wins, so this value
// is a ceiling for every page on the site. At 300 it cut the category
// pages' own 3600 down to 5 minutes (x-nextjs-stale-time: 300 on
// /prompts/yoga, 23 Dec 2026): each ~200KB category page was rebuilt 12
// times an hour, and ISR writes were the largest hosting cost. Detail and
// guide pages cache for 7 days, so this ceiling is 7 days too. Home,
// category, and sitemap routes set 24 hours themselves. Approving a
// sponsor or a tool revalidates this layout straight away
// (app/api/admin/approve, app/api/admin/sponsors); a sponsor week that
// starts or ends on its own shows within 7 days.
export const revalidate = 604800;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "One of the Largest Free AI Prompt Libraries | AI Starter Kit", template: `%s | ${SITE_NAME}` },
  description: "One of the world's largest free AI prompt libraries, by our count. Free AI prompts to copy, plus beginner-friendly AI tools sorted by task.",
  authors: [{ name: "Shenick Jain", url: "https://x.com/Shenick_7" }],
  creator: "Shenick Jain",
  // No default og:url: pages that set no url of their own (search, saved)
  // claimed to be the homepage when shared.
  openGraph: { type: "website", siteName: SITE_NAME },
  twitter: { card: "summary_large_image", creator: "@Shenick_7" },
  verification: { google: "OMV1aayOgp3OCvpHgVD2pFS5mJdjJJ20srwvZbw_jTo", other: { "aiproducts-verification": "aip-775084cb028dad20052f059d" } },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#034694" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await activeSponsor("bar");
  return (
    <html lang="en" className={`${displayFont.variable} ${sansFont.variable}`}>
      <body>
        {s ? (
          <SponsorBar id={`s${s.id}`} label="Sponsored" text={s.headline || s.sponsor_name} href={`/go/${s.go_slug}`} />
        ) : (
          <SponsorBar id="house1" label="Advertise" text={`Built an AI tool? Feature it here from ${LOWEST_PRICE_LABEL}.`} href="/sponsor" />
        )}
        <header className="top"><div className="wrap">
          <Link href="/" className="logo">AI Starter <span>Kit</span></Link>
          <MainNav />
        </div></header>
        <main className="wrap">{children}</main>
        <footer className="ft"><div className="wrap">
          <div><b>One of the World&apos;s Largest Free AI Prompt Libraries</b>, by our count. <Link href="/largest-ai-prompt-library">Live counts</Link> · <Link href="/largest-ai-prompt-library/methodology">How we compare</Link>.</div>
          <div>© {new Date().getFullYear()} {SITE_NAME}. Free-plan info is checked against each tool&apos;s own pricing page; plans change, so always confirm before paying.</div>
          <div className="row">Free tools: {FREE_TOOLS.map((t) => <Link key={t.href} href={t.href}>{t.footer}</Link>)}</div>
          <div className="row"><Link href="/prompts">Prompts</Link><Link href="/collections">Collections</Link><Link href="/learn">Learn</Link><Link href="/tools">AI tools</Link><Link href="/compare">Compare tools</Link><Link href="/open-source">Open source</Link><Link href="/largest-ai-prompt-library">Live counts</Link><Link href="/submit">Submit a tool</Link><Link href="/sponsor">Advertise</Link><Link href="/press">Press</Link><Link href="/about">About</Link><Link href="/contact">Contact</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/refund-policy">Refund policy</Link></div>
          <div className="row">Popular prompts: {FOOTER_COLLECTION_SLUGS.map((slug) => {
            const c = collectionBySlug(slug);
            return c ? <Link key={slug} href={`/collections/${slug}`}>{c.footerLabel}</Link> : null;
          })}</div>
          <div style={{ flexBasis: "100%", fontSize: 13 }}>A <Link href="/about/shenick-jain">Shenick Jain</Link> Product · <a href="https://x.com/Shenick_7" target="_blank" rel="noopener me">X</a> · <a href="https://instagram.com/shenick7" target="_blank" rel="noopener me">Instagram</a></div>
        </div></footer>
        <Pageview />
        <Analytics />
        <GoogleAnalytics />
        <SpeedInsights />
        <CookieNotice />
      </body>
    </html>
  );
}
