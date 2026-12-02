// Read-only quality audit of the free, public prompts (GAI-2).
//
// For every category, over the free, non-retired prompts:
//   - the number of prompts
//   - the share whose skeleton hash is shared with another prompt in the
//     same category
//   - the share whose skeleton hash appears in two or more other categories
//   - the share that start with the same four words as another prompt in
//     the same category
//
// READ-ONLY: every statement runs inside a single BEGIN READ ONLY ...
// ROLLBACK transaction on one reserved connection. Nothing is written to
// the database. Output is slugs and counts only — no prompt text is
// written to any file or log.
//
//   DATABASE_URL_UNPOOLED=<unpooled Neon URL> npx tsx scripts/audit-public-quality.ts [--out docs/audits]
//
// Definitions:
// - "free" means is_free = true; "non-retired" means retired = false.
// - Skeleton hash: SHA-256 of the skeleton (normalised body with the text
//   inside every [ ] replaced by [] and every digit replaced by #), as
//   stored by the section-1 backfill. Prompts that differ only by a swapped
//   topic word share a skeleton.
// - "Same four words": the first four whitespace-separated tokens of the
//   normalised body (NFKC, lowercase, punctuation/emoji stripped,
//   whitespace collapsed — the same normalisation as the content hash, see
//   lib/ingest.ts normalizeBody). A prompt counts when another free,
//   non-retired prompt in the same category starts with the same four
//   tokens.
// - Prompts with a NULL skeleton hash are excluded from the two skeleton
//   metrics and counted separately (null_skeleton_count). After the
//   section-1 backfill every non-retired prompt should have a hash.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import { dbSslFor, normalizeBody } from "../lib/ingest";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function databaseUrl(): string {
  return (
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.DATABASE_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ""
  );
}

type PromptRow = {
  id: string;
  category: string;
  skeleton_hash: Buffer | null;
  body: string;
};

type CategoryRow = { slug: string; name: string };

type CategoryStats = {
  slug: string;
  name: string;
  freePrompts: number;
  sameCategorySkeleton: number;
  crossCategorySkeleton: number;
  sameFirstFour: number;
  nullSkeleton: number;
};

function firstFour(body: string): string {
  return normalizeBody(body).split(" ").filter(Boolean).slice(0, 4).join(" ");
}

function fmtShare(n: number, d: number): string {
  return d === 0 ? "0.0000" : (n / d).toFixed(4);
}

function fmtPct(n: number, d: number): string {
  return d === 0 ? "0.0%" : `${((n / d) * 100).toFixed(1)}%`;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function csvCell(value: string | number): string {
  const s = String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function main(): Promise<void> {
  const outDir = arg("--out") || "docs/audits";
  const url = databaseUrl();
  if (!url) {
    throw new Error("Set DATABASE_URL_UNPOOLED (the unpooled Neon URL) before auditing.");
  }
  const sql = postgres(url, {
    max: 1,
    prepare: false,
    ssl: dbSslFor(url),
    onnotice: () => {},
  });
  try {
    const reserved = await sql.reserve();
    try {
      await reserved.unsafe("BEGIN READ ONLY");
      let rows: PromptRow[];
      let categories: CategoryRow[];
      try {
        rows = await reserved<PromptRow[]>`
          select id::text as id, category, skeleton_hash, body
          from prompts where not retired and is_free order by category, id
        `;
        categories = await reserved<CategoryRow[]>`
          select slug, name from prompt_categories
          where parent_slug is not null order by slug
        `;
      } finally {
        await reserved.unsafe("ROLLBACK");
      }

      // Skeleton hash -> set of categories it appears in (free, non-retired).
      const skeletonCategories = new Map<string, Set<string>>();
      for (const row of rows) {
        if (!row.skeleton_hash) continue;
        const hex = row.skeleton_hash.toString("hex");
        let set = skeletonCategories.get(hex);
        if (!set) {
          set = new Set<string>();
          skeletonCategories.set(hex, set);
        }
        set.add(row.category);
      }

      const byCategory = new Map<string, PromptRow[]>();
      for (const row of rows) {
        const list = byCategory.get(row.category) || [];
        list.push(row);
        byCategory.set(row.category, list);
      }

      const stats: CategoryStats[] = [];
      for (const cat of categories) {
        const list = byCategory.get(cat.slug) || [];
        const n = list.length;
        let nullSkeleton = 0;
        const skeletonCounts = new Map<string, number>();
        const firstFourCounts = new Map<string, number>();
        for (const row of list) {
          if (!row.skeleton_hash) {
            nullSkeleton++;
          } else {
            const hex = row.skeleton_hash.toString("hex");
            skeletonCounts.set(hex, (skeletonCounts.get(hex) || 0) + 1);
          }
          const key = firstFour(row.body);
          firstFourCounts.set(key, (firstFourCounts.get(key) || 0) + 1);
        }
        let sameCategorySkeleton = 0;
        for (const count of skeletonCounts.values()) {
          if (count >= 2) sameCategorySkeleton += count;
        }
        let sameFirstFour = 0;
        for (const count of firstFourCounts.values()) {
          if (count >= 2) sameFirstFour += count;
        }
        let crossCategorySkeleton = 0;
        for (const row of list) {
          if (!row.skeleton_hash) continue;
          const set = skeletonCategories.get(row.skeleton_hash.toString("hex"));
          if (!set) continue;
          // Categories other than this prompt's own category.
          let others = 0;
          for (const c of set) if (c !== row.category) others++;
          if (others >= 2) crossCategorySkeleton++;
        }
        stats.push({
          slug: cat.slug,
          name: cat.name,
          freePrompts: n,
          sameCategorySkeleton,
          crossCategorySkeleton,
          sameFirstFour,
          nullSkeleton,
        });
      }

      // Overall figures (prompt-weighted).
      const total = stats.reduce((a, s) => a + s.freePrompts, 0);
      const totalSameCat = stats.reduce((a, s) => a + s.sameCategorySkeleton, 0);
      const totalCrossCat = stats.reduce((a, s) => a + s.crossCategorySkeleton, 0);
      const totalSame4 = stats.reduce((a, s) => a + s.sameFirstFour, 0);
      const totalNull = stats.reduce((a, s) => a + s.nullSkeleton, 0);
      const nonEmpty = stats.filter((s) => s.freePrompts > 0);
      const sameCatShares = nonEmpty.map((s) => s.sameCategorySkeleton / s.freePrompts);
      const zeroShare = nonEmpty.filter((s) => s.sameCategorySkeleton === 0).length;
      const halfPlus = nonEmpty.filter(
        (s) => s.freePrompts > 0 && s.sameCategorySkeleton / s.freePrompts >= 0.5,
      ).length;
      const allShared = nonEmpty.filter(
        (s) => s.freePrompts > 0 && s.sameCategorySkeleton === s.freePrompts,
      ).length;

      // Weakest first: highest same-category skeleton share, then highest
      // same-first-four share, then most free prompts, then slug.
      const weakest = [...nonEmpty].sort((a, b) => {
        const sa = a.sameCategorySkeleton / a.freePrompts;
        const sb = b.sameCategorySkeleton / b.freePrompts;
        if (sb !== sa) return sb - sa;
        const fa = a.sameFirstFour / a.freePrompts;
        const fb = b.sameFirstFour / b.freePrompts;
        if (fb !== fa) return fb - fa;
        if (b.freePrompts !== a.freePrompts) return b.freePrompts - a.freePrompts;
        return a.slug < b.slug ? -1 : 1;
      });

      const now = new Date();
      const ist = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short",
      }).format(now);

      await mkdir(outDir, { recursive: true });

      const header =
        "category_slug,free_prompts,same_category_skeleton_count,same_category_skeleton_share," +
        "cross_category_skeleton_count,cross_category_skeleton_share," +
        "same_first_four_count,same_first_four_share,null_skeleton_count";
      const lines = stats.map((s) =>
        [
          csvCell(s.slug),
          s.freePrompts,
          s.sameCategorySkeleton,
          fmtShare(s.sameCategorySkeleton, s.freePrompts),
          s.crossCategorySkeleton,
          fmtShare(s.crossCategorySkeleton, s.freePrompts),
          s.sameFirstFour,
          fmtShare(s.sameFirstFour, s.freePrompts),
          s.nullSkeleton,
        ].join(","),
      );
      await writeFile(path.join(outDir, "public-quality.csv"), `${header}\n${lines.join("\n")}\n`, "utf8");

      const weakestRows = weakest.slice(0, 20).map((s) => {
        const sameCat = fmtPct(s.sameCategorySkeleton, s.freePrompts);
        const same4 = fmtPct(s.sameFirstFour, s.freePrompts);
        const cross = fmtPct(s.crossCategorySkeleton, s.freePrompts);
        return `| ${s.slug} | ${s.freePrompts} | ${s.sameCategorySkeleton} (${sameCat}) | ${s.sameFirstFour} (${same4}) | ${s.crossCategorySkeleton} (${cross}) |`;
      });
      const summary = `# Public prompt quality audit

Generated: ${now.toISOString()} (UTC), ${ist} IST.
Scope: the free, non-retired prompts (is_free = true, retired = false) in
the live database. Read-only run: every statement ran inside a single
BEGIN READ ONLY ... ROLLBACK transaction. Slugs and counts only — no prompt
text is in this file or in public-quality.csv.

## Overall

| Measure | Value |
|---|---|
| Free, non-retired prompts | ${total.toLocaleString("en-US")} |
| Categories with at least one free prompt | ${nonEmpty.length.toLocaleString("en-US")} of ${stats.length.toLocaleString("en-US")} |
| Prompts whose skeleton is shared in the same category | ${totalSameCat.toLocaleString("en-US")} (${fmtPct(totalSameCat, total)}) |
| Prompts whose skeleton appears in 2+ other categories | ${totalCrossCat.toLocaleString("en-US")} (${fmtPct(totalCrossCat, total)}) |
| Prompts starting with the same four words as another prompt in the same category | ${totalSame4.toLocaleString("en-US")} (${fmtPct(totalSame4, total)}) |
| Prompts with a NULL skeleton hash | ${totalNull.toLocaleString("en-US")} |
| Median per-category same-category skeleton share | ${(median(sameCatShares) * 100).toFixed(1)}% |
| Categories with a same-category skeleton share of 0% | ${zeroShare.toLocaleString("en-US")} |
| Categories with a same-category skeleton share of 50% or more | ${halfPlus.toLocaleString("en-US")} |
| Categories where every free prompt shares a skeleton in the category | ${allShared.toLocaleString("en-US")} |

## Definitions

- "Free" means is_free = true; "non-retired" means retired = false.
- Skeleton hash: SHA-256 of the skeleton (normalised body with the text
  inside every [ ] replaced by [] and every digit replaced by #). Prompts
  that differ only by a swapped topic word share a skeleton.
- "Same four words": the first four whitespace-separated tokens of the
  normalised body (NFKC, lowercase, punctuation/emoji stripped, whitespace
  collapsed — the same normalisation as the content hash). A prompt counts
  when another free, non-retired prompt in the same category starts with
  the same four tokens.
- "Weakest" below means the highest same-category skeleton share, then
  the highest same-first-four share, then the most free prompts.

## 20 weakest categories

| Category slug | Free prompts | Same-category skeleton | Same first four | Cross-category skeleton |
|---|---|---|---|---|
${weakestRows.join("\n")}

## Notes

- The retired prompts are not in this audit. The live retired count is
  available from the database; it is not reproduced here.
- A high same-category skeleton share means the free prompts of that
  category are mostly the same template with a swapped topic word. A high
  same-first-four share means many prompts open with the same four words.
- The indexing-gate proposal (docs/indexing-gate.md) is built from this
  audit's overlap measures. The same-category skeleton share is 0% for
  every category after the section-1 retire, so the gate uses the
  same-first-four share as its operative overlap measure.
`;
      await writeFile(path.join(outDir, "public-quality.md"), summary, "utf8");

      console.log(`audit: free_non_retired=${total} categories=${nonEmpty.length}/${stats.length}`);
      console.log(
        `audit: same_category_skeleton=${totalSameCat} (${fmtPct(totalSameCat, total)}) ` +
          `cross_category=${totalCrossCat} (${fmtPct(totalCrossCat, total)}) ` +
          `same_first_four=${totalSame4} (${fmtPct(totalSame4, total)}) null_skeleton=${totalNull}`,
      );
      console.log(
        `audit: median_same_category_share=${(median(sameCatShares) * 100).toFixed(1)}% ` +
          `zero_share_categories=${zeroShare} half_plus_categories=${halfPlus} all_shared_categories=${allShared}`,
      );
      console.log(`audit: weakest=${weakest.slice(0, 20).map((s) => s.slug).join(",")}`);
      console.log(`audit: wrote ${path.join(outDir, "public-quality.csv")} and ${path.join(outDir, "public-quality.md")}`);
    } finally {
      reserved.release();
    }
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
