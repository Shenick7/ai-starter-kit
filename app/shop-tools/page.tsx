import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { SignupForm } from "@/components/Forms";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { SHOP_TOOLS } from "@/lib/shop-tools";
import { SITE_URL } from "@/lib/util";

const URL = `${SITE_URL}/shop-tools`;
const TITLE = "Free Calculators for Shops: GST, Profit Margin, Discount and WhatsApp Link";
const DESCRIPTION = "Free tools for shop owners that work on your phone: GST calculator, profit margin, discount and Buy 2 Get 1, and a WhatsApp click-to-chat link maker. No signup, nothing you type is sent anywhere.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | AI Starter Kit` },
  description: DESCRIPTION,
  alternates: { canonical: "/shop-tools" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function ShopToolsPage() {
  return (
    <div>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: SITE_URL }, { name: "Shop tools", url: URL }])} />
      <p className="crumbs"><Link href="/">Home</Link> / Shop tools</p>
      <div className="prose">
        <h1>Free tools for your shop 🧮</h1>
        <p>
          <strong>Free. No signup.</strong> Everything works on your phone, and nothing you type leaves it. Each tool also has a ready AI prompt for the next question.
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
