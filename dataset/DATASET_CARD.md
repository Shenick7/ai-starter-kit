# Dataset card (DRAFT — not published)

## Dataset description

The free, public prompts from AI Starter Kit (https://aikitstart.com):
the prompts anyone can read on the site without paying. One row per free,
non-retired prompt. Only free (`is_free = true`) and non-retired
(`retired = false`) prompts are included; paid prompts are never in it.

## Fields

| Field | Type | Meaning |
|---|---|---|
| `public_id` | string | The prompt's public id, e.g. `gratitude-14`. |
| `category_slug` | string | The category slug, e.g. `gratitude`. |
| `category_title` | string | The category's display name. |
| `prompt_text` | string | The full prompt text. |
| `created` | date (YYYY-MM-DD) | The date of the prompt's `created_at` timestamp. |

## Source

The live Neon Postgres `prompts` table, joined to `prompt_categories`
for the category title. Generated with
`scripts/export-open-dataset.ts`, a read-only select of the free,
non-retired rows.

## How it was made

The prompts are AI-generated and checked by automated uniqueness checks:
an exact-text hash and a skeleton hash that ignores the text inside
bracketed slots and digits. Prompts that differ only by a swapped topic
word are retired and are not in this dataset. The export itself only
selects rows; it does not change the prompts.

## Known limits

- AI-generated. The prompts were not written by a person.
- Template families: some prompts share a skeleton with other prompts in
  the same category or in other categories. The per-category figures are
  in `docs/audits/public-quality.md`.
- `created` is the date of the `created_at` timestamp in the database. For
  rows that existed before the section-1 migration (December 2026),
  `created_at` is the migration date, not the date the prompt was first
  written.
- This is a snapshot. The free set changes as prompts are retired or
  refilled.

## Intended use

Reading and studying the free prompts. Not a claim about who wrote them,
and not a record of anything certified.

LICENSE: pending Shenick's decision

Citation: Jain, S. AI Starter Kit prompt dataset. https://aikitstart.com
