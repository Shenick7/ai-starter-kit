import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { SignupForm } from "@/components/Forms";
import { listingPageJsonLd } from "@/lib/jsonld";
import { SHOP_TOOLS } from "@/lib/shop-tools";
import { SITE_URL } from "@/lib/util";
import { ogBase } from "@/lib/og-defaults";

const URL = `${SITE_URL}/shop-tools`;
const TITLE = "Free Calculators for Shops: GST, Profit Margin, Discount and WhatsApp Link";
const DESCRIPTION = "Free calculators for shop owners that work on your phone: GST, profit margin, discount and Buy 2 Get 1, EMI, break-even, price per unit, a WhatsApp link maker and a WhatsApp quote maker. No sign-up, nothing you type is sent anywhere.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | AI Starter Kit` },
  description: DESCRIPTION,
  alternates: { canonical: "/shop-tools" },
  openGraph: { ...ogBase(), title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function ShopToolsPage() {
  return (
    <div>
      <JsonLd data={listingPageJsonLd({
        url: URL,
        name: TITLE,
        description: DESCRIPTION,
        crumbs: [{ name: "Home", url: SITE_URL }, { name: "Shop calculators", url: URL }],
        items: SHOP_TOOLS.map((t) => ({ name: t.name, url: `${SITE_URL}/shop-tools/${t.slug}` })),
      })} />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/free-tools">Free tools</Link> / Shop calculators</p>
      <div className="prose">
        <h1>Free calculators for your shop 🧮</h1>
        <p>
          <strong>Free. No sign-up.</strong> Everything works on your phone, and nothing you type leaves it. Each tool also has a ready AI prompt for the next question.
        </p>
      </div>
      <div className="grid">
        {SHOP_TOOLS.map((t) => (
          <article key={t.slug} className="card">
            <h3><Link href={`/shop-tools/${t.slug}`}>{`${t.emoji} ${t.name}`}</Link></h3>
            <p>{t.short}</p>
          </article>
        ))}
      </div>
      <div className="prose">
        <section className="signup">
          <h2>Get one AI trick a week</h2>
          <p>One new prompt or tool for your business every week. Free, and you can leave any time.</p>
          <SignupForm source="shop-tools" />
        </section>
        <h2>Want more?</h2>
        <ul>
          <li><Link href="/reel-hooks">Reel hooks for shops</Link>: opening lines that make people watch your Reels.</li>
          <li><Link href="/festival-posts">Festival post maker</Link>: a ready post for Pongal, New Year or any offer.</li>
          <li><Link href="/review-reply">Google review reply maker</Link>: paste a review and get a polite owner reply.</li>
        </ul>
      </div>
    </div>
  );
}
