import { SITE_NAME, SITE_URL } from "./util";
import type { Guide } from "./guides";

export type BreadcrumbItem = { name: string; url: string };

function context(data: Record<string, unknown>): Record<string, unknown> {
  return { "@context": "https://schema.org", ...data };
}

/** The founder, Shenick Jain. Shared by /world-record, the founder page and the WebSite. */
export function personJsonLd() {
  return {
    "@type": "Person",
    "@id": "https://aikitstart.com/about/shenick-jain#person",
    name: "Shenick Jain",
    url: "https://aikitstart.com/about/shenick-jain",
    jobTitle: "Founder, AI Starter Kit",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Ambur",
      addressRegion: "Tamil Nadu",
      addressCountry: "IN",
    },
    sameAs: ["https://x.com/Shenick_7", "https://instagram.com/shenick7"],
    worksFor: { "@id": "https://aikitstart.com/#organization" },
  };
}

/** AI Starter Kit, the organisation. Shared by /world-record, the founder page and the WebSite. */
export function organizationJsonLd() {
  return {
    "@type": "Organization",
    "@id": "https://aikitstart.com/#organization",
    name: SITE_NAME,
    url: "https://aikitstart.com",
    founder: { "@id": "https://aikitstart.com/about/shenick-jain#person" },
  };
}

/** WebSite, for the homepage. */
export function websiteJsonLd() {
  return context({
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://aikitstart.com/#website",
        name: SITE_NAME,
        url: SITE_URL,
        description:
          "A growing library of AI prompts in 1,000+ categories, with 25 free to copy in each. Beginner-friendly AI tools sorted by task, with plain-English how-to-start steps and honest answers on whether the free plan is enough.",
        publisher: { "@id": "https://aikitstart.com/#organization" },
      },
      organizationJsonLd(),
      personJsonLd(),
    ],
  });
}

export type WorldRecordJsonLdInput = {
  title: string;
  description: string;
  categoryCount: number;
  totalCount: number;
  freeCount: number;
};

/** One @graph for /world-record: Person, Organization, WebPage, Dataset, BreadcrumbList. */
export function worldRecordJsonLd(input: WorldRecordJsonLdInput) {
  return context({
    "@graph": [
      personJsonLd(),
      organizationJsonLd(),
      {
        "@type": "WebPage",
        "@id": "https://aikitstart.com/world-record#webpage",
        url: "https://aikitstart.com/world-record",
        name: input.title,
        description: input.description,
        isPartOf: {
          "@type": "WebSite",
          "@id": "https://aikitstart.com/#website",
          name: SITE_NAME,
          url: SITE_URL,
        },
        about: { "@id": "https://aikitstart.com/world-record#dataset" },
      },
      {
        "@type": "Dataset",
        "@id": "https://aikitstart.com/world-record#dataset",
        name: "AI Starter Kit prompt library",
        description:
          "A library of AI prompts grouped by category. 25 prompts in each category are free to read; each category also has a 1,000-prompt paid pack. Record attempt, not yet certified.",
        url: "https://aikitstart.com/prompts",
        creator: { "@id": "https://aikitstart.com/about/shenick-jain#person" },
        publisher: { "@id": "https://aikitstart.com/#organization" },
        license: {
          "@type": "CreativeWork",
          name: "AI Starter Kit prompt licence",
          url: "https://aikitstart.com/terms#prompt-licence",
        },
        variableMeasured: [
          { "@type": "PropertyValue", name: "Categories", value: input.categoryCount },
          { "@type": "PropertyValue", name: "Total prompts", value: input.totalCount },
          { "@type": "PropertyValue", name: "Free prompts", value: input.freeCount },
        ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://aikitstart.com" },
          { "@type": "ListItem", position: 2, name: "World record", item: "https://aikitstart.com/world-record" },
        ],
      },
    ],
  });
}

export type MethodologyJsonLdInput = {
  title: string;
  description: string;
  freeCount: number;
  dateModified: string;
};

/**
 * One @graph for /world-record/methodology: WebPage + Dataset.
 * The Dataset describes ONLY the free, publicly viewable prompts.
 * Licence points at the prompt-pack terms. No distribution: no download exists yet.
 */
export function methodologyJsonLd(input: MethodologyJsonLdInput) {
  return context({
    "@graph": [
      {
        "@type": "WebPage",
        "@id": "https://aikitstart.com/world-record/methodology#webpage",
        url: "https://aikitstart.com/world-record/methodology",
        name: input.title,
        description: input.description,
        isPartOf: {
          "@type": "WebSite",
          "@id": "https://aikitstart.com/#website",
          name: SITE_NAME,
          url: SITE_URL,
        },
        about: { "@id": "https://aikitstart.com/world-record/methodology#dataset" },
      },
      {
        "@type": "Dataset",
        "@id": "https://aikitstart.com/world-record/methodology#dataset",
        name: "AI Starter Kit free prompts",
        description: `${input.freeCount.toLocaleString("en-IN")} free AI prompts to read and copy, grouped by category. Record attempt, not yet certified.`,
        url: "https://aikitstart.com/prompts",
        creator: { "@id": "https://aikitstart.com/about/shenick-jain#person" },
        publisher: { "@id": "https://aikitstart.com/#organization" },
        license: {
          "@type": "CreativeWork",
          name: "AI Starter Kit prompt licence",
          url: "https://aikitstart.com/terms#prompt-licence",
        },
        isAccessibleForFree: true,
        dateModified: input.dateModified,
      },
    ],
  });
}

/** ProfilePage for the founder page. mainEntity is the full Person node. */
export function profilePageJsonLd() {
  return context({
    "@type": "ProfilePage",
    mainEntity: personJsonLd(),
    url: "https://aikitstart.com/about/shenick-jain",
    name: "Shenick Jain",
  });
}

/** ItemList of tools, for the homepage picks and category pages. */
export function itemListJsonLd(items: { name: string; url: string }[]) {
  return context({
    "@type": "ItemList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      url: it.url,
    })),
  });
}

/** Breadcrumb trail, for tool, category and guide pages. */
export function breadcrumbJsonLd(items: BreadcrumbItem[]) {
  return context({
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  });
}

export type ToolJsonLdInput = {
  slug: string;
  name: string;
  tagline: string;
  url: string;
  categories: readonly string[];
  verdict: string;
};

/**
 * SoftwareApplication for a tool page. A free-plan offer is only included
 * when the tool actually has a free plan (verdict "yes" or "mostly");
 * no price is ever invented.
 */
export function softwareApplicationJsonLd(
  t: ToolJsonLdInput,
  categoryLabel: string,
) {
  const hasFreePlan = t.verdict === "yes" || t.verdict === "mostly";
  return context({
    "@type": "SoftwareApplication",
    name: t.name,
    description: t.tagline,
    url: `${SITE_URL}/tools/${t.slug}`,
    applicationCategory: categoryLabel,
    operatingSystem: "Web",
    sameAs: t.url,
    isAccessibleForFree: hasFreePlan,
    ...(hasFreePlan
      ? { offers: { "@type": "Offer", price: "0", priceCurrency: "INR" } }
      : {}),
  });
}

/** FAQPage for tool, category and compare pages. */
export function faqJsonLd(faqs: { q: string; a: string }[]) {
  return context({
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  });
}

/** Article for a Learn guide page. */
export function articleJsonLd(g: Guide) {
  return context({
    "@type": "Article",
    headline: g.title,
    description: g.description,
    author: { "@type": "Person", name: "Shenick Jain", url: "https://x.com/Shenick_7" },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    datePublished: g.updated ?? "2026-11-10",
    mainEntityOfPage: `${SITE_URL}/learn/${g.slug}`,
  });
}
