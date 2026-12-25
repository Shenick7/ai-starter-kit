# Indexing gate (PROPOSAL ONLY — nothing changes in this PR)

A rule for which category pages go in the sitemap and stay indexable,
built from the quality audit in `docs/audits/public-quality.md` (run
3 Dec 2026, 01:33 IST; 27,435 free, non-retired prompts across 1,100
categories). This is a proposal only. It changes nothing here: no change
to `robots.txt`, meta robots, `noindex`, or the sitemap in this PR.
Implementing it would be a separate PR, after Shenick's OK.

## The rule

A category page is included in the sitemap and stays indexable when
BOTH of these hold:

- (a) it has at least **N** free, non-retired prompts, AND
- (b) its **template-overlap share** is at most **T**.

## What "template-overlap share" means here

The audit measures three overlap signals. Two of them are 0% for every
one of the 1,100 categories, so they cannot tell categories apart:

- Same-category skeleton share: **0% for all 1,100 categories.** The
  section-1 retire removed every live skeleton duplicate, and the unique
  index on `skeleton_hash` (for non-retired rows) prevents new ones, so
  this share is 0% by construction for non-retired prompts.
- Cross-category skeleton share: **0% for all 1,100 categories**, for the
  same reason.

The overlap signal that still varies is the **same-first-four share**:
the share of a category's free, non-retired prompts that start with the
same four words as another free, non-retired prompt in the same
category. Across the 1,100 categories it runs from 0% to 100%
(median 56%, mean 50.3%). Overall, 13,771 of 27,435 free prompts
(50.2%) start with the same four words as another prompt in their
category.

So the gate uses the **same-first-four share** as its operative
template-overlap share. A page whose free prompts mostly open with the
same four words gives a search visitor near-identical openings; that is
the remaining template signal now that the skeleton duplicates are
gone. The skeleton share stays a hard guard in the background: it is 0%
today, and the unique index keeps it there.

## How many categories would pass, at three thresholds

Counted from `docs/audits/public-quality.csv` (the 3 Dec 2026 audit).

| Threshold | Rule | Categories that pass | Share of 1,100 |
|---|---|---|---|
| Strict | At least 25 free prompts AND same-first-four share at most 25% | 316 | 28.7% |
| Moderate | At least 20 free prompts AND same-first-four share at most 50% | 501 | 45.5% |
| Lenient | At least 10 free prompts AND same-first-four share at most 75% | 804 | 73.1% |

Notes on the counts:

- The free-prompt minimum barely discriminates today. 1,090 of the
  1,100 categories already have the full 25 free prompts; only 10 have
  fewer (9–24 free), and those are the categories that lost free prompts
  to the section-1 retire and are waiting for the refill. Once the
  refill restores them to 25, the count minimum stops binding entirely,
  and the gate becomes purely an overlap gate.
- The overlap threshold does the work. At most 25%, 317 categories pass
  on overlap alone; at most 50%, 501; at most 75%, 804. The strict
  threshold passes 316 rather than 317 because one of the 317 has fewer
  than 25 free prompts.

## Recommendation

Adopt the **moderate** threshold as the starting gate: at least 20 free
prompts and a same-first-four share of at most 50% (501 of 1,100
categories pass today). It keeps nearly half the category pages
indexable while excluding the most template-heavy pages. The strict
threshold would take 71% of category pages out of the sitemap for a
signal — opening phrases — that is weaker than the skeleton signal,
which is already 0%. The lenient threshold lets through pages where up
to 3 in 4 free prompts open identically.

## What implementing it would mean (a later PR, not this one)

- Category pages that fail the gate are removed from the sitemap and
  given `noindex` (or are excluded from the sitemap only — to be decided
  when it is implemented).
- Category pages that pass stay in the sitemap and stay indexable.
- The audit is re-run after the refill completes, because the refill
  changes both the free counts and the same-first-four shares. The
  thresholds above are a snapshot of 3 Dec 2026; they should be
  re-checked against the new audit before the gate is switched on.
- The gate is a proposal. It does not change any page, sitemap, or
  robots rule until Shenick says OK and a separate PR implements it.

## Update, 11 Dec 2026: hand-written categories only

The library grew from 1,100 to over 10,000 categories, most of them built
from templates. Spot checks found prompts that read badly (for example a
bakery prompt that ends "offer a Jain food option with it"), and the
opening-share check above lets many of them through because their openings
vary. Google's spam policy on scaled content can demote a whole site for
pages like these.

So the gate now has a first condition: a category can be indexed only if it
is hand-written (listed in `data/prompt-categories.json`, built from
`lib/prompts.ts` and `lib/prompts-data/`) or its slug is in
`HAND_CHECKED_SLUGS` in `lib/seo-index-gate.ts`. Every other category page
stays live and linked from the group hubs, but is `noindex,follow` and left
out of the sitemap.

To bring a template-built category back into Google: read its prompts, fix
the ones that read badly, then add its slug to `HAND_CHECKED_SLUGS`.

## Update, 25 Dec 2026: catalog pages are not hidden by shared openings

The first-25 same-opening check was written when a category had 25 free
prompts. Catalog categories now hold 1,025 hand-written prompts, and many
of those prompts start with the same instructional verbs ("Show me how
to", "Help me plan a") even though the task in each prompt is different.
On 25 Dec 2026 that check left 101 of 192 catalog pages `noindex` and
out of the sitemap, including cooking, career, aadhaar, diwali and gst.
Search Console impressions fell from about 300/day to under 10/day after
Google recrawled noindex category URLs.

Catalog pages now stay indexable when they have at least 20 prompts. The
opening-share check still applies to `HAND_CHECKED_SLUGS`. Template-built
categories that nobody has checked stay `noindex,follow`.
