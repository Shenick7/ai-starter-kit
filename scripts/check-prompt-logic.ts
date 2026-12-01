import assert from "node:assert/strict";
import { decodeCursor, encodeCursor } from "../lib/prompt-cursor";
import { sitemapIdsForCount, sliceSitemap, SITEMAP_URL_LIMIT } from "../lib/sitemap-chunks";
import { fallbackCategoryPage, fallbackSearchPage, fallbackStats } from "../lib/prompt-fallback";
import { PROMPT_CATEGORIES } from "../lib/prompt-categories";

const round = decodeCursor(encodeCursor({ k: 25, i: "99" }));
assert.deepEqual(round, { k: 25, i: "99" });
assert.equal(decodeCursor("not-a-cursor"), null);
assert.equal(decodeCursor(encodeCursor({ p: "art-25" }))?.p, "art-25");
assert.equal(decodeCursor(encodeCursor({ p: "../etc" })), null);

assert.equal(sitemapIdsForCount(1).length, 1);
assert.equal(sitemapIdsForCount(SITEMAP_URL_LIMIT).length, 1);
assert.equal(sitemapIdsForCount(SITEMAP_URL_LIMIT + 1).length, 2);
assert.equal(sitemapIdsForCount(2_000_000).length, Math.ceil(2_000_000 / SITEMAP_URL_LIMIT));
const urls = Array.from({ length: SITEMAP_URL_LIMIT + 3 }, (_, i) => i);
assert.equal(sliceSitemap(urls, 0).length, SITEMAP_URL_LIMIT);
assert.deepEqual(sliceSitemap(urls, 1), [SITEMAP_URL_LIMIT, SITEMAP_URL_LIMIT + 1, SITEMAP_URL_LIMIT + 2]);
assert.throws(() => sitemapIdsForCount(SITEMAP_URL_LIMIT * 50_001));

const stats = fallbackStats();
assert.equal(stats.free, PROMPT_CATEGORIES.length * 25);
assert.equal(stats.total, PROMPT_CATEGORIES.length * 1025);

const art = fallbackCategoryPage("art", null);
assert.equal(art.prompts.length, 25);
assert.equal(art.prompts[0].id, "art-1");
assert.equal(art.prompts[24].id, "art-25");
assert.equal(art.hasPrev, false);
assert.equal(art.nextCursor, null);

const found = fallbackSearchPage("watercolour", null);
assert.ok(found.prompts.some((p) => p.title.toLowerCase().includes("watercolour")));

const many = fallbackSearchPage("a", null);
assert.equal(many.prompts.length, 0);

console.log("prompt logic ok", { categories: PROMPT_CATEGORIES.length, free: stats.free, total: stats.total });
