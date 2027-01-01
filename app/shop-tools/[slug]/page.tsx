import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PromptCard from "@/components/PromptCard";
import { SignupForm } from "@/components/Forms";
import {
  BreakEvenCalculator,
  DiscountCalculator,
  EmiCalculator,
  GstCalculator,
  PricePerUnitCalculator,
  ProfitMarginCalculator,
  QuoteMaker,
  WhatsAppLinkMaker,
} from "@/components/ShopToolWidgets";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, webApplicationJsonLd } from "@/lib/jsonld";
import { SHOP_TOOLS, toolBySlug } from "@/lib/shop-tools";
import { SITE_URL } from "@/lib/util";
import { ogBase } from "@/lib/og-defaults";

const WIDGETS: Record<string, () => React.ReactElement> = {
  "gst-calculator": GstCalculator,
  "profit-margin": ProfitMarginCalculator,
  "discount-calculator": DiscountCalculator,
  "whatsapp-link": WhatsAppLinkMaker,
  "emi-calculator": EmiCalculator,
  "break-even": BreakEvenCalculator,
  "price-per-unit": PricePerUnitCalculator,
  "quote-maker": QuoteMaker,
};

export const dynamicParams = false;

export function generateStaticParams() {
  return SHOP_TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const tool = toolBySlug((await params).slug);
  if (!tool) return {};
  const url = `${SITE_URL}/shop-tools/${tool.slug}`;
  return {
    title: { absolute: `${tool.title} | AI Starter Kit` },
    description: tool.description,
    alternates: { canonical: `/shop-tools/${tool.slug}` },
    openGraph: { ...ogBase({ url: "/shop-tools/opengraph-image", width: 1200, height: 630 }), title: tool.title, description: tool.description, url },
    twitter: { card: "summary_large_image", title: tool.title, description: tool.description },
  };
}

export default async function ShopToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const tool = toolBySlug((await params).slug);
  const Widget = tool ? WIDGETS[tool.slug] : undefined;
  if (!tool || !Widget) notFound();
  const url = `${SITE_URL}/shop-tools/${tool.slug}`;
  const others = SHOP_TOOLS.filter((t) => t.slug !== tool.slug);
  const share = `${tool.name}, free for shops: ${url}`;

  return (
    <div>
      <JsonLd data={webApplicationJsonLd({ name: tool.name, description: tool.description, url })} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: SITE_URL }, { name: "Shop calculators", url: `${SITE_URL}/shop-tools` }, { name: tool.name, url }])} />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/shop-tools">Shop calculators</Link> / {tool.name}</p>
      <div className="prose">
        <h1>{`${tool.emoji} ${tool.name}`}</h1>
        <p>{tool.description}</p>
      </div>
      <section className="col">
        <Widget />
      </section>
      <section>
        <h2 className="sec">Ask AI the next question</h2>
        <div className="grid">
          <PromptCard prompt={{ id: `shop-tools-${tool.slug}`, title: tool.prompt.title, category: "shop-tools", text: tool.prompt.text }} />
        </div>
      </section>
      <section className="signup"><h2>Get one AI trick for your shop each week</h2><p>5 minutes, every week. Free.</p><SignupForm source={`shop-tool:${tool.slug}`} /></section>
      <div className="prose">
        <h2>More free tools for your shop</h2>
        <ul>
          {others.map((t) => (
            <li key={t.slug}><Link href={`/shop-tools/${t.slug}`}>{t.name}</Link>: {t.short}</li>
          ))}
          <li><Link href="/start">50 free ChatGPT prompts for your shop</Link>.</li>
        </ul>
        <p>
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
        </p>
      </div>
    </div>
  );
}
