import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeCursor, encodeCursor } from "../lib/prompt-cursor";
import { sitemapIdsForCount, sliceSitemap, SITEMAP_URL_LIMIT } from "../lib/sitemap-chunks";
import { categorySitemapEntries, sitemapLastmod } from "../lib/sitemap-lastmod";
import { isConnectionFailure, isStatementTimeout, isUndefinedColumn } from "../lib/db-errors";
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
// A full pack is 1,000 prompts past the free 25. A hand-written category may
// ship only those 25. The extra count is then still a multiple of 1,000.
assert.equal((stats.total - stats.free) % 1000, 0);
assert.ok(stats.total <= PROMPT_CATEGORIES.length * 1025);
assert.ok(stats.total >= stats.free);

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

const fallbackDate = new Date("2026-12-03T00:00:00.000Z");
assert.equal(sitemapLastmod(null, fallbackDate), fallbackDate.toISOString());
assert.equal(sitemapLastmod(undefined, fallbackDate), fallbackDate.toISOString());
assert.equal(sitemapLastmod("not-a-date", fallbackDate), fallbackDate.toISOString());
const stamped = new Date("2026-12-08T04:00:00.000Z");
assert.equal(sitemapLastmod(stamped, fallbackDate), stamped.toISOString());
assert.equal(sitemapLastmod(stamped.toISOString(), fallbackDate), stamped.toISOString());

const mapped = categorySitemapEntries("https://aikitstart.com", [
  { slug: "art", lastmod: stamped },
  { slug: "yoga", lastmod: null },
  { slug: "water", lastmod: stamped.toISOString() },
], fallbackDate);
assert.equal(mapped.length, 3);
assert.deepEqual(mapped.map((entry) => entry.loc), [
  "https://aikitstart.com/prompts/art",
  "https://aikitstart.com/prompts/yoga",
  "https://aikitstart.com/prompts/water",
]);
assert.equal(mapped[1].lastmod, fallbackDate.toISOString());
assert.equal(mapped[0].lastmod, stamped.toISOString());

assert.equal(isStatementTimeout({ code: "57014" }), true);
assert.equal(isStatementTimeout({ code: "08006" }), false);
assert.equal(isUndefinedColumn({ code: "42703" }), true);
assert.equal(isConnectionFailure({ code: "CONNECT_TIMEOUT" }), true);
assert.equal(isConnectionFailure({ code: "08006" }), true);
assert.equal(isConnectionFailure({ code: "57014" }), false);
assert.equal(isConnectionFailure({ message: "write CONNECT_TIMEOUT ep-example.neon.tech:5432" }), true);
assert.equal(isConnectionFailure({ message: "canceling statement due to statement timeout" }), false);

const migration = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "migrate-public-reads.sql"), "utf8");
assert.equal((migration.match(/create index concurrently if not exists/g) || []).length, 2);
assert.match(migration, /prompts_paid_preview_idx/);
assert.match(migration, /prompts_category_created_idx/);
assert.match(migration, /add column if not exists preview_titles text\[\]/);
assert.match(migration, /add column if not exists preview_samples jsonb/);
assert.match(migration, /add column if not exists last_prompt_at timestamptz/);
assert.match(migration, /refresh_category_preview/);
assert.doesNotMatch(migration, /^\s*begin\s*;/im);

console.log("prompt logic ok", { categories: PROMPT_CATEGORIES.length, free: stats.free, total: stats.total });
