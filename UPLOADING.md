# How to upload prompts

Read this before adding prompts. The site is built to hold about 10 million prompts in Neon. Do not commit that many prompts as files in this repo.

## The path to use

Import into the existing Neon database:

```bash
vercel env pull .env.local
set -a && source .env.local && set +a
npm run prompts:import -- --file prompts.jsonl --fast
```

Use the **unpooled** URL. The script reads `DATABASE_URL_UNPOOLED` or `POSTGRES_URL_NON_POOLING` first, then `DATABASE_URL`. `COPY` does not work through the Neon pooler (a host containing `pooler`).

`--fast` drops the search indexes during the load and rebuilds them at the end. Use it for a large first load. Leave it off for a small update.

The command is safe to run again. A row with the same `id` is updated, not duplicated.

`--from-source` loads every file already in `lib/prompts-data/`, including files that are not wired into the public category list yet:

```bash
npm run prompts:import -- --from-source
```

`--limit 100` and `--dry-run` are for a smoke test. `--dry-run` does not connect to the database.

## Do not commit 10 million prompts

Committing prompt text as `lib/prompts-data/*.ts` bloats the git repo, the Vercel build, and, if a page imports those files, the JavaScript sent to the browser. That is what took `/prompts` down.

CI fails when `lib/prompts-data` grows past **200 MB**, or any one file in that folder grows past **2 MB**. A few more small category batches still fit. A multi-million-row dump does not.

Existing category files can stay. New bulk prompts go in a JSONL file that you do not commit.

## JSONL format

One JSON object per line. UTF-8. No surrounding array.

```json
{"id":"art-26","category":"art","title":"Shading a sphere","text":"Teach me how to shade a sphere with a pencil.","free":false,"sort":26}
```

| Field | Required | Rules |
|---|---|---|
| `id` | yes | 1–120 characters: `a-z`, `0-9`, hyphen. This is the public id. Use `category-number`, for example `art-26`. |
| `category` | yes | A slug: `a-z`, `0-9`, hyphen, up to 80 characters. |
| `title` | yes | Under 500 characters. |
| `text` | yes | The prompt body. Under 100,000 characters. `body` is accepted as an alias. |
| `free` | no | `true` or `false`. If omitted, sort 1–25 is free and the rest is paid. `is_free` is an alias. |
| `sort` | no | Integer order inside the category. If omitted, the number at the end of `id` is used. `sort_key` is an alias. |
| `useCase` | no | Short label, optional. `use_case` is an alias. |

CSV with that header is accepted for a small file. For a large file, use JSONL. The importer streams JSONL and writes in batches of 5,000 rows. One big JSONL file is fine. You do not need to split it yourself.

Paid prompt text is stored in the database and is not shown on the public pages. The site lists free prompts, 25 per page.

## Valid category slugs

A public category page exists only when the slug is in `PROMPT_CATEGORIES` inside `lib/prompts.ts`.

That list is the source of the name, emoji, blurb, and caption. `npm run build` and `npm run dev` read it and refresh `data/prompt-categories.json` and `data/prompts-public.json`. Do not hand-edit those JSON files.

If you import a slug that is not in `PROMPT_CATEGORIES`, the row is stored and the script prints the slug. `/prompts/<slug>` stays a 404 until you add the category.

## Add a category

1. Add one object to `PROMPT_CATEGORIES` in `lib/prompts.ts`, on its own line, in the same shape as the others: `slug`, `label`, `emoji`, `blurb`, `caption`.
2. Optional, matching the current buy panel: add three preview samples for that slug in `components/PackBuyPanel.tsx`.
3. Put the prompts in a JSONL file and import them. A file `lib/prompts-data/<slug>.ts` is only needed if you are still using `--from-source`. Prefer JSONL.
4. Run `npm run prompts:export` or `npm run build` so the public catalog JSON matches.
5. Verify with the steps below.

Do not add the prompt bodies to a page component. Pages read the database, or the free-prompt JSON, one page at a time.

## Batch size

The importer already batches at 5,000 rows. Leave that alone. If you are generating the file, write straight through to one `.jsonl`. A good check before the full load:

```bash
npm run prompts:import -- --file prompts.jsonl --dry-run
npm run prompts:import -- --file prompts.jsonl --limit 20
```

## Verify

```bash
npm run prompts:import -- --file prompts.jsonl
```

The last line looks like `done accepted=10000 skipped=0 total=... free=...`. `skipped` must be 0. If it is not, the script prints up to 20 errors and exits 1.

Then:

- Open `/prompts`. The category count and the total count include the new rows after the page cache refreshes (within an hour). Restart the server locally to see it immediately.
- Open `/prompts/<slug>`. The first page shows 25 free prompts. "Next 25 free prompts" appears when there are more.
- Search from `/prompts` for a title you just imported.
- `GET /api/health` returns `{ "ok": true, "prompts": "database" }` when the table has rows. It does not print secrets.

Run the import again with the same file. `total` must stay the same.

## Files you should not edit to add prompts

- `lib/prompt-categories.ts` and `data/*.json` are generated.
- `app/prompts/page.tsx` and `app/prompts/[category]/page.tsx` must not import `lib/prompts.ts` or `lib/prompts-data/`. CI rejects that import. It is what put a 52 MB script in the browser.
