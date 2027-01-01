import { test } from "node:test";
import assert from "node:assert/strict";
import { serializeJsonLd } from "./json-ld";
import { faqJsonLd, hubItemListJsonLd, listingPageJsonLd, softwareApplicationJsonLd, webApplicationJsonLd, websiteJsonLd } from "./jsonld";
import { SITE_URL } from "./util";

test("a title containing </script> cannot close the script tag", () => {
  const out = serializeJsonLd({ name: "Bad </script><img src=x onerror=alert(1)> title" });
  assert.ok(!out.includes("</script>"));
  assert.ok(!out.includes("<"));
  assert.ok(!out.includes(">"));
});

test("escaped output parses back to exactly the same data", () => {
  const data = {
    "@type": "ItemList",
    name: "Tom & Jerry <prompts> \u2028 line \u2029 para",
    items: ["a < b", "c > d", "e & f", "हिंदी", "தமிழ்"],
  };
  assert.deepEqual(JSON.parse(serializeJsonLd(data)), data);
});

test("plain data is unchanged apart from escapes", () => {
  const data = { "@context": "https://schema.org", "@type": "WebSite", name: "AI Starter Kit" };
  assert.equal(serializeJsonLd(data), JSON.stringify(data));
});

test("hubItemListJsonLd lists every item past 50 and serializes cleanly", () => {
  const url = `${SITE_URL}/learn`;
  const items = Array.from({ length: 100 }, (_, i) => ({
    name: i === 0 ? "Item <1> & friends" : `Guide ${i + 1}`,
    url: `${url}/guide-${i + 1}`,
  }));
  const data = hubItemListJsonLd({
    url,
    name: "Learn AI",
    description: "Short guides",
    crumbs: [
      { name: "Home", url: SITE_URL },
      { name: "Learn", url },
    ],
    items,
  });
  const graph = data["@graph"] as Array<Record<string, unknown>>;
  const page = graph[0];
  assert.equal(page["@type"], "CollectionPage");
  assert.equal(page["@id"], `${url}#page`);
  assert.deepEqual(page.isPartOf, { "@id": `${SITE_URL}/#website` });
  assert.deepEqual(page.breadcrumb, { "@id": `${url}#crumbs` });
  assert.deepEqual(page.mainEntity, { "@id": `${url}#list` });

  const list = graph[1];
  assert.equal(list["@type"], "ItemList");
  assert.equal(list["@id"], `${url}#list`);
  assert.equal(list.numberOfItems, 100);
  const elements = list.itemListElement as Array<{ "@type": string; position: number; name: string; url: string }>;
  assert.equal(elements.length, 100);
  assert.equal(elements[0]["@type"], "ListItem");
  assert.equal(elements[0].position, 1);
  assert.equal(elements[0].name, "Item <1> & friends");
  assert.equal(elements[99].position, 100);
  assert.equal(elements[99].name, "Guide 100");
  assert.equal(elements[99].url, `${url}/guide-100`);

  const crumbs = graph[2];
  assert.equal(crumbs["@type"], "BreadcrumbList");
  assert.equal(crumbs["@id"], `${url}#crumbs`);

  const serialized = serializeJsonLd(data);
  assert.equal(serialized.includes("<"), false);
  assert.equal(serialized.includes(">"), false);
  const parsed = JSON.parse(serialized) as { "@graph": Array<Record<string, unknown>> };
  const parsedList = parsed["@graph"][1];
  assert.equal(parsedList.numberOfItems, 100);
  assert.equal((parsedList.itemListElement as unknown[]).length, 100);
  assert.equal((parsedList.itemListElement as Array<{ name: string; position: number }>)[0].name, "Item <1> & friends");
  assert.equal((parsedList.itemListElement as Array<{ position: number }>)[54].position, 55);
});

test("websiteJsonLd does not emit retired SearchAction markup", () => {
  const data = websiteJsonLd("Free AI prompt library") as { "@graph": Record<string, unknown>[] };
  const site = data["@graph"].find((n) => n["@type"] === "WebSite") as Record<string, unknown>;
  assert.ok(site, "WebSite node present");
  assert.equal(site.potentialAction, undefined);
});

test("faqJsonLd emits valid FAQPage schema", () => {
  const data = faqJsonLd([{ q: "Are prompts free?", a: "Yes, 100% free." }]) as {
    "@type": string;
    mainEntity: { "@type": string; name: string }[];
  };
  assert.equal(data["@type"], "FAQPage");
  assert.equal(data.mainEntity.length, 1);
  assert.equal(data.mainEntity[0].name, "Are prompts free?");
});

test("listingPageJsonLd lists every visible item and invents no ratings", () => {
  const url = `${SITE_URL}/compare`;
  const data = listingPageJsonLd({
    url,
    name: "Compare AI tools",
    description: "Side-by-side comparisons",
    crumbs: [
      { name: "Home", url: SITE_URL },
      { name: "Compare", url },
    ],
    items: [
      { name: "ChatGPT vs Gemini vs Claude", url: `${url}/chatgpt-vs-gemini-vs-claude` },
    ],
  });
  const graph = data["@graph"] as Array<Record<string, unknown>>;
  assert.equal(graph[0]["@type"], "CollectionPage");
  const list = graph[1];
  assert.equal(list["@type"], "ItemList");
  assert.equal(list.numberOfItems, 1);
  const raw = JSON.stringify(data);
  assert.equal(raw.includes("aggregateRating"), false);
  assert.equal(raw.includes("reviewCount"), false);
  assert.equal(raw.includes("priceCurrency"), false);
});

test("softwareApplicationJsonLd states free access without a made-up price", () => {
  const data = softwareApplicationJsonLd({
    slug: "chatgpt",
    name: "ChatGPT",
    tagline: "Ask anything",
    url: "https://chatgpt.com",
    categories: ["write"],
    verdict: "yes",
  }, "Write") as Record<string, unknown>;
  assert.equal(data["@type"], "SoftwareApplication");
  assert.equal(data.isAccessibleForFree, true);
  assert.equal(data.offers, undefined);
  assert.equal(data.aggregateRating, undefined);
});

test("webApplicationJsonLd describes a free shop calculator", () => {
  const data = webApplicationJsonLd({
    name: "GST calculator",
    description: "Add or remove GST",
    url: `${SITE_URL}/shop-tools/gst-calculator`,
  }) as Record<string, unknown>;
  assert.equal(data["@type"], "WebApplication");
  assert.equal(data.isAccessibleForFree, true);
  assert.equal(data.offers, undefined);
});
