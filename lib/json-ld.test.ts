import { test } from "node:test";
import assert from "node:assert/strict";
import { serializeJsonLd } from "./json-ld";
import { faqJsonLd, hubItemListJsonLd, websiteJsonLd } from "./jsonld";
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

test("websiteJsonLd includes SearchAction pointing to /prompts/search", () => {
  const data = websiteJsonLd("Free AI prompt library") as { "@graph": Record<string, unknown>[] };
  const site = data["@graph"].find((n) => n["@type"] === "WebSite") as Record<string, unknown>;
  assert.ok(site, "WebSite node present");
  const action = site.potentialAction as Record<string, unknown>;
  assert.equal(action["@type"], "SearchAction");
  const target = action.target as Record<string, unknown>;
  assert.equal(target.urlTemplate, `${SITE_URL}/prompts/search?q={search_term_string}`);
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
