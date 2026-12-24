// Regression tests for the 16 Dec 2026 P0: /prompts/search?q=ai+prompts+for+teachers
// timed out during prompt-search-v2 cache revalidation. Filler-word dropping
// already landed on main via searchQueryForDb (lib/search-query.ts); this
// covers that path end to end plus the trigram title-branch gate.
import { test } from "node:test";
import assert from "node:assert/strict";
import { clampStatementTimeout, exactLexemeTsquery, formatSearchTiming, fullTextSearchPlan, FTS_FENCE_TIMEOUT_MS, FTS_RETRY_TIMEOUT_MS, FTS_WALK_TIMEOUT_MS, isCommonSearchWord, SEARCH_WORK_MEM, searchPasses, statementBudgetLeft, toPrefixTsquery, useTitleBranch } from "./prompt-db";
import { searchQueryForDb } from "./search-query";

test("filler words are dropped before the tsquery (P0 query)", () => {
  assert.equal(toPrefixTsquery(searchQueryForDb("ai prompts for teachers")), "teachers:*");
  assert.equal(exactLexemeTsquery(searchQueryForDb("ai prompts for teachers")), "(teachers:* | teacher)");
  assert.equal(toPrefixTsquery(searchQueryForDb("ai prompts for plumbers")), "plumbers:*");
  assert.equal(exactLexemeTsquery(searchQueryForDb("ai prompts for plumbers")), "(plumbers:* | plumber)");
  assert.equal(toPrefixTsquery(searchQueryForDb("chatgpt prompts for my bakery")), "bakery:*");
  assert.equal(exactLexemeTsquery(searchQueryForDb("chatgpt prompts for my bakery")), "(bakery:* | bakeries)");
});

test("meaningful multi-word queries keep AND-of-prefixes semantics", () => {
  assert.equal(toPrefixTsquery(searchQueryForDb("diwali poster")), "diwali:* & poster:*");
  assert.equal(toPrefixTsquery("yoga"), "yoga:*");
  assert.equal(toPrefixTsquery("annaprashan"), "annaprashan:*");
  assert.equal(toPrefixTsquery("diwali posters"), "diwali:* & posters:*");
  assert.equal(exactLexemeTsquery("diwali posters"), "diwali:* & (posters:* | poster)");
});

test("the walk keeps the old prefix and the GIN retry uses an exact pair", () => {
  assert.equal(toPrefixTsquery("farriers"), "farriers:*");
  assert.equal(exactLexemeTsquery("farriers"), "(farriers:* | farrier)");
  assert.equal(toPrefixTsquery("farrier"), "farrier:*");
  assert.equal(exactLexemeTsquery("farrier"), null);
  assert.equal(toPrefixTsquery("stonemasons"), "stonemasons:*");
  assert.equal(exactLexemeTsquery("stonemasons"), "(stonemasons:* | stonemason)");
  assert.equal(toPrefixTsquery("thatchers"), "thatchers:*");
  assert.equal(exactLexemeTsquery("thatchers"), "(thatchers:* | thatcher)");
  assert.equal(toPrefixTsquery("teachers"), "teachers:*");
  assert.equal(exactLexemeTsquery("teachers"), "(teachers:* | teacher)");
  assert.equal(toPrefixTsquery("teacher"), "teacher:*");
  assert.equal(exactLexemeTsquery("teacher"), null);
  assert.equal(toPrefixTsquery("nurses"), "nurses:*");
  assert.equal(exactLexemeTsquery("nurses"), "(nurses:* | nurse)");
  assert.equal(toPrefixTsquery("nurse"), "nurse:*");
  assert.equal(toPrefixTsquery("canvas"), "canvas:*");
  assert.equal(exactLexemeTsquery("canvas"), null);
  assert.equal(exactLexemeTsquery("notes"), null);
});

// The simple config matches word:* against any lexeme that starts with that
// word, and a bare word against that lexeme only.
function lexemeHits(atom: string, lexeme: string): boolean {
  if (atom.endsWith(":*")) return lexeme.startsWith(atom.slice(0, -2));
  return lexeme === atom;
}

function queryHits(tsquery: string, lexemes: string[]): boolean {
  return tsquery.split(" & ").every((clause) => {
    const body = clause.startsWith("(") && clause.endsWith(")") ? clause.slice(1, -1) : clause;
    return body.split(" | ").some((atom) => lexemes.some((lexeme) => lexemeHits(atom, lexeme)));
  });
}

test("exact alternates do not prefix-match a different word", () => {
  const taxes = exactLexemeTsquery("taxes");
  assert.equal(toPrefixTsquery("taxes"), "taxes:*");
  assert.equal(taxes, "(taxes:* | tax)");
  assert.equal(queryHits(taxes!, ["tax"]), true);
  assert.equal(queryHits(taxes!, ["taxes"]), true);
  assert.equal(queryHits(taxes!, ["taxi"]), false);
  assert.equal(queryHits(taxes!, ["taxi", "driver"]), false);

  const coopers = exactLexemeTsquery("coopers");
  assert.equal(toPrefixTsquery("coopers"), "coopers:*");
  assert.equal(coopers, "(coopers:* | cooper)");
  assert.equal(queryHits(coopers!, ["cooper"]), true);
  assert.equal(queryHits(coopers!, ["coopers"]), true);
  assert.equal(queryHits(coopers!, ["cooperation"]), false);
  assert.equal(queryHits(coopers!, ["cooperative"]), false);
  assert.equal(queryHits(coopers!, ["non", "cooperation"]), false);

  assert.equal(queryHits(exactLexemeTsquery("copy")!, ["copywriting"]), true);
  assert.equal(queryHits(exactLexemeTsquery("copy")!, ["copywriter"]), true);
  assert.equal(queryHits(exactLexemeTsquery("story")!, ["storytelling"]), true);
  assert.equal(queryHits(exactLexemeTsquery("story")!, ["storyboard"]), true);
  assert.equal(queryHits(exactLexemeTsquery("sales")!, ["salesforce"]), true);
  assert.equal(queryHits(exactLexemeTsquery("sales")!, ["salesperson"]), true);
  assert.equal(queryHits(exactLexemeTsquery("study")!, ["studying"]), true);

  const notesApp = toPrefixTsquery("notes app")!;
  // Two words: "note" is not added. app:* is the prefix the query already had.
  assert.equal(notesApp, "notes:* & app:*");
  assert.equal(queryHits(notesApp, ["notes", "app"]), true);
  assert.equal(queryHits(notesApp, ["note", "app"]), false);
  assert.equal(queryHits(notesApp, ["approach"]), false);
  assert.equal(queryHits(notesApp, ["note", "approach"]), false);
  assert.equal(queryHits(notesApp, ["notebook", "approach"]), false);
  assert.equal(queryHits(notesApp, ["footnote", "approach"]), false);
  assert.equal(queryHits(notesApp, ["hockey", "approach"]), false);
  assert.equal(queryHits(notesApp, ["tennis", "approach"]), false);
  assert.equal(toPrefixTsquery("wedding speeches brothers"), "wedding:* & speeches:* & brothers:*");
  assert.equal(exactLexemeTsquery("wedding speeches brothers"), "wedding:* & (speeches:* | speech) & (brothers:* | brother)");

  const notes = toPrefixTsquery("notes")!;
  // "note" is not added. notes:* is the production query.
  assert.equal(notes, "notes:*");
  assert.equal(queryHits(notes, ["notes"]), true);
  assert.equal(queryHits(notes, ["note"]), false);
  assert.equal(queryHits(notes, ["notebook"]), false);
  assert.equal(queryHits(notes, ["footnote"]), false);
  assert.equal(queryHits(notes, ["footnotes"]), false);
});

test("ies and y forms are exact alternates, and the query stays a safe parameter", () => {
  assert.equal(toPrefixTsquery("cities"), "cities:*");
  assert.equal(exactLexemeTsquery("cities"), "(cities:* | city)");
  assert.equal(toPrefixTsquery("city"), "city:*");
  assert.equal(exactLexemeTsquery("city"), "(city:* | cities)");
  assert.equal(toPrefixTsquery("cookies"), "cookies:*");
  assert.equal(exactLexemeTsquery("cookies"), "(cookies:* | cooky)");
  assert.equal(toPrefixTsquery("cookie"), "cookie:*");
  assert.equal(toPrefixTsquery("boxes"), "boxes:*");
  assert.equal(exactLexemeTsquery("boxes"), "(boxes:* | box)");
  assert.equal(toPrefixTsquery("box"), "box:*");
  for (const q of ["farriers", "city", "diwali poster", "90s", "farriers; drop", "city' or '1"]) {
    const built = toPrefixTsquery(q);
    assert.ok(built);
    assert.match(built, /^[a-z0-9:*|&() ]+$/);
    assert.doesNotMatch(built, /[';]/);
  }
  // Punctuation is not a tsquery operator. Extra words stay prefixes, AND-ed.
  assert.equal(toPrefixTsquery("farriers; drop table prompts"), "farriers:* & drop:* & table:* & prompts:*");
  assert.equal(exactLexemeTsquery("farriers; drop table prompts"), "(farriers:* | farrier) & drop:* & table:* & prompts:*");
  assert.equal(toPrefixTsquery("90s"), "90s:*");
  assert.equal(toPrefixTsquery("h1b"), "h1b:*");
  assert.equal(toPrefixTsquery("ps5"), "ps5:*");
});

test("a query of only filler words still searches something", () => {
  assert.equal(searchQueryForDb("ai prompts"), "ai prompts");
});

test("no searchable words returns null", () => {
  assert.equal(toPrefixTsquery("!!!"), null);
  assert.equal(toPrefixTsquery(""), null);
});

test("trigram title branch only runs for single-word queries", () => {
  assert.equal(useTitleBranch("ai prompts for teachers", true), false);
  assert.equal(useTitleBranch("diwali poster", true), false);
  assert.equal(useTitleBranch("teachers", true), true);
  assert.equal(useTitleBranch("annaprashan", true), true);
  assert.equal(useTitleBranch("teachers", false), false);
  assert.equal(useTitleBranch("ai", true), false);
});

test("head terms are one word before the title branch is chosen", () => {
  const teachers = searchQueryForDb("prompts for teachers");
  assert.equal(teachers, "teachers");
  assert.equal(useTitleBranch(teachers, true), true);
  assert.equal(useTitleBranch(searchQueryForDb("ai prompts for students"), true), true);
  assert.equal(useTitleBranch(searchQueryForDb("diwali poster"), true), false);
});

test("notes app is the production prefix on both passes, and a plural retry is not a heavier query", () => {
  const notes = searchPasses("notes app");
  assert.deepEqual(notes.map((pass) => pass.tsquery), ["notes:* & app:*", "notes:* & app:*"]);
  assert.equal(notes[0].ftsFence, true);
  assert.equal(notes[0].timeoutMs, 1600);
  assert.equal(notes[1].ftsFence, true);
  assert.equal(notes[1].timeoutMs, 2500);
  assert.equal(exactLexemeTsquery(searchQueryForDb("notes app")), null);
  assert.ok(notes.every((pass) => pass.tsquery.split(" & ").every((term) => term.endsWith(":*"))));

  const deliveries = searchPasses("deliveries");
  assert.deepEqual(deliveries.map((pass) => pass.tsquery), ["deliveries:*", "deliveries:*"]);
  assert.equal(deliveries[0].ftsFence, false);
  assert.equal(deliveries[0].timeoutMs, 1600);
  assert.equal(deliveries[1].timeoutMs, 2500);
  assert.equal(exactLexemeTsquery("deliveries"), "(deliveries:* | delivery)");
  assert.equal(queryHits("(deliveries:* | delivery)", ["deliveries"]), true);
  assert.equal(queryHits("(deliveries:* | delivery)", ["delivery"]), true);
  assert.equal(queryHits("deliveries:*", ["delivery"]), false);

  const lawyers = searchPasses("lawyers");
  assert.equal(lawyers[0].ftsFence, false);
  assert.equal(lawyers[0].tsquery, "lawyers:*");
  assert.equal(lawyers[0].timeoutMs, 1600);
  assert.equal(searchPasses("ai prompts for teachers")[0].tsquery, "teachers:*");
  assert.equal(searchPasses("ai prompts for teachers")[0].ftsFence, false);
});

test("every query walks ids first and the fence is only the timeout retry", () => {
  assert.deepEqual(fullTextSearchPlan(1), { ftsFence: false, timeoutMs: FTS_WALK_TIMEOUT_MS });
  assert.deepEqual(fullTextSearchPlan(2), { ftsFence: true, timeoutMs: FTS_RETRY_TIMEOUT_MS });
  assert.equal(FTS_WALK_TIMEOUT_MS, 1600);
  assert.equal(FTS_FENCE_TIMEOUT_MS, 1200);
  // 24 Dec: the retry gets the full statement cap. Worst case is 4.1s.
  assert.equal(FTS_RETRY_TIMEOUT_MS, 2500);
  assert.equal(clampStatementTimeout(FTS_RETRY_TIMEOUT_MS), 2500);
  assert.ok(FTS_WALK_TIMEOUT_MS + FTS_RETRY_TIMEOUT_MS <= 4100);
  assert.equal(fullTextSearchPlan(1).ftsFence, false);
});

test("a statement timeout outside 200ms to 2.5s is rejected", () => {
  assert.equal(clampStatementTimeout(2500), 2500);
  assert.throws(() => clampStatementTimeout(5000), /statement timeout out of range/);
  assert.throws(() => clampStatementTimeout(50), /statement timeout out of range/);
});

test("later statements only get the time the attempt has left", () => {
  assert.equal(statementBudgetLeft(1600, 1_000, 1_000), 1600);
  assert.equal(statementBudgetLeft(1600, 1_000, 1_500), 1100);
  assert.equal(statementBudgetLeft(1600, 1_000, 3_000), 200);
});

test("search timing is a header-sized string with no query text", () => {
  assert.equal(
    formatSearchTiming({ plan: "walk", attempt: 1, ftsMs: 40, titleMs: 12, categoryMs: 0 }),
    "plan=walk;attempt=1;fts=40;title=12;category=0;db=52",
  );
  assert.equal(formatSearchTiming(undefined), undefined);
});

// 23 Dec 2026: background refreshes of "gardeners", "nurses", "engineers"
// timed out every morning. Their id walk can never finish early (gardeners
// removed 883,814 rows, 38.8s), so it burned 1.6s and left the GIN retry
// cold. A word that no common lexeme starts with now goes to the GIN
// lookup first; common words keep the walk.
const COMMON = ["teachers", "teacher", "travel", "email", "students", "notes", "apps", "application", "business"];

test("a rare single word starts on the GIN lookup, a common one keeps the walk", () => {
  for (const word of ["gardeners", "nurses", "engineers", "yoga", "annaprashan", "lawyers"]) {
    const passes = searchPasses(word, COMMON);
    assert.equal(passes[0].ftsFence, true, word);
    assert.equal(passes[0].timeoutMs, FTS_WALK_TIMEOUT_MS, word);
    assert.equal(passes[1].ftsFence, true, word);
    assert.equal(passes[1].timeoutMs, FTS_RETRY_TIMEOUT_MS, word);
    assert.equal(passes[0].tsquery, `${word}:*`);
  }
  for (const word of ["teachers", "travel", "email", "student", "app"]) {
    assert.equal(searchPasses(word, COMMON)[0].ftsFence, false, word);
    // 24 Dec: a common word retries its walk. Its fence reads every match
    // (teachers: 110,257 heap pages) and cannot finish.
    assert.equal(searchPasses(word, COMMON)[1].ftsFence, false, word);
    assert.equal(searchPasses(word, COMMON)[1].timeoutMs, FTS_RETRY_TIMEOUT_MS, word);
  }
  // Filler words are dropped first: this is the single word "teachers".
  assert.equal(searchPasses("ai prompts for teachers", COMMON)[0].ftsFence, false);
  assert.equal(searchPasses("prompts for gardeners", COMMON)[0].ftsFence, true);
});

test("without statistics every single word keeps production's walk", () => {
  assert.equal(searchPasses("gardeners")[0].ftsFence, false);
  // Unknown statistics keep the fence as the retry.
  assert.equal(searchPasses("gardeners", null)[1].ftsFence, true);
  assert.equal(searchPasses("gardeners", null)[0].ftsFence, false);
  // Multi-word queries are unchanged either way.
  assert.equal(searchPasses("notes app", COMMON)[0].ftsFence, true);
  assert.equal(searchPasses("notes app", null)[0].ftsFence, true);
});

test("a prefix counts as common when any common lexeme starts with it", () => {
  assert.equal(isCommonSearchWord("app", COMMON), true);
  assert.equal(isCommonSearchWord("Teach", COMMON), true);
  assert.equal(isCommonSearchWord("gardeners", COMMON), false);
  assert.equal(isCommonSearchWord("gardeners", []), false);
});

test("search transactions keep the GIN bitmap exact", () => {
  assert.equal(SEARCH_WORK_MEM, "32MB");
});
