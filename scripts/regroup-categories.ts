// Move categories into their reviewed groups (data/category-groups.json).
//
// Dry run by default: reads every child category's parent_slug, compares it
// with the reviewed map and prints how many would move, from which group to
// which, with samples. Nothing is written.
//
//   DATABASE_URL_UNPOOLED=... npx tsx scripts/regroup-categories.ts
//   DATABASE_URL_UNPOOLED=... npx tsx scripts/regroup-categories.ts --apply --confirm
//
// --apply --confirm updates parent_slug in one transaction. Only the
// parent_slug column changes: no prompt, count or slug is touched, and a
// category the map lacks keeps its group. Afterwards, revalidate the
// "prompt-groups" cache tag (or wait an hour) so /prompts shows the new
// groups. To undo, run the same script against the previous map.

import postgres from "postgres";
import { dbSslFor } from "../lib/ingest";
import { PROMPT_GROUPS, reviewedGroupMap } from "../lib/prompt-groups";

type Move = { slug: string; from: string; to: string };

export function planRegroup(current: { slug: string; parent_slug: string }[], map: Readonly<Record<string, string>>) {
  const valid = new Set(PROMPT_GROUPS.map((g) => g.slug));
  const moves: Move[] = [];
  const notInMap: string[] = [];
  let unchanged = 0;
  for (const row of current) {
    const to = map[row.slug];
    if (!to) { notInMap.push(row.slug); continue; }
    if (!valid.has(to)) throw new Error(`${row.slug} maps to unknown group ${to}`);
    if (to === row.parent_slug) unchanged++;
    else moves.push({ slug: row.slug, from: row.parent_slug, to });
  }
  const byPair = new Map<string, number>();
  for (const m of moves) byPair.set(`${m.from} -> ${m.to}`, (byPair.get(`${m.from} -> ${m.to}`) || 0) + 1);
  const before = new Map<string, number>();
  const after = new Map<string, number>();
  for (const row of current) {
    before.set(row.parent_slug, (before.get(row.parent_slug) || 0) + 1);
    const to = map[row.slug] || row.parent_slug;
    after.set(to, (after.get(to) || 0) + 1);
  }
  return { moves, notInMap, unchanged, byPair, before, after };
}

async function main() {
  const apply = process.argv.includes("--apply");
  const confirm = process.argv.includes("--confirm");
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL_UNPOOLED");
  const sql = postgres(url, { ssl: dbSslFor(url), max: 1 });
  try {
    const current = await sql<{ slug: string; parent_slug: string }[]>`
      select slug, parent_slug from prompt_categories where parent_slug is not null order by slug
    `;
    const plan = planRegroup(current, reviewedGroupMap());
    const sorted = (m: Map<string, number>) => Object.fromEntries([...m].sort((a, b) => b[1] - a[1]));
    console.log(JSON.stringify({
      mode: apply && confirm ? "apply" : "dry-run",
      categories: current.length,
      wouldMove: plan.moves.length,
      unchanged: plan.unchanged,
      notInMap: plan.notInMap.length,
      before: sorted(plan.before),
      after: sorted(plan.after),
      moves: sorted(plan.byPair),
      samples: plan.moves.slice(0, 40),
    }, null, 2));
    if (!apply) return;
    if (!confirm) {
      console.error("Refusing to write without --confirm.");
      process.exitCode = 1;
      return;
    }
    await sql.begin(async (tx) => {
      const slugs = plan.moves.map((m) => m.slug);
      const groups = plan.moves.map((m) => m.to);
      const res = await tx`
        update prompt_categories c set parent_slug = v.group_slug
        from unnest(${slugs}::text[], ${groups}::text[]) as v(slug, group_slug)
        where c.slug = v.slug and c.parent_slug is not null
      `;
      if (res.count !== plan.moves.length) {
        throw new Error(`updated ${res.count} rows, expected ${plan.moves.length}; rolled back`);
      }
    });
    console.log(`Moved ${plan.moves.length} categories.`);
  } finally {
    await sql.end();
  }
}

if (process.argv[1] && process.argv[1].endsWith("regroup-categories.ts")) {
  main().catch((err) => { console.error(err); process.exit(1); });
}
