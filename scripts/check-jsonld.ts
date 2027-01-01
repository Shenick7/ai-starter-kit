// Validates the JSON-LD builders against schema.org shape rules used on
// aikitstart.com. Fails if a builder invents ratings, review counts or prices.
import assert from "node:assert/strict";
import {
  articleJsonLd,
  categoryCollectionJsonLd,
  faqJsonLd,
  groupCollectionJsonLd,
  listingPageJsonLd,
  promptsLibraryJsonLd,
  softwareApplicationJsonLd,
  webApplicationJsonLd,
  websiteJsonLd,
} from "../lib/jsonld";
import { serializeJsonLd } from "../lib/json-ld";
import { SITE_URL } from "../lib/util";
import { GUIDES } from "../lib/guides";

const FORBIDDEN = ["aggregateRating", "reviewCount", "ratingValue", "priceCurrency", "\"price\""];

function walk(value: unknown, path: string, types: Set<string>) {
  if (Array.isArray(value)) {
    value.forEach((item, i) => walk(item, `${path}[${i}]`, types));
    return;
  }
  if (!value || typeof value !== "object") return;
  const node = value as Record<string, unknown>;
  if (typeof node["@type"] === "string") types.add(node["@type"]);
  if (node["@type"] === "ListItem") {
    assert.equal(typeof node.position, "number", `${path} ListItem needs position`);
    assert.ok(node.name || node.item || node.url, `${path} ListItem needs a name or URL`);
  }
  if (node["@type"] === "ItemList") {
    const items = node.itemListElement;
    assert.ok(Array.isArray(items) && items.length > 0, `${path} ItemList needs items`);
    assert.equal(node.numberOfItems ?? items.length, items.length, `${path} numberOfItems must match`);
  }
  for (const [key, child] of Object.entries(node)) walk(child, `${path}.${key}`, types);
}

function check(name: string, data: unknown, requiredType: string) {
  const raw = serializeJsonLd(data);
  for (const bad of FORBIDDEN) {
    assert.equal(raw.includes(bad), false, `${name} must not include ${bad}`);
  }
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  assert.equal(parsed["@context"], "https://schema.org", `${name} needs schema.org context`);
  const types = new Set<string>();
  walk(parsed, name, types);
  assert.ok(types.has(requiredType), `${name} missing ${requiredType}; got ${[...types].join(", ")}`);
  console.log(`ok ${name}: ${[...types].join(", ")}`);
}

check("website", websiteJsonLd("Free AI prompt library"), "WebSite");
check("faq", faqJsonLd([{ q: "Are prompts free?", a: "Yes." }]), "FAQPage");
check("listing", listingPageJsonLd({
  url: `${SITE_URL}/tools`,
  name: "All tools",
  description: "Every tool",
  crumbs: [{ name: "Home", url: SITE_URL }, { name: "All tools", url: `${SITE_URL}/tools` }],
  items: [{ name: "ChatGPT", url: `${SITE_URL}/tools/chatgpt` }],
}), "ItemList");
check("group", groupCollectionJsonLd({
  url: `${SITE_URL}/prompts/groups/create`,
  name: "Create AI prompts",
  description: "Create prompts",
  crumbs: [{ name: "Home", url: SITE_URL }],
  items: [{ name: "Art AI prompts", url: `${SITE_URL}/prompts/art` }],
}), "ItemList");
check("category prompts", categoryCollectionJsonLd({
  url: `${SITE_URL}/prompts/yoga`,
  name: "Yoga AI prompts",
  description: "Yoga prompts",
  crumbs: [{ name: "Home", url: SITE_URL }],
  items: ["A 10-minute morning yoga routine for beginners"],
  dateModified: "2026-12-30T13:26:18.457Z",
}), "ItemList");
check("prompts library", promptsLibraryJsonLd({
  description: "Free prompts",
  faqs: [{ q: "Free?", a: "Yes." }],
  cats: 1000,
  total: 1000000,
  free: 1000000,
  datasetDescription: "Free prompt library",
  dateModified: "2026-12-30T13:26:18.457Z",
  items: [{ name: "Create AI prompts", url: `${SITE_URL}/prompts/groups/create` }],
}), "ItemList");
check("tool", softwareApplicationJsonLd({
  slug: "chatgpt",
  name: "ChatGPT",
  tagline: "Ask anything",
  url: "https://chatgpt.com",
  categories: ["write"],
  verdict: "yes",
}, "Write"), "SoftwareApplication");
check("shop tool", webApplicationJsonLd({
  name: "GST calculator",
  description: "Add or remove GST",
  url: `${SITE_URL}/shop-tools/gst-calculator`,
}), "WebApplication");
check("guide", articleJsonLd(GUIDES[0]), "Article");

console.log("JSON-LD schema check passed");
