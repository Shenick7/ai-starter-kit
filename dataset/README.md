# AI Starter Kit open dataset (DRAFT — not published)

The free, public prompts from [aikitstart.com](https://aikitstart.com): the
prompts anyone can read on the site without paying. Each category has 25
free prompts, minus any free prompts that have been retired.

## What is in it

One row per free, non-retired prompt:

| Field | Meaning |
|---|---|
| `public_id` | The prompt's public id, e.g. `gratitude-14`. |
| `category_slug` | The category slug, e.g. `gratitude`. |
| `category_title` | The category's display name. |
| `prompt_text` | The full prompt text. |
| `created` | The YYYY-MM-DD date of the prompt's `created_at` timestamp in the database. |

Only free (`is_free = true`) and non-retired (`retired = false`) prompts
are included. Paid prompts are never in the export.

## How to generate it

Read-only. It needs the unpooled database URL:

```sh
DATABASE_URL_UNPOOLED=<unpooled Neon URL> npx tsx scripts/export-open-dataset.ts
```

This writes `dataset/out/prompts.jsonl` and `dataset/out/prompts.csv`.
The script verifies the row count against an independent count of free,
non-retired prompts and exits non-zero on any mismatch. The output files
are local only: they are **never committed and never published** from this
repository.

## Source

The live Neon Postgres `prompts` table, joined to `prompt_categories`
for the category title. The export is a read-only select of the free,
non-retired rows, ordered by category, then sort key, then id.

## How the prompts were made

The prompts are AI-generated and checked by automated uniqueness checks:
an exact-text hash and a skeleton hash that ignores the text inside
bracketed slots and digits. Prompts that differ only by a swapped topic
word are retired and are not in this dataset.

## Known limits

- AI-generated. The prompts were not written by a person.
- Template families: some prompts share a skeleton with other prompts in
  the same category or in other categories. See
  `docs/audits/public-quality.md` for the per-category figures.
- `created` is the date of the `created_at` timestamp in the database. For
  rows that existed before the section-1 migration (December 2026),
  `created_at` is the migration date, not the date the prompt was first
  written.
- This is a snapshot. The free set changes as prompts are retired or
  refilled.

LICENSE: pending Shenick's decision

Citation: Jain, S. AI Starter Kit prompt dataset. https://aikitstart.com
