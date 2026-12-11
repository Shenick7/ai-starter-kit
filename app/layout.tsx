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
import HomeTopBadge from "@/components/HomeTopBadge";
import CookieNotice from "@/components/CookieNotice";
import MainNav from "@/components/MainNav";
import Pageview from "@/components/Pageview";
import { activeSponsor } from "@/lib/db";
import { SITE_NAME, SITE_URL, FEATURED_PRICE_LABEL } from "@/lib/util";
import { seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";
import { collectionBySlug, FOOTER_COLLECTION_SLUGS } from "@/lib/seo-collections";

export const revalidate = 300;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "World's Largest AI Prompt Collection | AI Starter Kit", template: `%s | ${SITE_NAME}` },
  description: "The world's largest AI prompt collection — largest in the world and India. Free AI prompts to copy, plus beginner-friendly AI tools sorted by task.",
  authors: [{ name: "Shenick Jain", url: "https://x.com/Shenick_7" }],
  creator: "Shenick Jain",
  openGraph: { type: "website", siteName: SITE_NAME, url: SITE_URL },
  twitter: { card: "summary_large_image", creator: "@Shenick_7" },
  verification: { google: "OMV1aayOgp3OCvpHgVD2pFS5mJdjJJ20srwvZbw_jTo" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#034694" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [s, stats] = await Promise.all([activeSponsor("bar"), getSeoStats()]);
  const counts = seoCounts(stats);
  return (
    <html lang="en" className={`${displayFont.variable} ${sansFont.variable}`}>
      <body>
        {s ? (
          <SponsorBar id={`s${s.id}`} label="Sponsored" text={s.headline || s.sponsor_name} href={`/go/${s.go_slug}`} />
        ) : (
          <SponsorBar id="house1" label="Advertise" text={`Built an AI tool? Feature it here from ${FEATURED_PRICE_LABEL}.`} href="/sponsor" />
        )}
        <HomeTopBadge total={counts.total} />
        <header className="top"><div className="wrap">
          <Link href="/" className="logo">AI Starter <span>Kit</span></Link>
          <MainNav />
        </div></header>
        <main className="wrap">{children}</main>
        <footer className="ft"><div className="wrap">
          <div><b>World&apos;s Largest AI Prompt Collection</b> — the largest in the world and India. <Link href="/largest-ai-prompt-library">Live counts</Link>.</div>
          <div>© {new Date().getFullYear()} {SITE_NAME}. Free-plan info is checked against each tool&apos;s own pricing page; plans change, so always confirm before paying.</div>
          <div className="row"><Link href="/learn">Learn</Link><Link href="/tools">All tools</Link><Link href="/prompts">Prompts</Link><Link href="/open-source">Open source</Link><Link href="/collections">Collections</Link><Link href="/largest-ai-prompt-library">Largest collection</Link><Link href="/compare">Compare</Link><Link href="/submit">Submit a tool</Link><Link href="/sponsor">Advertise</Link><Link href="/contact">Contact</Link><Link href="/about">About</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/refund-policy">Refund policy</Link></div>
          <div className="row">Popular prompts: {FOOTER_COLLECTION_SLUGS.map((slug) => {
            const c = collectionBySlug(slug);
            return c ? <Link key={slug} href={`/collections/${slug}`}>{c.footerLabel}</Link> : null;
          })}</div>
          <div style={{ flexBasis: "100%", fontSize: 13 }}>A <Link href="/about/shenick-jain">Shenick Jain</Link> product · <a href="https://x.com/Shenick_7" target="_blank" rel="noopener me">X</a> · <a href="https://instagram.com/shenick7" target="_blank" rel="noopener me">Instagram</a></div>
        </div></footer>
        <Pageview />
        <Analytics />
        <SpeedInsights />
        <CookieNotice />
      </body>
    </html>
  );
}
