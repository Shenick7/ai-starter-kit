// Replacement swap and free re-pick. Run with the react-server condition
// so the server-only import in the ingest modules does not throw:
//   npx tsx --conditions=react-server --test lib/replace-quality.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readBatchMode, queueRoute, type ReplacePayload } from "./swap-flag";
import {
  assertLiveCountHeld,
  chooseFreeSet,
  evaluateReplacementQuality,
  maxSharedSubject,
  replacementPublicId,
  REPLACE_TARGET,
  type QualityRow,
} from "./replace-quality";
import { finishReplacementRun, parseReplaceRows, processReplaceBatch } from "./replace-batch";
import { repickFree } from "./repick-free";
import { parseBlobBatch } from "./blob-ingest";
import type { Sql } from "./ingest-core";

const RUN = "11111111-1111-4111-8111-111111111111";
const BATCH = "22222222-2222-4222-8222-222222222222";

function asSql(runQuery: (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>, committed: { value: boolean }): Sql {
  const tx = Object.assign(runQuery, {
    savepoint: async <T>(fn: (sp: typeof runQuery) => Promise<T>): Promise<T> => fn(tx),
  });
  const db = Object.assign(runQuery, {
    begin: async <T>(cb: (inner: typeof tx) => Promise<T>): Promise<T> => {
      const out = await cb(tx);
      committed.value = true;
      return out;
    },
  });
  return db as unknown as Sql;
}

function track(route: (sql: string, values: unknown[]) => Record<string, unknown>[]): { sql: Sql; calls: string[]; committed: { value: boolean } } {
  const calls: string[] = [];
  const committed = { value: false };
  const sql = asSql(async (strings, ...values) => {
    const text = strings.join("?");
    calls.push(text);
    return route(text, values);
  }, committed);
  return { sql, calls, committed };
}

// Letter tokens, not digits: the skeleton turns every digit into "#", so a
// row that only changes a number is one template and a near-duplicate.
function token(i: number, shift: number): string {
  let n = i * 20 + shift + 1;
  let out = "";
  for (let k = 0; k < 5; k++) {
    out += String.fromCharCode(97 + (n % 26));
    n = Math.floor(n / 26);
  }
  return out;
}

function diverseBody(i: number): string {
  const word = (shift: number) => token(i, shift);
  return `${word(0)} ${word(1)} ${word(2)} describes ${word(3)} ${word(4)} with ${word(5)} ${word(6)} and asks for a ${word(7)} ${word(8)} checklist about ${word(9)}.`;
}

function uniqueRow(i: number, free: boolean): QualityRow {
  return {
    title: `Cedar${i} Willow${i} Weekly Plan`,
    text: diverseBody(i),
    free,
  };
}

function windowOf(mutate: (row: QualityRow, index: number) => void, total = 100): QualityRow[] {
  const rows = Array.from({ length: total }, (_, i) => uniqueRow(i, i < 25));
  rows.forEach(mutate);
  return rows;
}

test("live count must stay exactly the same and at least 1025", () => {
  assert.doesNotThrow(() => assertLiveCountHeld(1025, 1025));
  assert.throws(() => assertLiveCountHeld(1025, 1024), /swap-would-drop-count/);
  assert.throws(() => assertLiveCountHeld(1025, 1026), /swap-would-drop-count/);
  assert.throws(() => assertLiveCountHeld(1000, 1000), /swap-would-drop-count/);
});

test("quality check fails closed on each calibration rule and passes a varied set", () => {
  const ok = evaluateReplacementQuality("origami", "Origami", windowOf(() => {}));
  assert.equal(ok.ok, true, ok.reasons.join("; "));

  const repeated = evaluateReplacementQuality(
    "origami",
    "Origami",
    windowOf((row, index) => {
      if (index < 25) row.text += " Please bring a notebook and a pencil.";
    }),
  );
  assert.equal(repeated.ok, false);
  assert.ok(repeated.reasons.some((reason) => reason.startsWith("repeated-sentence")));

  const dense = evaluateReplacementQuality(
    "origami",
    "Origami",
    windowOf((row, index) => {
      if (index < 50) row.text += " Check with a qualified professional before you start.";
    }),
  );
  assert.equal(dense.ok, false);
  assert.ok(dense.reasons.some((reason) => reason.startsWith("disclaimer-density")));

  const offTopic = evaluateReplacementQuality(
    "yoga",
    "Yoga",
    windowOf((row, index) => {
      if (index < 13) row.text += " Past returns never promise future returns.";
    }, 125),
  );
  assert.equal(offTopic.ok, false);
  assert.ok(offTopic.reasons.some((reason) => reason.startsWith("off-topic-disclaimer")));

  const onTopic = evaluateReplacementQuality(
    "yoga",
    "Yoga",
    windowOf((row) => {
      row.text += " This is general information, not medical advice, so consult a doctor.";
    }, 20),
  );
  assert.equal(onTopic.offTopic, 0);

  const copies = Array.from({ length: 11 }, () => uniqueRow(1, false));
  const pairs = evaluateReplacementQuality("origami", "Origami", copies);
  assert.equal(pairs.ok, false);
  assert.ok(pairs.pairs >= 50);
  assert.ok(pairs.reasons.some((reason) => reason.startsWith("near-duplicate-pairs")));
});

test("free re-pick keeps a capitalised subject in at most 6 of 25 and spreads stems", () => {
  const items = [
    ...Array.from({ length: 10 }, (_, i) => ({ id: `a${i}`, title: `Anjali Mehta Weekly Plan ${i}`, sortKey: i + 1 })),
    ...Array.from({ length: 20 }, (_, i) => ({ id: `b${i}`, title: `Nimba${i} Topic${i} Weekly Plan`, sortKey: 50 + i })),
  ];
  const choice = chooseFreeSet(items);
  assert.equal(choice.ids.length, 25);
  const chosenTitles = items.filter((item) => choice.ids.includes(item.id)).map((item) => item.title);
  assert.ok(maxSharedSubject(chosenTitles) <= 6);
  const anjali = chosenTitles.filter((title) => title.includes("Anjali")).length;
  assert.ok(anjali <= 6);
  assert.ok(anjali < 10);
});

test("flag off sends a normal array through processBatch and defers a replace envelope", () => {
  assert.equal(queueRoute([{ title: "a", body: "b" }], true), "process");
  assert.equal(queueRoute([{ title: "a", body: "b" }], false), "process");
  const payload: ReplacePayload = { mode: "replace", replace_run_id: RUN, rows: [] };
  assert.equal(queueRoute(payload, false), "defer");
  assert.equal(queueRoute(payload, true), "replace");
  assert.equal(readBatchMode({ batch_id: BATCH }).mode, "ingest");
  assert.equal(readBatchMode({ mode: "replace", replace_run_id: RUN }).replaceRunId, RUN);
  assert.throws(() => readBatchMode({ mode: "replace" }), /replace_run_id/);
});

test("a normal blob envelope stays a normal batch", () => {
  const parsed = parseBlobBatch(JSON.stringify({
    batch_id: BATCH,
    agent_id: "muse",
    category: "yoga",
    rows: [{ title: "Weekly yoga plan at home", body: "Write a short weekly yoga plan for a beginner at home with three sessions, a rest day, and one stretch for the lower back each evening." }],
  }));
  assert.equal(parsed.mode, "ingest");
  assert.equal(parsed.replaceRunId, null);
  assert.equal(parsed.rows.length, 1);
  const replace = parseBlobBatch(JSON.stringify({
    batch_id: BATCH,
    agent_id: "muse",
    category: "yoga",
    mode: "replace",
    replace_run_id: RUN,
    rows: [{ title: "Weekly yoga plan at home", body: "Write a short weekly yoga plan.", is_free: true }],
  }));
  assert.equal(replace.mode, "replace");
  assert.equal(replace.replaceRunId, RUN);
});

test("processBatch source does not know about the swap flag or staging tables", () => {
  const src = readFileSync(new URL("./ingest-core.ts", import.meta.url), "utf8");
  const fn = src.slice(src.indexOf("export async function processBatch"));
  assert.equal(fn.includes("SWAP_ENABLED"), false);
  assert.equal(fn.includes("prompt_replacement"), false);
  assert.equal(fn.includes("finishReplacementRun"), false);
});

test("a partial replace batch does not retire live rows or touch quota", async () => {
  const { sql, calls } = track((text) => {
    if (text.includes("from prompt_replacement_batches")) return [];
    if (text.includes("select slug from prompt_categories")) return [{ slug: "yoga" }];
    if (text.includes("prompt_count")) return [{ name: "Yoga", prompt_count: 1025, free_count: 25 }];
    if (text.includes("pg_advisory_xact_lock")) return [];
    if (text.includes("set local statement_timeout")) return [];
    if (text.includes("status = 'staging' and replace_run_id")) return [];
    if (text.includes("fail_reasons")) {
      return [{ replace_run_id: RUN, category: "yoga", status: "staging", accepted: 0, free_count: 0, fail_reasons: null }];
    }
    if (text.includes("from prompt_replacement_runs where replace_run_id")) return [];
    if (text.includes("insert into prompt_replacement_runs")) return [];
    if (text.includes("from prompt_replacements")) return [];
    if (text.includes("count(*) filter (where is_free)") && text.includes("prompt_replacements")) return [{ n: 0, f: 0 }];
    if (text.includes("update prompt_replacement_runs")) return [];
    if (text.includes("insert into prompt_replacement_batches")) return [];
    throw new Error(`unexpected query: ${text}`);
  });
  const result = await processReplaceBatch(sql, BATCH, "muse", "yoga", [{ title: "Too short title", body: "no" }], RUN);
  assert.equal(result.accepted, 0);
  assert.equal(result.swap, "partial");
  assert.ok(calls.some((sqlText) => sqlText.includes("insert into prompt_replacement_batches")));
  assert.equal(calls.some((sqlText) => sqlText.includes("set retired")), false);
  assert.equal(calls.some((sqlText) => sqlText.includes("category_quota")), false);
  assert.equal(calls.some((sqlText) => sqlText.includes("insert into prompts")), false);
  assert.equal(calls.some((sqlText) => sqlText.includes("update prompt_categories")), false);
});

function stagedSet(bodyFor: (index: number) => string) {
  return Array.from({ length: REPLACE_TARGET }, (_, index) => ({
    id: String(index + 1),
    title: `Cedar${index} Willow${index} Weekly Plan`,
    body: bodyFor(index),
    use_case: "",
    is_free: index < 25,
    content_hex: index.toString(16).padStart(64, "a"),
    skeleton_hex: index.toString(16).padStart(64, "b"),
    minhash: [BigInt(index), 2n],
    source_agent: "muse",
  }));
}

const openRun = {
  replace_run_id: RUN,
  category: "yoga",
  status: "staging",
  accepted: 1025,
  free_count: 25,
  fail_reasons: null,
};

test("a failed quality check marks the run failed and does not touch live rows", async () => {
  const staged = stagedSet(() => "Past returns never promise future returns for this yoga note and the line is copied onto every prompt in the window.");
  const { sql, calls, committed } = track((text) => {
    if (text.includes("for update")) return [openRun];
    if (text.includes("from prompt_replacement_runs")) return [openRun];
    if (text.includes("set local statement_timeout") || text.includes("pg_advisory_xact_lock")) return [];
    if (text.includes("from prompt_replacements")) return staged;
    if (text.includes("select name from prompt_categories")) return [{ name: "Yoga" }];
    if (text.includes("status = 'failed'")) return [];
    throw new Error(`unexpected query: ${text}`);
  });
  const outcome = await finishReplacementRun(sql, RUN);
  assert.equal(outcome.swap, "failed");
  assert.ok(outcome.fail_reasons.length > 0);
  assert.equal(committed.value, true);
  assert.equal(calls.some((sqlText) => sqlText.includes("set retired = true")), false);
  assert.equal(calls.some((sqlText) => sqlText.includes("insert into prompts")), false);
  assert.equal(calls.some((sqlText) => sqlText.includes("update prompt_categories")), false);
  assert.equal(calls.some((sqlText) => sqlText.includes("category_quota")), false);
});

test("a finished staged set swaps in one transaction and does not lower prompt_count", async () => {
  const staged = stagedSet(diverseBody);
  const inserted = staged.map((_, index) => ({
    id: String(5000 + index),
    public_id: replacementPublicId("yoga", RUN, index + 1),
  }));
  const { sql, calls, committed } = track((text) => {
    if (text.includes("for update")) return [openRun];
    if (text.includes("from prompt_replacement_runs where replace_run_id") && !text.includes("status = 'swapped'")) return [openRun];
    if (text.includes("set local statement_timeout") || text.includes("pg_advisory_xact_lock")) return [];
    if (text.includes("as hit")) return [];
    if (text.includes("from prompt_replacements")) return staged;
    if (text.includes("select name from prompt_categories")) return [{ name: "Yoga" }];
    if (text.includes("as cache")) return [{ n: 1025, cache: 1025 }];
    if (text.includes("set retired = true")) return staged.map((row) => ({ id: row.id }));
    if (text.includes("insert into prompts")) return inserted;
    if (text.includes("insert into prompt_lsh") || text.includes("delete from prompt_lsh")) return [];
    if (text.includes("count(*) filter (where is_free)") && text.includes("from prompts")) return [{ n: 1025, f: 25 }];
    if (text.includes("update prompt_categories")) return [];
    if (text.includes("category_quota")) return [];
    if (text.includes("status = 'swapped'")) return [];
    throw new Error(`unexpected query: ${text}`);
  });
  const outcome = await finishReplacementRun(sql, RUN);
  assert.equal(outcome.swap, "swapped");
  assert.equal(committed.value, true);
  const retireAt = calls.findIndex((sqlText) => sqlText.includes("set retired = true"));
  const insertAt = calls.findIndex((sqlText) => sqlText.includes("insert into prompts"));
  const countAt = calls.findIndex((sqlText) => sqlText.includes("greatest(c.prompt_count"));
  assert.ok(retireAt >= 0 && insertAt > retireAt && countAt > insertAt);
  const countSql = calls[countAt];
  assert.match(countSql, /greatest\(c\.prompt_count/);
  assert.match(countSql, /greatest\(c\.free_count/);
  const quota = calls.find((sqlText) => sqlText.includes("category_quota"));
  assert.ok(quota);
  assert.match(quota, /greatest\(category_quota\.next_n, 1026\)/);
  assert.doesNotMatch(quota, /next_n = 1\b/);
});

test("a short insert rolls back instead of leaving a half swap", async () => {
  const staged = stagedSet(diverseBody);
  const { sql, committed } = track((text) => {
    if (text.includes("for update")) return [openRun];
    if (text.includes("from prompt_replacement_runs where replace_run_id")) return [openRun];
    if (text.includes("set local statement_timeout") || text.includes("pg_advisory_xact_lock")) return [];
    if (text.includes("as hit")) return [];
    if (text.includes("from prompt_replacements")) return staged;
    if (text.includes("select name from prompt_categories")) return [{ name: "Yoga" }];
    if (text.includes("as cache")) return [{ n: 1025, cache: 1025 }];
    if (text.includes("set retired = true")) return staged.map((row) => ({ id: row.id }));
    if (text.includes("insert into prompts")) return [{ id: "1", public_id: "yoga-r11111111-00001" }];
    throw new Error(`unexpected query: ${text}`);
  });
  await assert.rejects(() => finishReplacementRun(sql, RUN), /swap-insert-mismatch/);
  assert.equal(committed.value, false);
});

test("repick dry run returns before and after and writes nothing", async () => {
  const prompts = Array.from({ length: 1025 }, (_, index) => ({
    id: String(index + 1),
    public_id: `yoga-${String(index + 1).padStart(5, "0")}`,
    title: index < 10 ? `Anjali Mehta Weekly Plan ${index}` : `Nimba${index} Topic${index} Weekly Plan`,
    sort_key: index + 1,
    is_free: index < 25,
  }));
  const { sql, calls } = track((text) => {
    if (text.includes("from prompt_categories")) return [{ prompt_count: 1025, free_count: 25 }];
    if (text.includes("from prompts")) return prompts;
    throw new Error(`dry run must not run: ${text}`);
  });
  const result = await repickFree(sql, "Yoga", true);
  assert.equal(result.dry_run, true);
  assert.equal(result.written, false);
  assert.equal(result.before.length, 25);
  assert.equal(result.after.length, 25);
  assert.ok(result.max_shared_subject_after <= 6);
  assert.equal(calls.some((sqlText) => /\b(update|insert|delete)\b/i.test(sqlText)), false);
  const parsed = parseReplaceRows([{ title: "A title here", body: "x", is_free: true }], "yoga");
  assert.equal(parsed.prepared.length, 0);
});
