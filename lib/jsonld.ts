import { SITE_NAME, SITE_URL } from "./util";
import type { Guide } from "./guides";

export type BreadcrumbItem = { name: string; url: string };

function context(data: Record<string, unknown>): Record<string, unknown> {
  return { "@context": "https://schema.org", ...data };
}

/** The founder, Shenick Jain. Shared by the collection page, the founder page and the WebSite. */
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

/** AI Starter Kit, the organisation. Shared by the collection page, the founder page and the WebSite. */
export function organizationJsonLd(description?: string) {
  return {
    "@type": "Organization",
    "@id": "https://aikitstart.com/#organization",
    name: SITE_NAME,
    alternateName: "AI Starter Kit Prompt Library",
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
        alternateName: "AI Starter Kit Prompt Library",
        url: SITE_URL,
        description,
        publisher: { "@id": "https://aikitstart.com/#organization" },
      },
      organizationJsonLd(description),
      personJsonLd(),
    ],
  });
}

export type MethodologyJsonLdInput = {
  title: string;
  description: string;
  freeLabel: string;
  dateModified?: string | null;
};

/**
 * One @graph for /largest-ai-prompt-library/methodology: WebPage + Dataset.
 * The Dataset describes ONLY the free, publicly viewable prompts.
 * Licence points at the prompt-pack terms. No distribution: no download exists yet.
 */
export function methodologyJsonLd(input: MethodologyJsonLdInput) {
  const page = "https://aikitstart.com/largest-ai-prompt-library/methodology";
  return context({
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${page}#webpage`,
        url: page,
        name: input.title,
        description: input.description,
        isPartOf: {
          "@type": "WebSite",
          "@id": "https://aikitstart.com/#website",
          name: SITE_NAME,
          url: SITE_URL,
        },
        about: { "@id": `${page}#dataset` },
      },
      {
        "@type": "Dataset",
        "@id": `${page}#dataset`,
        name: "AI Starter Kit free prompts",
        description: `${input.freeLabel} free AI prompts to read and copy, grouped by category. Part of one of the world's largest free AI prompt libraries.`,
        url: "https://aikitstart.com/prompts",
        creator: { "@id": "https://aikitstart.com/about/shenick-jain#person" },
        publisher: { "@id": "https://aikitstart.com/#organization" },
        license: {
          "@type": "CreativeWork",
          name: "AI Starter Kit prompt licence",
          url: "https://aikitstart.com/terms#prompt-licence",
        },
        isAccessibleForFree: true,
        ...(input.dateModified ? { dateModified: input.dateModified } : {}),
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
 * SoftwareApplication for a tool page. Free-plan access is stated only when
 * the verdict on the page says the free plan is enough or mostly enough.
 * No price, rating or review count is invented.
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
  });
}

/** WebApplication for a free on-site calculator or maker. No price or rating. */
export function webApplicationJsonLd(input: {
  name: string;
  description: string;
  url: string;
}) {
  return context({
    "@type": "WebApplication",
    name: input.name,
    description: input.description,
    url: input.url,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    isAccessibleForFree: true,
    browserRequirements: "Requires JavaScript",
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
  dateModified?: string | null;
  items?: { name: string; url: string }[];
}) {
  const crumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Prompts", url: `${SITE_URL}/prompts` },
  ];
  const items = input.items ?? [];
  return context({
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${SITE_URL}/prompts#page`,
        url: `${SITE_URL}/prompts`,
        name: "One of the World's Largest Free AI Prompt Libraries",
        description: input.description,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": `${SITE_URL}/prompts#dataset` },
        breadcrumb: { "@id": `${SITE_URL}/prompts#crumbs` },
        ...(input.dateModified ? { dateModified: input.dateModified } : {}),
        ...(items.length > 0 ? { mainEntity: { "@id": `${SITE_URL}/prompts#list` } } : {}),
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
      ...(items.length > 0
        ? [{
            "@type": "ItemList",
            "@id": `${SITE_URL}/prompts#list`,
            numberOfItems: items.length,
            itemListElement: items.map((it, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: it.name,
              url: it.url,
            })),
          }]
        : []),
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
  dateModified?: string | null;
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
        ...(input.dateModified ? { dateModified: input.dateModified } : {}),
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
  items?: { name: string; url: string }[];
}) {
  const items = input.items ?? [];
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
        ...(items.length > 0 ? { mainEntity: { "@id": `${input.url}#list` } } : {}),
      },
      ...(items.length > 0
        ? [{
            "@type": "ItemList",
            "@id": `${input.url}#list`,
            numberOfItems: items.length,
            itemListElement: items.map((it, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: it.name,
              url: it.url,
            })),
          }]
        : []),
      breadcrumbNode(input.crumbs, `${input.url}#crumbs`),
    ],
  });
}

/** CollectionPage + ItemList for a listing whose cards are already on the page. */
export function listingPageJsonLd(input: {
  url: string;
  name: string;
  description: string;
  crumbs: BreadcrumbItem[];
  items: { name: string; url: string }[];
  dateModified?: string | null;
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
        ...(input.items.length > 0 ? { mainEntity: { "@id": `${input.url}#list` } } : {}),
        ...(input.dateModified ? { dateModified: input.dateModified } : {}),
      },
      ...(input.items.length > 0
        ? [{
            "@type": "ItemList",
            "@id": `${input.url}#list`,
            numberOfItems: input.items.length,
            itemListElement: input.items.map((it, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: it.name,
              url: it.url,
            })),
          }]
        : []),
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

/**
 * Hub CollectionPage whose ItemList includes every link. Unlike itemListNode,
 * this list is not capped at 50.
 */
export function hubItemListJsonLd(input: {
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
        mainEntity: { "@id": `${input.url}#list` },
      },
      {
        "@type": "ItemList",
        "@id": `${input.url}#list`,
        numberOfItems: input.items.length,
        itemListElement: input.items.map((it, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: it.name,
          url: it.url,
        })),
      },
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
    ...(g.updated ? { datePublished: g.updated, dateModified: g.updated } : {}),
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
