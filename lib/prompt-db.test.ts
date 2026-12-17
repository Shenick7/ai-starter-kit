import { test } from "node:test";
import assert from "node:assert/strict";
import type postgres from "postgres";
import { finishWithAlternate, listCategoryPage, listPublicCategories, searchPromptPage, statementTimeoutError } from "./prompt-db";
import { encodeCursor } from "./prompt-cursor";
import { isStatementTimeout } from "./db-errors";
import { withTimeoutRetry } from "./search-resilience";

type Sql = ReturnType<typeof postgres>;

function mockSql(rows: Record<string, unknown>[] = []) {
  const queries: { text: string; values: unknown[] }[] = [];
  const unsafeCalls: string[] = [];
  const sql = Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => {
      queries.push({ text: strings.join("?"), values });
      return Promise.resolve(rows);
    },
    {
      unsafe: (fragment: string) => {
        unsafeCalls.push(fragment);
        return fragment;
      },
    },
  );
  return { sql: sql as unknown as Sql, queries, unsafeCalls };
}

test("category pages read every non-retired prompt, 50 at a time", async () => {
  const rows = Array.from({ length: 51 }, (_, i) => ({
    id: i + 1,
    public_id: `yoga-${i + 1}`,
    category: "yoga",
    title: `Title ${i + 1}`,
    body: `Body ${i + 1}`,
    use_case: null,
    sort_key: i + 1,
  }));
  const first = mockSql(rows);
  const page1 = await listCategoryPage(first.sql, "yoga", 1);
  assert.equal(page1.prompts.length, 50);
  assert.equal(page1.prompts[0].id, "yoga-1");
  assert.equal(page1.prompts[0].text, "Body 1");
  assert.equal(page1.nextCursor, "2");
  assert.equal(page1.hasPrev, false);
  assert.match(first.queries[0].text, /not retired/);
  assert.doesNotMatch(first.queries[0].text, /is_free/);
  assert.match(first.queries[0].text, /order by sort_key, id/);
  assert.equal(first.queries[0].values.includes(0), true);

  const second = mockSql(rows.slice(0, 25));
  const page21 = await listCategoryPage(second.sql, "yoga", 21);
  assert.equal(page21.prompts.length, 25);
  assert.equal(page21.nextCursor, null);
  assert.equal(page21.hasPrev, true);
  assert.equal(second.queries[0].values.includes(1000), true);
});

const searchRow = {
  id: 10,
  public_id: "yoga-10",
  category: "yoga",
  title: "Title",
  body: "Body",
  use_case: null,
  sort_key: 1,
};

function textsOf(queries: { text: string }[]): string[] {
  return queries.map((q) => q.text);
}

test("multi-word full-text reads the GIN index before ordering by id", async () => {
  const { sql, queries } = mockSql([searchRow]);
  const page = await searchPromptPage(sql, "diwali poster", null, { trigram: true, ftsFence: true });
  assert.equal(page.prompts.length, 1);
  assert.equal(page.prompts[0].id, "yoga-10");
  const texts = textsOf(queries);
  const fts = texts.find((t) => t.includes("search_vector"));
  assert.ok(fts);
  assert.match(fts, /materialized/);
  assert.match(fts, /select id, category from prompts/);
  assert.match(fts, /not retired/);
  assert.match(fts, /order by id/);
  assert.match(fts, /limit/);
  assert.equal(texts.some((t) => t.includes("ilike")), false);
  assert.equal(texts.some((t) => t.includes("prompt_count >=")), true);
  assert.equal(queries.some((q) => q.values.includes("diwali:* & poster:*")), true);
});

test("single-word full-text keeps id order, and the title branch still sorts by id + 0", async () => {
  const { sql, queries, unsafeCalls } = mockSql([searchRow]);
  const page = await searchPromptPage(sql, "prompts for teachers", null, { trigram: true, ftsFence: false, ftsTimeoutMs: 1600 });
  const texts = textsOf(queries);
  const fts = texts.find((t) => t.includes("search_vector"));
  assert.ok(fts);
  assert.doesNotMatch(fts, /materialized/);
  assert.match(fts, /order by id/);
  assert.equal(queries.some((q) => q.values.includes("teachers:*")), true);
  assert.equal(queries.some((q) => q.values.includes("(teachers | teacher)")), false);
  assert.equal(queries.some((q) => q.values.includes("teacher:*")), false);
  assert.equal(texts.some((t) => t.includes("teacher")), false);
  const title = texts.find((t) => t.includes("ilike"));
  assert.ok(title);
  assert.match(title, /id \+ 0/);
  assert.match(title, /is_free/);
  assert.match(title, /not retired/);
  assert.equal(queries.some((q) => q.values.includes("%teachers%")), true);
  assert.equal(queries.some((q) => q.values.includes("%teacher%")), false);
  assert.equal(texts.filter((t) => t.includes("ilike")).length, 1);
  assert.equal(page.searchTiming?.plan, "walk");
  const caps = unsafeCalls
    .filter((call) => call.startsWith("set local statement_timeout"))
    .map((call) => Number(call.match(/(\d+)ms/)?.[1]));
  assert.ok(caps.length >= 2);
  assert.ok(caps.every((ms) => ms >= 200 && ms <= 1600));
});

test("a regular singular query stays one prefix and one title pattern", async () => {
  const { sql, queries } = mockSql([searchRow]);
  await searchPromptPage(sql, "teacher", null, { trigram: true, ftsFence: false, ftsTimeoutMs: 1600 });
  assert.equal(queries.some((q) => q.values.includes("teacher:*")), true);
  assert.equal(queries.some((q) => q.values.includes("(teacher:*")), false);
  assert.equal(queries.some((q) => q.values.includes("%teacher%")), true);
  assert.equal(queries.some((q) => q.values.includes("%teachers%")), false);
  const titles = textsOf(queries).filter((t) => t.includes("ilike"));
  assert.equal(titles.length, 1);
  assert.match(titles[0], /id \+ 0/);
  assert.equal(textsOf(queries).some((t) => t.includes("teacher")), false);
});

test("a plural query ORs the singular as a bound parameter and the title uses one covering pattern", async () => {
  const { sql, queries } = mockSql([searchRow]);
  await searchPromptPage(sql, "farriers", null, { trigram: true, ftsFence: false, ftsTimeoutMs: 1600 });
  const texts = textsOf(queries);
  const fts = texts.find((t) => t.includes("search_vector"));
  assert.ok(fts);
  assert.doesNotMatch(fts, /materialized/);
  assert.match(fts, /order by id/);
  assert.equal(queries.some((q) => q.values.includes("farriers:*")), true);
  assert.equal(queries.some((q) => q.values.includes("(farriers | farrier)")), false);
  assert.equal(texts.some((t) => t.includes("farrier")), false);
  const titles = texts.filter((t) => t.includes("ilike"));
  assert.equal(titles.length, 1);
  assert.match(titles[0], /id \+ 0/);
  assert.equal(queries.some((q) => q.values.includes("%farriers%")), true);
  assert.equal(queries.some((q) => q.values.includes("%farrier%")), false);
});

test("the notes search that is sent does not match notebook or footnote", async () => {
  const { sql, queries } = mockSql([searchRow]);
  await searchPromptPage(sql, "notes", null, { trigram: true, ftsFence: false, ftsTimeoutMs: 1600 });
  const tsquery = queries.flatMap((q) => q.values).find((v) => v === "notes:*");
  const like = queries.flatMap((q) => q.values).find((v) => v === "%notes%");
  assert.equal(tsquery, "notes:*");
  assert.equal(like, "%notes%");
  assert.equal(queries.some((q) => q.values.includes("(notes | note)")), false);
  assert.equal(queries.some((q) => q.values.includes("%note%")), false);
  assert.equal(queries.some((q) => q.values.includes("note:*")), false);
  const titles = textsOf(queries).filter((t) => t.includes("ilike"));
  assert.equal(titles.length, 1);
  assert.match(titles[0], /id \+ 0/);

  // Apply the bound tsquery and the bound ILIKE, which is what the SQL runs.
  const matches = (text: string) => {
    const lexemes = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
    const fts = String(tsquery).split(" & ").every((clause) => {
      const body = clause.startsWith("(") ? clause.slice(1, -1) : clause;
      return body.split(" | ").some((atom) => lexemes.some((lexeme) => (
        atom.endsWith(":*") ? lexeme.startsWith(atom.slice(0, -2)) : lexeme === atom
      )));
    });
    const needle = String(like).slice(1, -1);
    return fts || text.toLowerCase().includes(needle);
  };
  assert.equal(matches("note it all down in my notebook"), false);
  assert.equal(matches("a footnote on the page"), false);
  assert.equal(matches("open your notebook"), false);
  assert.equal(matches("meeting notes for the class"), true);
});

test("the GIN retry searches the production prefix, not a replacement OR", async () => {
  const { sql, queries, unsafeCalls } = mockSql([searchRow]);
  await searchPromptPage(sql, "farriers", null, { trigram: true, ftsFence: true, ftsTimeoutMs: 1200, scope: "fts" });
  const texts = textsOf(queries);
  const fts = texts.find((t) => t.includes("search_vector"));
  assert.ok(fts);
  assert.match(fts, /materialized/);
  assert.equal(queries.some((q) => q.values.includes("farriers:*")), true);
  assert.equal(queries.some((q) => q.values.includes("(farriers:* | farrier)")), false);
  assert.equal(queries.some((q) => q.values.includes("farrier:*")), false);
  assert.equal(texts.some((t) => t.includes("ilike")), false);
  const caps = unsafeCalls
    .filter((call) => call.startsWith("set local statement_timeout"))
    .map((call) => Number(call.match(/(\d+)ms/)?.[1]));
  assert.ok(caps[0] >= 1100 && caps[0] <= 1200);
});

test("notes app keeps both prefixes on the walk and on the retry", async () => {
  for (const ftsFence of [false, true]) {
    const { sql, queries } = mockSql([searchRow]);
    await searchPromptPage(sql, "notes app", null, {
      trigram: true,
      ftsFence,
      ftsTimeoutMs: ftsFence ? 1200 : 1600,
      scope: "fts",
    });
    const sent = queries.flatMap((q) => q.values).filter((v) => typeof v === "string" && String(v).includes("notes"));
    assert.deepEqual(sent, ["notes:* & app:*"]);
    assert.equal(queries.some((q) => q.values.includes("note:*")), false);
    assert.equal(queries.some((q) => q.values.includes("(notes")), false);
    assert.equal(queries.some((q) => q.values.includes(" app)")), false);
    assert.equal(textsOf(queries).some((t) => t.includes("ilike")), false);
  }
});

test("an -ies plural adds the other number only on the alternate pass", async () => {
  const prefix = mockSql([searchRow]);
  await searchPromptPage(prefix.sql, "deliveries", null, { trigram: true, ftsFence: true, ftsTimeoutMs: 1200, scope: "fts" });
  assert.equal(prefix.queries.some((q) => q.values.includes("deliveries:*")), true);
  assert.equal(prefix.queries.some((q) => q.values.includes("(deliveries:* | delivery)")), false);
  const cap = prefix.unsafeCalls.filter((call) => call.startsWith("set local statement_timeout")).map((call) => Number(call.match(/(\d+)ms/)?.[1]))[0];
  assert.ok(cap >= 1100 && cap <= 1200);

  const added = mockSql([searchRow]);
  await searchPromptPage(added.sql, "deliveries", null, { trigram: true, ftsFence: true, ftsTimeoutMs: 1000, scope: "alternate" });
  assert.equal(added.queries.some((q) => q.values.includes("(deliveries:* | delivery)")), true);
  assert.equal(added.queries.some((q) => q.values.includes("delivery:*")), false);
  assert.match(textsOf(added.queries).find((t) => t.includes("search_vector")) ?? "", /materialized/);
});

test("a y-ending singular keeps one title scan and the walk prefix", async () => {
  const { sql, queries } = mockSql([searchRow]);
  await searchPromptPage(sql, "city", null, { trigram: true, ftsFence: false, ftsTimeoutMs: 1600 });
  assert.equal(queries.some((q) => q.values.includes("city:*")), true);
  assert.equal(queries.some((q) => q.values.includes("(city | cities)")), false);
  const titles = textsOf(queries).filter((t) => t.includes("ilike"));
  assert.equal(titles.length, 1);
  assert.match(titles[0], /id \+ 0/);
  assert.equal(queries.some((q) => q.values.includes("%city%")), true);
  assert.equal(queries.some((q) => q.values.includes("%cities%")), false);
});

test("a full-text timeout above the statement cap is rejected", async () => {
  const { sql } = mockSql([searchRow]);
  await assert.rejects(
    searchPromptPage(sql, "teachers", null, { trigram: true, ftsTimeoutMs: 5000 }),
    /statement timeout out of range/,
  );
});

test("a fenced page keeps the cursor bound, the complete-category filter, and the title branch", async () => {
  const { sql, queries } = mockSql([searchRow]);
  const page = await searchPromptPage(sql, "teachers", encodeCursor({ i: "10" }), { trigram: true, ftsFence: true });
  const texts = textsOf(queries);
  const fts = texts.filter((t) => t.includes("search_vector"));
  assert.ok(fts.length >= 2);
  for (const query of fts) {
    assert.match(query, /materialized/);
    assert.match(query, /order by id/);
    assert.match(query, /limit/);
  }
  assert.equal(texts.some((t) => t.includes("id >")), true);
  assert.equal(texts.some((t) => t.includes("id <")), true);
  assert.equal(texts.some((t) => t.includes("prompt_count >=")), true);
  const title = texts.find((t) => t.includes("ilike"));
  assert.ok(title);
  assert.match(title, /id \+ 0/);
  assert.equal(page.searchTiming?.plan, "fence");
});

test("public category feed lists complete categories only, ordered by slug", async () => {
  const { sql, queries } = mockSql([]);
  await listPublicCategories(sql, 48, 24);
  // queries[0] is the hidden_at column probe; the feed read is last.
  const feed = queries[queries.length - 1];
  assert.match(feed.text, /parent_slug is not null/);
  assert.match(feed.text, /prompt_count >=/);
  assert.match(feed.text, /free_count >=/);
  assert.match(feed.text, /order by c.slug/);
  assert.equal(feed.values.includes(1025), true);
  assert.equal(feed.values.includes(25), true);
  assert.equal(feed.values.includes(48), true);
  assert.equal(feed.values.includes(24), true);
});

test("a single-word walk gives every statement the full cap", async () => {
  const { sql, queries, unsafeCalls } = mockSql([searchRow]);
  await searchPromptPage(sql, "florists", null, { trigram: true, ftsFence: false, ftsTimeoutMs: 1600, steadyTimeout: true });
  const caps = unsafeCalls
    .filter((call) => call.startsWith("set local statement_timeout"))
    .map((call) => Number(call.match(/(\d+)ms/)?.[1]));
  assert.ok(caps.length >= 2);
  assert.ok(caps.every((ms) => ms === 1600));
  assert.equal(queries.some((q) => q.values.includes("florists:*")), true);
  assert.equal(queries.some((q) => q.values.includes("(florists:* | florist)")), false);
  assert.equal(queries.some((q) => q.values.includes("%florists%")), true);
});

test("an empty prefix whose other-number query times out runs the fence retry", async () => {
  const timeout = statementTimeoutError();
  const empty = { prompts: [] as string[], nextCursor: null as string | null };
  let passes = 0;
  const result = await withTimeoutRetry(
    async () => {
      passes += 1;
      return finishWithAlternate(empty, {
        altBudget: 300,
        hasAlternate: true,
        isTimeout: isStatementTimeout,
        runAlternate: async () => {
          throw timeout;
        },
        merge: (page, extra) => ({ prompts: [...page.prompts, ...extra.prompts], nextCursor: extra.nextCursor }),
      });
    },
    async () => {
      passes += 1;
      return { prompts: ["farrier"], nextCursor: "next" };
    },
    isStatementTimeout,
  );
  assert.equal(passes, 2);
  assert.deepEqual(result.prompts, ["farrier"]);
});

test("a short prefix keeps its rows when the other-number query times out", async () => {
  const page = { prompts: ["farriers-note"], nextCursor: null as string | null };
  const kept = await finishWithAlternate(page, {
    altBudget: 300,
    hasAlternate: true,
    isTimeout: isStatementTimeout,
    runAlternate: async () => {
      throw statementTimeoutError();
    },
    merge: (left, right) => ({ prompts: [...left.prompts, ...right.prompts], nextCursor: right.nextCursor }),
  });
  assert.deepEqual(kept.prompts, ["farriers-note"]);
});

test("an empty prefix with no time left for the other number asks for the fence retry", async () => {
  await assert.rejects(
    () => finishWithAlternate(
      { prompts: [], nextCursor: null },
      {
        altBudget: 100,
        hasAlternate: true,
        isTimeout: isStatementTimeout,
        runAlternate: async () => {
          throw new Error("should not run");
        },
        merge: (page) => page,
      },
    ),
    (e: unknown) => isStatementTimeout(e),
  );
});
