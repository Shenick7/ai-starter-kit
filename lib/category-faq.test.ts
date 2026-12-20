import test from "node:test";
import assert from "node:assert/strict";
import { buildCategoryFaqs } from "./category-faq";
import { faqJsonLd } from "./jsonld";

test("buildCategoryFaqs returns empty array when no prompts are available", () => {
  assert.deepEqual(
    buildCategoryFaqs({ name: "Tatkal Booking", promptCount: 0, prompts: [] }),
    [],
  );
});

test("buildCategoryFaqs builds 4 concrete long-tail Q&As using real titles and bracketed slots", () => {
  const faqs = buildCategoryFaqs({
    name: "Tatkal Booking",
    groupName: "Travel",
    promptCount: 42,
    prompts: [
      { title: "IRCTC Tatkal checklist", text: "Create a checklist for [train number] on [travel date] in [class]." },
      { title: "Backup train finder", text: "List alternate routes for [train number] on [travel date]." },
      { title: "Passenger details prep", text: "Format passenger details for [passenger count] travellers." },
    ],
  });

  assert.equal(faqs.length, 4);
  assert.match(faqs[0].q, /tatkal booking/i);
  assert.match(faqs[0].a, /\[train number\]/);
  assert.match(faqs[0].a, /\[travel date\]/);
  assert.match(faqs[1].a, /IRCTC Tatkal checklist/);
  assert.match(faqs[1].a, /Travel/);
  assert.match(faqs[2].q, /42/);
  assert.match(faqs[2].a, /CC BY 4.0/);

  const schema = faqJsonLd(faqs) as { "@type": string; mainEntity: unknown[] };
  assert.equal(schema["@type"], "FAQPage");
  assert.equal(schema.mainEntity.length, 4);
});
