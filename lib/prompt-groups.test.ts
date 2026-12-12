import { test } from "node:test";
import assert from "node:assert/strict";
import { PROMPT_GROUPS, groupForSlug, groupOverride, reviewedGroupMap } from "./prompt-groups";

const GROUP_SLUGS = new Set(PROMPT_GROUPS.map((g) => g.slug));

test("every reviewed slug maps to a real group", () => {
  const map = reviewedGroupMap();
  const slugs = Object.keys(map);
  assert.ok(slugs.length >= 11000, `expected the full category list, got ${slugs.length}`);
  for (const slug of slugs) {
    assert.equal(slug, slug.toLowerCase(), `slug not lower case: ${slug}`);
    assert.ok(GROUP_SLUGS.has(map[slug]), `${slug} maps to unknown group ${map[slug]}`);
  }
});

test("the More group is nearly empty after the review", () => {
  const more = Object.values(reviewedGroupMap()).filter((g) => g === "more").length;
  assert.ok(more <= 50, `More still holds ${more} categories`);
});

test("known misplacements are fixed", () => {
  const cases: [string, string][] = [
    ["german-shepherd", "animals"],
    ["greeting-cards", "create"],
    ["card-tricks", "create"],
    ["money-plant", "home"],
    ["cat-quant", "learn"],
    ["buffalo-wings", "food"],
    ["snake-plant", "home"],
    ["zermatt-ski", "travel-trips"],
    ["bank-po", "work"],
    ["railway-recruitment", "learn"],
  ];
  for (const [slug, group] of cases) {
    assert.equal(groupForSlug(slug).slug, group, slug);
  }
});

test("a slug the map lacks still falls back to the keyword rules", () => {
  assert.equal(groupOverride("brand-new-baking-topic-xyz"), undefined);
  assert.equal(groupForSlug("brand-new-baking-topic-xyz").slug, "food");
  assert.equal(groupForSlug("zzz-unplaced-topic").slug, "more");
});

test("lookups ignore case", () => {
  assert.equal(groupForSlug("German-Shepherd").slug, "animals");
});

test("the regroup plan counts moves and leaves unknown slugs alone", async () => {
  const { planRegroup } = await import("../scripts/regroup-categories");
  const plan = planRegroup(
    [
      { slug: "german-shepherd", parent_slug: "learn" },
      { slug: "greeting-cards", parent_slug: "money" },
      { slug: "card-tricks", parent_slug: "create" },
      { slug: "not-a-real-category", parent_slug: "more" },
    ],
    { "german-shepherd": "animals", "greeting-cards": "create", "card-tricks": "create" },
  );
  assert.equal(plan.moves.length, 2);
  assert.equal(plan.unchanged, 1);
  assert.deepEqual(plan.notInMap, ["not-a-real-category"]);
  assert.equal(plan.byPair.get("learn -> animals"), 1);
  assert.equal(plan.after.get("more"), 1);
  assert.throws(() => planRegroup([{ slug: "x", parent_slug: "more" }], { x: "nope" }));
});
