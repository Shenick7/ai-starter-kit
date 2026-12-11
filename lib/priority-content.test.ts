import test from "node:test";
import assert from "node:assert/strict";
import { buildPriorityContent, nameInText, pickBest, rolesOf, slotsOf, topSlots } from "./priority-content";
import type { Prompt } from "./prompt-types";

const mk = (i: number, title: string, text: string): Prompt => ({ id: `p${i}`, category: "demo", title, text });

const prompts: Prompt[] = [
  mk(1, "Simple dal tadka for beginners", "Teach me to cook a simple dal tadka for 4 people using toor dal. List the ingredients with quantities, then give clear step-by-step instructions."),
  mk(2, "Plan a week of school tiffin boxes", "Plan 5 school tiffin boxes for one week for my [8-year-old child]. Each box should take under 20 minutes in the morning and stay fresh till lunch."),
  mk(3, "Soft idlis at home", "Help me make soft idlis at home for the first time in [your city]. Tell me the rice and urad dal ratio and how long to ferment the batter."),
  mk(4, "Quick poha breakfast", "Show me how to make a quick poha breakfast for 2 people in 15 minutes. List the ingredients, then give simple steps from rinsing to adding lemon."),
  mk(5, "Soft aloo parathas", "Teach me to make soft aloo parathas for breakfast for [number of people]. Explain the dough, the filling and how to roll without tearing."),
  mk(6, "Weekly dinner plan", "Plan dinners for a week for a family of [family size] on a budget of [budget]. Give one shopping list at the end of the plan."),
  mk(7, "Cook rice without a cooker", "Explain how to cook rice in a pan without a pressure cooker. Give water ratios, timing and how to fix mushy rice."),
  mk(8, "Leftover roti ideas", "Suggest five ways to reuse leftover roti for breakfast or snacks, with simple steps and ingredients I probably already have at home."),
  mk(9, "Healthy lunchbox for office", "Plan a healthy office lunchbox for [number of days] days with Indian food that stays fresh until noon. Keep each box under 25 minutes."),
  mk(10, "Masala chai at home", "Show me how to make masala chai for 2 cups, with the spice quantities, when to add milk and how to avoid a bitter taste."),
];

test("slotsOf reads bracketed slots", () => {
  assert.deepEqual(slotsOf("for my [8-year-old child] in [your city]"), ["8-year-old child", "your city"]);
  assert.deepEqual(slotsOf("no slots here"), []);
});

test("topSlots counts distinct slots once per prompt", () => {
  assert.deepEqual(topSlots(prompts, 2).length, 2);
  assert.equal(topSlots([mk(1, "a", "[xx] and [xx]"), mk(2, "b", "[xx]")], 1)[0], "xx");
});

test("pickBest returns five distinct prompts, deterministic", () => {
  const a = pickBest(prompts, 5);
  const b = pickBest(prompts, 5);
  assert.equal(a.length, 5);
  assert.equal(new Set(a.map((x) => x.prompt.id)).size, 5);
  assert.deepEqual(a.map((x) => x.prompt.id), b.map((x) => x.prompt.id));
  assert.ok(a.every((x) => /words;/.test(x.why)));
});

test("buildPriorityContent uses only the category's own data", () => {
  const c = buildPriorityContent({ name: "Cooking", groupName: "Food", blurb: "Cooking, baking and what to eat.", promptCount: 1025, freeCount: 25, prompts });
  assert.ok(c);
  assert.match(c.intro[0], /Cooking, baking and what to eat\./);
  assert.match(c.intro[0], /10 free cooking prompts/);
  assert.equal(c.best.length, 5);
  assert.ok(c.faqs.length >= 4);
  assert.ok(c.faqs.some((f) => /1,025/.test(f.a)));
  for (const f of c.faqs) assert.ok(f.q.length > 5 && f.a.length > 10);
});

test("too little data renders nothing", () => {
  assert.equal(buildPriorityContent({ name: "X", groupName: null, blurb: "", promptCount: 1025, freeCount: 25, prompts: prompts.slice(0, 5) }), null);
});

test("rolesOf needs a role named in at least three prompts", () => {
  const ps = [1, 2, 3].map((i) => mk(i, `t${i}`, `Write a note for a retiree who lives alone, item ${i}.`));
  assert.deepEqual(rolesOf(ps), ["retiree"]);
  assert.deepEqual(rolesOf(ps.slice(0, 2)), []);
});

test("nameInText keeps acronyms and proper nouns", () => {
  assert.equal(nameInText("Business"), "business");
  assert.equal(nameInText("LinkedIn Profile"), "LinkedIn Profile");
  assert.equal(nameInText("SEO"), "SEO");
});

test("counts use thousands separators", () => {
  const c = buildPriorityContent({ name: "Cooking", groupName: "Food", blurb: "", promptCount: 1025, freeCount: 25, prompts });
  assert.ok(c);
  assert.ok(c.faqs.some((f) => f.a.includes("All 1,025 cooking prompts are free")));
});
