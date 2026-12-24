import { test } from "node:test";
import assert from "node:assert/strict";
import { categoriesFeed, excerpt, parseLimit, parsePage, promptsFeed, searchFeed } from "./open-feed";
import { JSON_CACHE_CONTROL, SEARCH_CACHE_CONTROL } from "./open-license";
import { cachedJsonHeaders, openErrorBody, openErrorHeaders } from "./open-http";

const yoga = { slug: "yoga", name: "Yoga", promptCount: 1025, groupName: "Health", blurb: "Prompts for yoga." };

test("category feed is paginated and carries CC BY 4.0", () => {
  const page = categoriesFeed({
    page: 1,
    limit: 50,
    total: 120,
    categories: [yoga],
  });
  assert.equal(page.license, "CC-BY-4.0");
  assert.equal(page.licenseUrl, "https://creativecommons.org/licenses/by/4.0/");
  assert.equal(page.attributionUrl, "https://aikitstart.com");
  assert.equal(page.total, 120);
  assert.equal(page.pages, 3);
  assert.equal(page.nextUrl, "https://aikitstart.com/api/open/categories?page=2");
  assert.equal(page.categories[0].url, "https://aikitstart.com/prompts/yoga");
  assert.equal(page.categories[0].promptsUrl, "https://aikitstart.com/api/open/prompts/yoga");
  assert.equal(page.categories[0].pdfUrl, "https://aikitstart.com/api/prompts/yoga/pdf");
  assert.equal(page.categories[0].promptCount, 1025);

  const last = categoriesFeed({ page: 3, limit: 50, total: 120, categories: [] });
  assert.equal(last.nextUrl, null);
});

test("prompt feed returns the category text and attribution", () => {
  const body = promptsFeed({
    category: yoga,
    prompts: [{ id: "yoga-1", title: "Morning flow", text: "Plan a [minutes] practice.", category: "yoga" }],
  });
  assert.equal(body.license, "CC-BY-4.0");
  assert.equal(body.count, 1);
  assert.equal(body.category.blurb, "Prompts for yoga.");
  assert.equal(body.prompts[0].text, "Plan a [minutes] practice.");
  assert.equal(body.prompts[0].url, "https://aikitstart.com/prompts/yoga");
});

test("search feed links matches back to the site", () => {
  const body = searchFeed({
    query: "yoga",
    categories: [yoga],
    prompts: [{ id: "yoga-1", title: "Morning flow", text: "A".repeat(400), category: "yoga" }],
  });
  assert.equal(body.query, "yoga");
  assert.equal(body.categories[0].url, "https://aikitstart.com/prompts/yoga");
  assert.equal(body.prompts[0].url, "https://aikitstart.com/prompts/yoga");
  assert.ok(body.prompts[0].excerpt.endsWith("…"));
  assert.ok(body.prompts[0].excerpt.length <= 280);
  assert.equal(excerpt("short"), "short");
});

test("page and limit stay inside public bounds", () => {
  assert.equal(parsePage(null), 1);
  assert.equal(parsePage("0"), 1);
  assert.equal(parsePage("2"), 2);
  assert.equal(parsePage("nope"), 1);
  assert.equal(parseLimit(null, 50, 100), 50);
  assert.equal(parseLimit("1000", 50, 100), 100);
  assert.equal(parseLimit("20", 20, 50), 20);
});

test("JSON responses allow any origin and cache on the CDN", () => {
  const headers = cachedJsonHeaders(JSON_CACHE_CONTROL);
  assert.equal(headers["Access-Control-Allow-Origin"], "*");
  assert.equal(headers["Cache-Control"], "public, s-maxage=86400, stale-while-revalidate=604800");
  assert.equal(headers["Vercel-CDN-Cache-Control"], headers["Cache-Control"]);
  const search = cachedJsonHeaders(SEARCH_CACHE_CONTROL);
  assert.match(search["Cache-Control"], /s-maxage=300/);
  const error = openErrorHeaders();
  assert.equal(error["Access-Control-Allow-Origin"], "*");
  assert.equal(error["Cache-Control"], "no-store");
  assert.equal(openErrorBody("Category not found.").error, "Category not found.");
  assert.equal(openErrorBody("Category not found.").license, "CC-BY-4.0");
});
