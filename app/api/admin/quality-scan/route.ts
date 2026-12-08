// Read-only quality scan of complete categories. Same batch-level checks as
// new ingests (lib/quality-batch.ts), plus a 3-word near-duplicate check on
// the free 25 and the first 100 paid prompts. SELECT only. Authorization:
// Bearer ADMIN_TOKEN, via isAdmin. No prompt text is returned or logged.
import { NextRequest, NextResponse } from "next/server";
import type postgres from "postgres";
import { hasDb, sql } from "@/lib/db";
import { maskTermsFor } from "@/lib/ingest";
import { COMPLETE_FREE_COUNT, COMPLETE_PROMPT_COUNT } from "@/lib/prompt-db";
import { isAdmin } from "@/lib/util";
import {
  analyzePrompts,
  countNearDuplicatePairs,
  DISCLAIMER_MAX_SHARE,
  FREE_ENTITY_MAX_COUNT,
  FREE_MIN_DISTINCT_SUBTOPICS,
  IN_BATCH_NEAR_DUPLICATE_JACCARD,
  IN_BATCH_NEAR_DUPLICATE_SHINGLE_WORDS,
  maskedTrigrams,
  parseQualityScanPage,
  QUALITY_SCAN_BUDGET_MS,
  QUALITY_SCAN_FREE_LIMIT,
  QUALITY_SCAN_PAID_LIMIT,
  SENTENCE_REPEAT_MAX_SHARE,
  type QualityAction,
  type QualityScores,
} from "@/lib/quality-batch";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// The handler stops itself around 40s. 60s is the platform cap, matching ingest.
export const maxDuration = 60;

const CHUNK = 25;

type Cat = { slug: string; name: string };
type SampleRow = { category: string; title: string; body: string; sort_key: number };

type CategoryReport = {
  slug: string;
  flags: string[];
  scores: QualityScores;
  action: QualityAction;
};

function isStatementTimeout(err: unknown): boolean {
  if (!err || typeof err !== "object" || !("message" in err)) return false;
  const message = (err as { message: unknown }).message;
  return typeof message === "string" && message.includes("canceling statement due to statement timeout");
}

function emptyScores(): QualityScores {
  return {
    prompts_checked: 0,
    free_checked: 0,
    max_sentence_share: 0,
    disclaimer_share: 0,
    off_topic_disclaimer_count: 0,
    max_entity_count: 0,
    distinct_subtopics: 0,
    near_duplicate_pairs: 0,
  };
}

function reportCategory(cat: Cat, free: SampleRow[], paid: SampleRow[]): CategoryReport {
  const prompts = [
    ...free.map((r) => ({ title: r.title, text: r.body, free: true as const })),
    ...paid.map((r) => ({ title: r.title, text: r.body, free: false as const })),
  ];
  const trigrams = prompts.map((p) =>
    maskedTrigrams(
      p.text,
      maskTermsFor({ categorySlug: cat.slug, categoryName: cat.name, title: p.title }),
    ),
  );
  const pairs = countNearDuplicatePairs(trigrams);
  const analysis = analyzePrompts(cat.slug, cat.name, prompts, pairs);
  return { slug: cat.slug, flags: analysis.flags, scores: analysis.scores, action: analysis.action };
}

// Indexed sample. Free rows use prompts_category_sort_idx
// (category, is_free, sort_key, id). Paid rows use that same index, and
// prompts_paid_preview_idx (category, sort_key, id) WHERE is_free = false
// AND retired = false when that partial index exists. enable_seqscan is off
// for these statements so a bad plan errors instead of scanning prompts.
type Tx = postgres.TransactionSql;

async function samplePrompts(tx: Tx, slugs: string[], free: boolean): Promise<SampleRow[]> {
  const limit = free ? QUALITY_SCAN_FREE_LIMIT : QUALITY_SCAN_PAID_LIMIT;
  if (free) {
    return tx<SampleRow[]>`
      select u.slug as category, p.title, p.body, p.sort_key
      from unnest(${slugs}::text[]) as u(slug)
      cross join lateral (
        select title, body, sort_key
        from prompts
        where category = u.slug
          and is_free = true
          and retired = false
        order by sort_key, id
        limit ${limit}
      ) p
    `;
  }
  return tx<SampleRow[]>`
    select u.slug as category, p.title, p.body, p.sort_key
    from unnest(${slugs}::text[]) as u(slug)
    cross join lateral (
      select title, body, sort_key
      from prompts
      where category = u.slug
        and is_free = false
        and retired = false
      order by sort_key, id
      limit ${limit}
    ) p
  `;
}

async function loadChunk(tx: Tx, slugs: string[]): Promise<{ free: SampleRow[]; paid: SampleRow[] }> {
  const free = await samplePrompts(tx, slugs, true);
  const paid = await samplePrompts(tx, slugs, false);
  return { free, paid };
}

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!hasDb()) return NextResponse.json({ error: "database not configured" }, { status: 503 });

  const page = parseQualityScanPage({
    offset: req.nextUrl.searchParams.get("offset"),
    limit: req.nextUrl.searchParams.get("limit"),
  });
  const started = Date.now();
  const db = sql();

  try {
    const body = await db.begin("read only", async (tx) => {
      // Read-only transaction: SET LOCAL is a session parameter, not a write.
      // The statements below are SELECT only.
      await tx`set local statement_timeout = '8s'`;
      const cats = await tx<Cat[]>`
        select slug, name
        from prompt_categories
        where parent_slug is not null
          and prompt_count >= ${COMPLETE_PROMPT_COUNT}
          and free_count >= ${COMPLETE_FREE_COUNT}
        order by slug
        offset ${page.offset}
        limit ${page.limit}
      `;
      // Prompt reads must not fall back to a sequential scan of the library.
      await tx`set local enable_seqscan = off`;

      const reports: CategoryReport[] = [];
      let partial = false;
      let timedOut = false;

      const take = async (slugs: Cat[]): Promise<void> => {
        if (slugs.length === 0) return;
        if (Date.now() - started > QUALITY_SCAN_BUDGET_MS) {
          partial = true;
          return;
        }
        try {
          const loaded = await tx.savepoint((sp) => loadChunk(sp, slugs.map((c) => c.slug)));
          const freeBy = new Map<string, SampleRow[]>();
          const paidBy = new Map<string, SampleRow[]>();
          for (const row of loaded.free) {
            const list = freeBy.get(row.category) || [];
            list.push(row);
            freeBy.set(row.category, list);
          }
          for (const row of loaded.paid) {
            const list = paidBy.get(row.category) || [];
            list.push(row);
            paidBy.set(row.category, list);
          }
          for (const cat of slugs) reports.push(reportCategory(cat, freeBy.get(cat.slug) || [], paidBy.get(cat.slug) || []));
        } catch (err) {
          if (!isStatementTimeout(err)) throw err;
          timedOut = true;
          if (slugs.length === 1) {
            reports.push({ slug: slugs[0].slug, flags: ["scan-timeout"], scores: emptyScores(), action: "regenerate" });
            return;
          }
          const mid = Math.ceil(slugs.length / 2);
          await take(slugs.slice(0, mid));
          await take(slugs.slice(mid));
        }
      };

      for (let i = 0; i < cats.length; i += CHUNK) {
        if (partial || Date.now() - started > QUALITY_SCAN_BUDGET_MS) {
          partial = true;
          break;
        }
        await take(cats.slice(i, i + CHUNK));
      }

      const done = !partial && cats.length < page.limit;
      return {
        offset: page.offset,
        limit: page.limit,
        returned: reports.length,
        next_offset: done ? null : page.offset + reports.length,
        partial,
        statement_timeout: timedOut,
        elapsed_ms: Date.now() - started,
        sample: { free: QUALITY_SCAN_FREE_LIMIT, paid: QUALITY_SCAN_PAID_LIMIT },
        thresholds: {
          sentence_repeat_max_share: SENTENCE_REPEAT_MAX_SHARE,
          disclaimer_max_share: DISCLAIMER_MAX_SHARE,
          disclaimer_density_exempt_on: "finance, legal, and health topics",
          free_entity_max_count: FREE_ENTITY_MAX_COUNT,
          free_min_distinct_subtopics: FREE_MIN_DISTINCT_SUBTOPICS,
          near_duplicate_shingle_words: IN_BATCH_NEAR_DUPLICATE_SHINGLE_WORDS,
          near_duplicate_jaccard: IN_BATCH_NEAR_DUPLICATE_JACCARD,
        },
        categories: reports,
      };
    });
    return NextResponse.json(body);
  } catch (err) {
    if (isStatementTimeout(err)) {
      return NextResponse.json({ error: "statement timeout", elapsed_ms: Date.now() - started }, { status: 503 });
    }
    console.error("quality-scan", err instanceof Error ? err.message : "failed");
    return NextResponse.json({ error: "quality scan failed" }, { status: 500 });
  }
}
