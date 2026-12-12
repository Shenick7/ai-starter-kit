// Remove off-topic "Jain food option" lines from live prompts.
// Rules: lib/jain-line.ts. Dry-run SQL mirror: scripts/jain-line-cleanup.sql.
//
// DRY RUN BY DEFAULT. Without --apply --confirm this only reads and prints
// what it would change. Nothing is deleted, ever:
// - an edited prompt keeps its id and public_id; body and hashes update
// - an edited prompt whose new text matches another prompt (same content or
//   same skeleton) is retired with reason 'jain-cleanup duplicate of <id>'
// - a prompt whose first sentence is the filler is listed for a rewrite and
//   left unchanged
// Run it after the category regroup, so groups are already right.
//
//   DATABASE_URL_UNPOOLED=... npx tsx scripts/jain-line-cleanup.ts [--limit N]
//   DATABASE_URL_UNPOOLED=... npx tsx scripts/jain-line-cleanup.ts --apply --confirm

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
import { cleanJainLines, type JainRule } from "../lib/jain-line";

const BATCH = 2_000;

function databaseUrl(): string {
  return process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL_NON_POOLING || "";
}

type Row = { id: string; category: string; grp: string; body: string; ch: Buffer; sh: Buffer | null };

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const confirmed = process.argv.includes("--confirm");
  if (apply && !confirmed) throw new Error("--apply also needs --confirm.");
  const limitArg = process.argv.indexOf("--limit");
  const limit = limitArg >= 0 ? Number(process.argv[limitArg + 1] || 0) : 0;
  const url = databaseUrl();
  if (!url) throw new Error("Set DATABASE_URL_UNPOOLED (the unpooled Neon URL).");

  const sql = postgres(url, { max: 1, prepare: false, ssl: dbSslFor(url), onnotice: () => {} });
  const byRule: Record<JainRule, number> = { template: 0, "travel-filler": 0, contradiction: 0, "off-group": 0 };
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
        where not p.retired and p.id > ${lastId}::bigint and p.body ~* '\\mjain'
        order by p.id limit ${BATCH}
      `;
      if (!rows.length) break;
      lastId = Number(rows[rows.length - 1].id);
      const updates: { id: string; body: string; ch: string; sh: string; mh: string; bands: ReturnType<typeof lshBands> }[] = [];
      const retires: { id: string; reason: string }[] = [];
      for (const r of rows) {
        if (limit && seen >= limit) break;
        seen++;
        const res = cleanJainLines(r.body, r.category, r.grp);
        if (res.needsRewrite) needsRewrite++;
        if (!res.changed) continue;
        for (const x of res.removed) byRule[x.rule]++;
        const norm = normalizeBody(res.body);
        const skel = skeletonText(norm);
        const ch = contentHash(norm).toString("hex");
        const sh = skeletonHash(skel).toString("hex");
        const [clash] = await sql<{ id: string }[]>`
          select id::text as id from prompts
          where id <> ${r.id}::bigint
            and (content_hash = decode(${ch}, 'hex') or (skeleton_hash = decode(${sh}, 'hex') and not retired))
          limit 1
        `;
        const other = clash?.id ?? claimedContent.get(ch) ?? claimedSkeleton.get(sh);
        if (other) {
          retires.push({ id: r.id, reason: `jain-cleanup duplicate of ${other}` });
          continue;
        }
        claimedContent.set(ch, r.id);
        claimedSkeleton.set(sh, r.id);
        const sig = minhashSignature(shingles(skel));
        updates.push({ id: r.id, body: res.body, ch, sh, mh: `{${sig.join(",")}}`, bands: lshBands(sig) });
        if (samples.length < 15) samples.push(`${r.category}: ${res.removed.map((x) => `[${x.rule}] ${x.sentence}`).join(" ")}`);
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
  console.log(JSON.stringify({ mode: apply ? "apply" : "dry-run", seen, edited, retired, needsRewrite, sentencesByRule: byRule }, null, 2));
  for (const s of samples) console.log("sample:", s);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
