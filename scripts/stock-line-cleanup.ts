// Remove off-topic stock lines from prompts. Rules: lib/stock-lines.ts.
//
// DRY RUN BY DEFAULT. Without --apply --confirm this only reads and prints
// what it would change. Nothing is deleted, ever:
// - an edited prompt keeps its id and public_id; body and hashes update
// - an edited prompt whose new text matches another prompt (same content or
//   same skeleton) is retired with reason 'stock-cleanup duplicate of <id>'
// - a prompt whose first sentence is a stock line is counted for a rewrite
//   and left unchanged
// Leftover fixes (lib/leftover-fixes.ts, 14 Dec 2026) run on every scanned
// prompt after the stock-line rules: doubled full stops, ",.", ".,", the
// closing ", so check with a qualified professional." clause and glued
// investment warnings behind a chore with commas.
//
// TARGET_HOST points the run at a test branch: it replaces the host in
// DATABASE_URL_UNPOOLED. Pointing it at the live host (or leaving it empty)
// is refused unless --live is also given.
//
//   TARGET_HOST=ep-...neon.tech DATABASE_URL_UNPOOLED=... npx tsx scripts/stock-line-cleanup.ts [--limit N]
//   TARGET_HOST=ep-...neon.tech DATABASE_URL_UNPOOLED=... npx tsx scripts/stock-line-cleanup.ts --apply --confirm

import postgres from "postgres";
import {
  contentHash,
  dbSslFor,
  lshBands,
  minhashSignature,
  normalizeBody,
  shingles,
  skeletonHash,
  skeletonText,
} from "../lib/ingest";
import { cleanStockLines, STOCK_PREFILTER_SQL, type StockRuleId } from "../lib/stock-lines";
import { fixLeftovers, rewriteProblem, LEFTOVER_PREFILTER_SQL, type LeftoverRuleId } from "../lib/leftover-fixes";

const BATCH = 5_000;

function databaseUrl(live: boolean): string {
  const base = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL_NON_POOLING || "";
  if (!base) return "";
  const u = new URL(base);
  const target = (process.env.TARGET_HOST || "").trim();
  if (!target || target === u.hostname) {
    if (!live) throw new Error("No TARGET_HOST, or it is the live host. Pass --live only after the owner's OK.");
    return base;
  }
  if (!/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(target)) throw new Error("TARGET_HOST must be a Neon endpoint host.");
  u.hostname = target;
  console.log(`target: test branch ${target}`);
  return u.toString();
}

type Row = { id: string; category: string; grp: string; body: string; ch: Buffer; sh: Buffer | null };

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const confirmed = process.argv.includes("--confirm");
  if (apply && !confirmed) throw new Error("--apply also needs --confirm.");
  const limitArg = process.argv.indexOf("--limit");
  const limit = limitArg >= 0 ? Number(process.argv[limitArg + 1] || 0) : 0;
  const live = process.argv.includes("--live");
  const url = databaseUrl(live);
  if (!url) throw new Error("Set DATABASE_URL_UNPOOLED (the unpooled Neon URL).");

  const sql = postgres(url, { max: 1, prepare: false, ssl: dbSslFor(url), onnotice: () => {} });
  const byRule: Partial<Record<StockRuleId, number>> = {};
  const leftoverByRule: Partial<Record<LeftoverRuleId, number>> = {};
  let leftoverSkipped = 0;
  let seen = 0;
  let edited = 0;
  let retired = 0;
  let needsRewrite = 0;
  const samples: string[] = [];
  // New hashes claimed in this run, so two edited rows cannot collide.
  const claimedContent = new Map<string, string>();
  const claimedSkeleton = new Map<string, string>();
  try {
    let lastId = 0;
    for (;;) {
      const rows = await sql<Row[]>`
        select p.id::text as id, p.category, coalesce(c.parent_slug, 'more') as grp, p.body,
               p.content_hash as ch, p.skeleton_hash as sh
        from prompts p left join prompt_categories c on c.slug = p.category
        where not p.retired and p.id > ${lastId}::bigint and (${sql.unsafe(STOCK_PREFILTER_SQL.replace(/\bbody\b/, "p.body"))} or ${sql.unsafe(LEFTOVER_PREFILTER_SQL.replace(/\bbody\b/, "p.body"))})
        order by p.id limit ${BATCH}
      `;
      if (!rows.length) break;
      lastId = Number(rows[rows.length - 1].id);
      const updates: { id: string; body: string; ch: string; sh: string; mh: string; bands: ReturnType<typeof lshBands> }[] = [];
      const retires: { id: string; reason: string }[] = [];
      type Cand = { r: Row; body: string; removed: { sentence: string; rule: StockRuleId }[]; ch: string; sh: string; skel: string };
      const cands: Cand[] = [];
      for (const r of rows) {
        if (limit && seen >= limit) break;
        seen++;
        const res = cleanStockLines(r.body, r.grp);
        if (res.needsRewrite) needsRewrite++;
        const left = fixLeftovers(res.changed ? res.body : r.body, r.grp, r.category);
        const leftOk = left.changed && rewriteProblem(r.body, left.body) === null;
        if (left.changed && !leftOk) leftoverSkipped++;
        if (!res.changed && !leftOk) continue;
        const finalBody = leftOk ? left.body : res.body;
        const norm = normalizeBody(finalBody);
        const skel = skeletonText(norm);
        for (const x of leftOk ? left.rules : []) leftoverByRule[x] = (leftoverByRule[x] ?? 0) + 1;
        cands.push({ r, body: finalBody, removed: res.removed, ch: contentHash(norm).toString("hex"), sh: skeletonHash(skel).toString("hex"), skel });
      }
      // One lookup per batch: other prompts that already hold a new text.
      const takenContent = new Map<string, string>();
      const takenSkeleton = new Map<string, string>();
      if (cands.length) {
        const clashes = await sql<{ id: string; ch: string; sh: string | null; retired: boolean }[]>`
          select id::text as id, encode(content_hash, 'hex') as ch, encode(skeleton_hash, 'hex') as sh, retired
          from prompts
          where content_hash = any(array(select decode(x, 'hex') from unnest(${cands.map((c) => c.ch)}::text[]) x))
          union
          select id::text as id, encode(content_hash, 'hex') as ch, encode(skeleton_hash, 'hex') as sh, retired
          from prompts
          where not retired and skeleton_hash = any(array(select decode(x, 'hex') from unnest(${cands.map((c) => c.sh)}::text[]) x))
        `;
        // Two index lookups joined by union: an OR across both hash columns made Postgres read the whole table each batch.
        for (const c of clashes) {
          takenContent.set(c.ch, c.id);
          if (c.sh && !c.retired) takenSkeleton.set(c.sh, c.id);
        }
      }
      for (const c of cands) {
        const ownContent = takenContent.get(c.ch);
        const ownSkeleton = takenSkeleton.get(c.sh);
        const other =
          (ownContent && ownContent !== c.r.id ? ownContent : undefined) ??
          (ownSkeleton && ownSkeleton !== c.r.id ? ownSkeleton : undefined) ??
          claimedContent.get(c.ch) ??
          claimedSkeleton.get(c.sh);
        for (const x of c.removed) byRule[x.rule] = (byRule[x.rule] ?? 0) + 1;
        if (other) {
          retires.push({ id: c.r.id, reason: `stock-cleanup duplicate of ${other}` });
          continue;
        }
        claimedContent.set(c.ch, c.r.id);
        claimedSkeleton.set(c.sh, c.r.id);
        const sig = minhashSignature(shingles(c.skel));
        updates.push({ id: c.r.id, body: c.body, ch: c.ch, sh: c.sh, mh: `{${sig.join(",")}}`, bands: lshBands(sig) });
        if (samples.length < 25) samples.push(`${c.r.category} (${c.r.grp}): ${c.removed.map((x) => `[${x.rule}] ${x.sentence}`).join(" ")}`);
      }
      edited += updates.length;
      retired += retires.length;
      if (apply && (updates.length || retires.length)) {
        await sql.begin(async (tx) => {
          if (updates.length) {
            const ids = updates.map((u) => u.id);
            await tx`
              update prompts p set body = u.body, content_hash = u.ch, skeleton_hash = u.sh, minhash = u.mh
              from (
                select unnest(${ids}::bigint[]) as id,
                       unnest(${updates.map((u) => u.body)}::text[]) as body,
                       decode(unnest(${updates.map((u) => u.ch)}::text[]), 'hex') as ch,
                       decode(unnest(${updates.map((u) => u.sh)}::text[]), 'hex') as sh,
                       (unnest(${updates.map((u) => u.mh)}::text[]))::bigint[] as mh
              ) u
              where p.id = u.id and not p.retired
            `;
            await tx`delete from prompt_lsh where prompt_id = any(${ids}::bigint[])`;
            const bands = updates.flatMap((u) => u.bands.map((b) => ({ ...b, id: u.id })));
            if (bands.length) {
              await tx`
                insert into prompt_lsh (band, bucket, prompt_id)
                select unnest(${bands.map((b) => b.band)}::smallint[]),
                       unnest(${bands.map((b) => b.bucket.toString())}::bigint[]),
                       unnest(${bands.map((b) => b.id)}::bigint[])
              `;
            }
          }
          for (const x of retires) {
            await tx`
              update prompts set retired = true, retired_reason = ${x.reason}, retired_at = now()
              where id = ${x.id}::bigint and not retired
            `;
          }
        });
      }
      console.log(`${apply ? "applied" : "dry run"}: seen ${seen}, edited ${edited}, retired ${retired}`);
      if (limit && seen >= limit) break;
    }
  } finally {
    await sql.end({ timeout: 10 });
  }
  console.log(JSON.stringify({ mode: apply ? "apply" : "dry-run", seen, edited, retired, needsRewrite, sentencesByRule: byRule, leftoverByRule, leftoverSkipped }, null, 2));
  for (const s of samples) console.log("sample:", s);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
