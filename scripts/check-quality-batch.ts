// Unit tests for the 8 December 2026 batch-level quality gate.
// Synthetic text only: no live prompts. Run by CI:
//   npx tsx scripts/check-quality-batch.ts
// Exits non-zero on the first failed assertion.
import assert from "node:assert/strict";
import { maskTermsFor, normalizeBody, skeletonText } from "../lib/ingest";
import {
  DISCLAIMER_MAX_SHARE,
  FREE_ENTITY_MAX_COUNT,
  FREE_MIN_DISTINCT_SUBTOPICS,
  IN_BATCH_NEAR_DUPLICATE_JACCARD,
  IN_BATCH_NEAR_DUPLICATE_SHINGLE_WORDS,
  QUALITY_SCAN_DEFAULT_LIMIT,
  QUALITY_SCAN_MAX_LIMIT,
  SENTENCE_REPEAT_MAX_SHARE,
  acceptFreeSlot,
  analyzePrompts,
  freeSlotRejectReason,
  freeSlotStateFrom,
  inBatchNearDuplicateFlags,
  maskedTrigrams,
  parseQualityScanPage,
} from "../lib/quality-batch";

let checks = 0;
function check(actual: unknown, expected: unknown, label: string): void {
  checks++;
  assert.equal(actual, expected, `${label}: expected ${String(expected)}, got ${String(actual)}`);
}

check(SENTENCE_REPEAT_MAX_SHARE, 0.1, "sentence share threshold is 10%");
check(DISCLAIMER_MAX_SHARE, 0.2, "disclaimer share threshold is 20%");
check(FREE_ENTITY_MAX_COUNT, 3, "free entity cap is 3");
check(FREE_MIN_DISTINCT_SUBTOPICS, 12, "free subtopic floor is 12");
check(IN_BATCH_NEAR_DUPLICATE_SHINGLE_WORDS, 3, "in-batch shingles are 3 words");
check(IN_BATCH_NEAR_DUPLICATE_JACCARD, 0.5, "in-batch Jaccard threshold is 0.5");
check(QUALITY_SCAN_DEFAULT_LIMIT, 200, "scan default page is 200");
check(QUALITY_SCAN_MAX_LIMIT, 500, "scan max page is 500");

const page = parseQualityScanPage({ offset: null, limit: null });
check(page.offset, 0, "missing offset is 0");
check(page.limit, 200, "missing limit is 200");
check(parseQualityScanPage({ offset: "-4", limit: "0" }).offset, 0, "negative offset is 0");
check(parseQualityScanPage({ offset: "40", limit: "9000" }).limit, 500, "limit is capped at 500");
check(parseQualityScanPage({ offset: "15", limit: "40" }).offset, 15, "offset is kept");

// Topic-word swap outside [brackets]. The old skeleton keeps the dish name.
// The new mask (category, slug words, subtopic, title tokens) makes them collide.
function stallBody(dish: string): string {
  return (
    `Plan a street stall menu for ${dish} with prices for a crowd of forty people, ` +
    `a shopping list, prep steps for the evening rush, and a checklist of plates and napkins to pack before opening.`
  );
}
const paniMask = maskTermsFor({
  categorySlug: "chaat",
  categoryName: "Chaat",
  subTopic: "pani puri",
  title: "Pani puri stall plan",
});
const bhelMask = maskTermsFor({
  categorySlug: "chaat",
  categoryName: "Chaat",
  subTopic: "bhel puri",
  title: "Bhel puri stall plan",
});
const paniPlain = skeletonText(normalizeBody(stallBody("pani puri")));
const bhelPlain = skeletonText(normalizeBody(stallBody("bhel puri")));
const paniMasked = skeletonText(normalizeBody(stallBody("pani puri")), paniMask);
const bhelMasked = skeletonText(normalizeBody(stallBody("bhel puri")), bhelMask);
check(paniPlain === bhelPlain, false, "slot-and-digit skeleton does not collide a dish swap");
check(paniMasked, bhelMasked, "masked skeleton collides pani puri with bhel puri");

const flags = inBatchNearDuplicateFlags([
  maskedTrigrams(stallBody("pani puri"), paniMask),
  maskedTrigrams(stallBody("bhel puri"), bhelMask),
]);
check(flags[0], false, "the first dish prompt is kept");
check(flags[1], true, "the swapped dish is an in-batch 3-word near-duplicate");

const different =
  "Draft a three day train journey from the hills to the coast with stations to stop at, tickets to book, food to pack, and a hotel for each night.";
const separated = inBatchNearDuplicateFlags([
  maskedTrigrams(stallBody("pani puri"), paniMask),
  maskedTrigrams(different, maskTermsFor({ categorySlug: "chaat", categoryName: "Chaat", title: "Train journey plan" })),
  maskedTrigrams(stallBody("bhel puri"), bhelMask),
]);
check(separated[2], true, "a dish swap is caught even with a different prompt in between");
const differentFlags = inBatchNearDuplicateFlags([
  maskedTrigrams(stallBody("pani puri"), paniMask),
  maskedTrigrams(different, maskTermsFor({ categorySlug: "chaat", categoryName: "Chaat", title: "Train journey plan" })),
]);
check(differentFlags[1], false, "a different topic is not an in-batch near-duplicate");

// 1,500 copies of one template must stay fast: only the first row is indexed.
const copies = Array.from({ length: 1500 }, () => maskedTrigrams(stallBody("pani puri"), paniMask));
const started = Date.now();
const copyFlags = inBatchNearDuplicateFlags(copies);
const elapsed = Date.now() - started;
check(copyFlags.filter(Boolean).length, 1499, "template copies after the first are rejected");
check(elapsed < 500, true, `1,500-copy in-batch check stayed under 500ms (took ${elapsed}ms)`);

function row(title: string, text: string, free = false, subTopic?: string) {
  return { title, text, free, subTopic: subTopic ?? null };
}

const shop = "Stand at the shop counter and greet each customer by name before you take the order today.";
const filler = (n: number) =>
  `Write opening task ${n} for a team of four with its owner, the minute it starts, and a closing note that mentions shelf ${n} only.`;
const shopBatch = analyzePrompts(
  "pottery",
  "Pottery",
  Array.from({ length: 10 }, (_, i) =>
    row(`Opening tasks number ${i} for the studio`, i < 4 ? `${shop} ${filler(i)}` : filler(i)),
  ),
);
check(shopBatch.flags.includes("repeated-sentence"), true, "a sentence in 4 of 10 prompts is repeated");
check(shopBatch.action, "regenerate", "repeated shop-counter text regenerates");
check(shopBatch.rejectReason.filter((r) => r === "repeated-sentence").length, 3, "only the excess copies over 10% are rejected");

const oneOff = analyzePrompts(
  "pottery",
  "Pottery",
  Array.from({ length: 10 }, (_, i) =>
    row(`Opening tasks number ${i} for the studio`, i === 0 ? `${shop} ${filler(i)}` : filler(i)),
  ),
);
check(oneOff.flags.includes("repeated-sentence"), false, "one copy of a sentence is not a repeat");

const consult = "Consult a qualified professional and check the current rules before you rely on this list for a public scheme.";
const schemeBatch = analyzePrompts(
  "government-schemes",
  "Government schemes",
  Array.from({ length: 10 }, (_, i) =>
    row(
      `Scheme checklist number ${i} for residents`,
      `${consult} List the papers a resident needs, the office hours, and the fee for form ${i} in one short checklist.`,
    ),
  ),
);
check(schemeBatch.flags.includes("repeated-sentence"), true, "identical scheme disclaimer is a repeated sentence");
check(schemeBatch.requiresProfessionalLine, true, "a government scheme category is a legal topic");
check(schemeBatch.flags.includes("disclaimer-density"), false, "on-topic professional lines are not a density reject");
check(schemeBatch.flags.includes("off-topic-disclaimer"), false, "a legal line on a scheme category is on topic");

const animalLine = "Check with a qualified professional before you change what this animal eats, and write the reason down.";
const animals = analyzePrompts(
  "pets",
  "Pets",
  Array.from({ length: 10 }, (_, i) =>
    row(
      `Feeding note number ${i} for a household pet`,
      i < 3
        ? `${animalLine} Give a seven day feeding checklist for one pet with portions and water breaks, example ${i}.`
        : `Give a seven day feeding checklist for one pet with portions and water breaks, using food you already buy, example ${i} only.`,
    ),
  ),
);
check(animals.scores.off_topic_disclaimer_count, 3, "three pet prompts carry a professional line");
check(animals.flags.includes("off-topic-disclaimer"), true, "a professional line on pets is off topic");
check(animals.flags.includes("disclaimer-density"), true, "three of ten is more than 20%");
check(animals.action, "regenerate", "off-topic professional lines regenerate");
check(animals.rejectReason.filter((r) => r === "off-topic-disclaimer").length, 3, "each off-topic line is rejected");

const temple = analyzePrompts(
  "temples",
  "Temples",
  Array.from({ length: 10 }, (_, i) =>
    row(
      `Shrine note ${i}`,
      i === 0
        ? "Check with a qualified professional before a festival visit, then write a short checklist of shoes, water, and the gate closing time for a family of four."
        : `Write a short checklist of shoes, water, and the gate closing time for shrine visit ${i} with a family of four.`,
    ),
  ),
);
check(temple.flags.includes("off-topic-disclaimer"), true, "a professional line on temples is off topic");
check(temple.flags.includes("disclaimer-density"), false, "one prompt is not a density share");

const returns = "Past returns never promise future returns, so keep the note next to the plan you write.";
const cooking = analyzePrompts("baking", "Baking", [
  row(
    "Weekly bread plan for a small kitchen",
    `${returns} Write a seven day bread plan for a household of three with a shopping list and the oven time for each loaf.`,
  ),
]);
check(cooking.flags.includes("off-topic-disclaimer"), true, "a finance disclaimer on baking is off topic");

const financeLines = Array.from({ length: 10 }, (_, i) =>
  row(
    `Savings note number ${i} for a first salary`,
    `Financial advice note ${i} for a monthly plan only. Write a savings checklist for salary band ${i} with one account, a cap, and a review day.`,
  ),
);
const finance = analyzePrompts("personal-finance", "Personal finance", financeLines);
check(finance.flags.includes("off-topic-disclaimer"), false, "financial advice on a finance category is on topic");
check(finance.flags.includes("disclaimer-density"), false, "finance topics are exempt from the 20% density reject");
check(finance.flags.includes("repeated-sentence"), false, "varied finance lines are not one repeated sentence");
check(finance.action, "ok", "varied on-topic finance lines pass");
check(finance.scores.disclaimer_share, 1, "the disclaimer share is still reported");

const copiedFinance = analyzePrompts(
  "personal-finance",
  "Personal finance",
  Array.from({ length: 10 }, (_, i) =>
    row(
      `Savings note number ${i} for a first salary`,
      `${returns} Write a savings checklist for a first salary with one account, a monthly cap, and a review day on Sunday.`,
    ),
  ),
);
check(copiedFinance.flags.includes("repeated-sentence"), true, "a copied finance sentence is still a repeat");
check(copiedFinance.action, "regenerate", "a copied on-topic disclaimer regenerates");

const diabetes = analyzePrompts("diabetes", "Diabetes", [
  row(
    "Morning reading log for one week",
    "This is general information and not medical advice. Write a seven day log for morning readings with a note to speak to a doctor about any health concern you already have.",
  ),
]);
check(diabetes.flags.includes("off-topic-disclaimer"), false, "a medical line on diabetes is on topic");
check(diabetes.requiresProfessionalLine, true, "diabetes allows a professional line");

const freeTitles = Array.from({ length: 25 }, (_, i) => {
  const subject = i < 4 ? "Grossmunster" : `Chapel${i}`;
  return row(
    subject,
    `Write plan ${i} for ${subject} with a map and a price for a visitor at noon on day ${i}.`,
    true,
    subject,
  );
});
const zurich = analyzePrompts("zurich", "Zurich", freeTitles);
check(zurich.scores.max_entity_count > FREE_ENTITY_MAX_COUNT, true, "Grossmunster in 4 free prompts is over the cap");
check(zurich.flags.includes("repeated-entity"), true, "repeated entity is flagged");
check(zurich.flags.includes("low-subtopic-diversity"), false, "25 distinct-enough subtopics are not a diversity fail");
check(zurich.action, "fix_free_picks", "entity repetition fixes the free picks");

const narrow = analyzePrompts(
  "zurich",
  "Zurich",
  Array.from({ length: 25 }, (_, i) => {
    const subject = `Lane${i % 11}`;
    return row(
      subject,
      `Write plan ${i} for ${subject} with a map and a price for a visitor at noon on day ${i}.`,
      true,
      subject,
    );
  }),
);
check(narrow.scores.distinct_subtopics, 11, "eleven subtopics are counted");
check(narrow.flags.includes("low-subtopic-diversity"), true, "fewer than 12 free subtopics is flagged");
check(narrow.action, "fix_free_picks", "narrow free subtopics fix the free picks");

const both = analyzePrompts("zurich", "Zurich", freeTitles, 2);
check(both.flags.includes("near-duplicate"), true, "near-duplicate pairs are flagged");
check(both.action, "regenerate", "near-duplicates outrank a free-pick fix");

const mask = maskTermsFor({ categorySlug: "zurich", categoryName: "Zurich" });
const state = freeSlotStateFrom([], mask);
let accepted = 0;
for (let i = 0; i < 5; i++) {
  const prompt = row("Grossmunster tower visit notes", "Write a half day walking checklist for Grossmunster with a map and a ticket budget for noon.", true, "Grossmunster");
  const reason = freeSlotRejectReason(state, prompt, accepted + 1, mask);
  if (reason) {
    check(i, 3, "the fourth Grossmunster free prompt is the first reject");
    check(reason, "repeated-entity", "the reject reason is repeated-entity");
    break;
  }
  acceptFreeSlot(state, prompt, mask);
  accepted++;
}
check(accepted, 3, "three uses of one free entity are kept");

const shoppingNames = ["alpha", "bravo", "cedar", "delta", "ember"];
const shopping = analyzePrompts(
  "pottery",
  "Pottery",
  shoppingNames.map((name, i) =>
    row(
      `Shelf${name}`,
      `Write a shopping list number ${i} for clay tools with a budget and a closing note for shelf ${name} today.`,
      true,
      `clay ${name}`,
    ),
  ),
);
check(shopping.flags.includes("repeated-entity"), false, "a common word like shopping is not an entity");
check(shopping.action, "ok", "five varied free prompts under the floors stay ok");

console.log(`quality batch tests: ${checks} checks passed`);
