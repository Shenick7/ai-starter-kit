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
export function organizationJsonLd(description?: string) {
  return {
    "@type": "Organization",
    "@id": "https://aikitstart.com/#organization",
    name: SITE_NAME,
    url: "https://aikitstart.com",
    founder: { "@id": "https://aikitstart.com/about/shenick-jain#person" },
    sameAs: ["https://x.com/Shenick_7", "https://instagram.com/shenick7"],
    ...(description ? { description } : {}),
  };
}

/** WebSite, for the homepage. Counts are the rounded-down library size. */
export function websiteJsonLd(description: string) {
  return context({
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://aikitstart.com/#website",
        name: SITE_NAME,
        url: SITE_URL,
        description,
        publisher: { "@id": "https://aikitstart.com/#organization" },
      },
      organizationJsonLd(description),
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
        description: input.description,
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
  freeLabel: string;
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
        description: `${input.freeLabel} free AI prompts to read and copy, grouped by category. Record attempt, not yet certified.`,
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

export function breadcrumbNode(items: BreadcrumbItem[], id?: string) {
  return {
    "@type": "BreadcrumbList",
    ...(id ? { "@id": id } : {}),
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

export function itemListNode(items: { name: string; url: string }[], id?: string) {
  return {
    "@type": "ItemList",
    ...(id ? { "@id": id } : {}),
    itemListElement: items.slice(0, 50).map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      url: it.url,
    })),
  };
}

export function datasetNode(input: {
  id: string;
  name: string;
  description: string;
  url: string;
  cats: number;
  total: number;
  free: number;
}) {
  return {
    "@type": "Dataset",
    "@id": input.id,
    name: input.name,
    description: input.description,
    url: input.url,
    creator: { "@id": "https://aikitstart.com/about/shenick-jain#person" },
    publisher: { "@id": "https://aikitstart.com/#organization" },
    isAccessibleForFree: true,
    license: "https://aikitstart.com/terms#prompt-licence",
    inLanguage: "en",
    variableMeasured: [
      { "@type": "PropertyValue", name: "Categories", value: input.cats },
      { "@type": "PropertyValue", name: "Total prompts", value: input.total },
      { "@type": "PropertyValue", name: "Free prompts", value: input.free },
    ],
  };
}

export function promptsLibraryJsonLd(input: {
  description: string;
  faqs: { q: string; a: string }[];
  cats: number;
  total: number;
  free: number;
  datasetDescription: string;
}) {
  const crumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Prompts", url: `${SITE_URL}/prompts` },
  ];
  return context({
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${SITE_URL}/prompts#page`,
        url: `${SITE_URL}/prompts`,
        name: "AI prompt library",
        description: input.description,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": `${SITE_URL}/prompts#dataset` },
        breadcrumb: { "@id": `${SITE_URL}/prompts#crumbs` },
      },
      datasetNode({
        id: `${SITE_URL}/prompts#dataset`,
        name: "AI Starter Kit prompt library",
        description: input.datasetDescription,
        url: `${SITE_URL}/prompts`,
        cats: input.cats,
        total: input.total,
        free: input.free,
      }),
      breadcrumbNode(crumbs, `${SITE_URL}/prompts#crumbs`),
      {
        "@type": "FAQPage",
        mainEntity: input.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  });
}

export function categoryCollectionJsonLd(input: {
  url: string;
  name: string;
  description: string;
  crumbs: BreadcrumbItem[];
  /** Titles of the free prompts rendered on this page, in page order. */
  items?: string[];
}) {
  const names = (input.items ?? []).map((n) => n.trim()).filter(Boolean);
  return context({
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${input.url}#page`,
        url: input.url,
        name: input.name,
        description: input.description,
        isPartOf: { "@id": `${SITE_URL}/prompts#page` },
        breadcrumb: { "@id": `${input.url}#crumbs` },
        inLanguage: "en",
        isAccessibleForFree: true,
        ...(names.length > 0 ? { mainEntity: { "@id": `${input.url}#prompts` } } : {}),
      },
      breadcrumbNode(input.crumbs, `${input.url}#crumbs`),
      ...(names.length > 0
        ? [{
            "@type": "ItemList",
            "@id": `${input.url}#prompts`,
            name: `Free ${input.name}`,
            numberOfItems: names.length,
            itemListOrder: "https://schema.org/ItemListUnordered",
            itemListElement: names.map((name, i) => ({ "@type": "ListItem", position: i + 1, name })),
          }]
        : []),
    ],
  });
}

export function groupCollectionJsonLd(input: {
  url: string;
  name: string;
  description: string;
  crumbs: BreadcrumbItem[];
}) {
  return context({
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${input.url}#page`,
        url: input.url,
        name: input.name,
        description: input.description,
        isPartOf: { "@id": `${SITE_URL}/prompts#page` },
        breadcrumb: { "@id": `${input.url}#crumbs` },
      },
      breadcrumbNode(input.crumbs, `${input.url}#crumbs`),
    ],
  });
}

export function hubCollectionJsonLd(input: {
  url: string;
  name: string;
  description: string;
  crumbs: BreadcrumbItem[];
  items: { name: string; url: string }[];
}) {
  return context({
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${input.url}#page`,
        url: input.url,
        name: input.name,
        description: input.description,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        breadcrumb: { "@id": `${input.url}#crumbs` },
      },
      itemListNode(input.items, `${input.url}#list`),
      breadcrumbNode(input.crumbs, `${input.url}#crumbs`),
    ],
  });
}

/** Article for a Learn guide page. */
export function articleJsonLd(g: Guide) {
  return context({
    "@type": "Article",
    headline: g.title,
    description: g.description,
    image: `${SITE_URL}/prompts/opengraph-image`,
    author: { "@id": "https://aikitstart.com/about/shenick-jain#person" },
    publisher: { "@id": "https://aikitstart.com/#organization" },
    datePublished: g.updated ?? "2026-11-10",
    ...(g.updated ? { dateModified: g.updated } : {}),
    mainEntityOfPage: `${SITE_URL}/learn/${g.slug}`,
  });
}

export function popularCategoriesJsonLd(input: {
  url: string;
  name: string;
  description: string;
  crumbs: BreadcrumbItem[];
  items: { name: string; url: string }[];
}) {
  return context({
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${input.url}#page`,
        url: input.url,
        name: input.name,
        description: input.description,
        isPartOf: { "@id": `${SITE_URL}/prompts#page` },
        breadcrumb: { "@id": `${input.url}#crumbs` },
        mainEntity: { "@id": `${input.url}#list` },
        inLanguage: "en",
        isAccessibleForFree: true,
      },
      breadcrumbNode(input.crumbs, `${input.url}#crumbs`),
      {
        "@type": "ItemList",
        "@id": `${input.url}#list`,
        numberOfItems: input.items.length,
        itemListElement: input.items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: it.url })),
      },
    ],
  });
}
