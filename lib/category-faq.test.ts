import test from "node:test";
import assert from "node:assert/strict";
import { buildCategoryFaqs, PILOT_CATEGORY_FAQ_SLUGS } from "./category-faq";
import { isPriorityCategory } from "./priority-categories";
import categoryGroups from "../data/category-groups.json";

const samplePrompts = [
  { title: "Sample prompt", text: "Do the task for [city] on [date]." },
];

test("buildCategoryFaqs returns empty array when no prompts are available", () => {
  assert.deepEqual(
    buildCategoryFaqs({ slug: "tatkal-booking", name: "Tatkal Booking", promptCount: 0, prompts: [] }),
    [],
  );
});

test("non-pilot categories get no templated FAQs", () => {
  assert.deepEqual(
    buildCategoryFaqs({
      slug: "writing",
      name: "Writing",
      groupName: "Work",
      promptCount: 25,
      prompts: samplePrompts,
    }),
    [],
  );
  assert.deepEqual(
    buildCategoryFaqs({
      slug: "yoga",
      name: "Yoga",
      promptCount: 25,
      prompts: samplePrompts,
    }),
    [],
  );
});

test("pilot slugs are real non-priority categories with distinct hand-crafted FAQs", () => {
  const groups = categoryGroups as Record<string, string>;
  const seenQuestions = new Set<string>();

  assert.equal(PILOT_CATEGORY_FAQ_SLUGS.length, 5);

  for (const slug of PILOT_CATEGORY_FAQ_SLUGS) {
    assert.ok(groups[slug], `${slug} missing from live category slug list`);
    assert.equal(isPriorityCategory(slug), false, `${slug} should stay a non-priority pilot page`);

    const faqs = buildCategoryFaqs({
      slug,
      name: slug,
      promptCount: 25,
      prompts: samplePrompts,
    });
    assert.equal(faqs.length, 4, `${slug} should have 4 hand-crafted FAQs`);
    for (const faq of faqs) {
      assert.ok(faq.q.length > 20, `${slug} question too short`);
      assert.ok(faq.a.length > 40, `${slug} answer too short`);
      assert.equal(seenQuestions.has(faq.q), false, `repeated FAQ question: ${faq.q}`);
      seenQuestions.add(faq.q);
    }
    assert.match(faqs[3].a, /free to read and copy/);
    assert.match(faqs[3].a, /CC BY 4\.0/);
    assert.match(faqs[3].a, /aikitstart\.com/);
  }
});
