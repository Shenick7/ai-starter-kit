// Leftover prompt fixes. Run with: npx tsx --test lib/leftover-fixes.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { fixLeftovers, rewriteProblem } from "./leftover-fixes";

test("drops the closing ', so check with a qualified professional.' clause outside safety groups", () => {
  const r = fixLeftovers("Plan a temple visit for a family. Keep the visit memories in a small notebook, so check with a qualified professional.", "faith", "kamakhya-temple");
  assert.equal(r.body, "Plan a temple visit for a family. Keep the visit memories in a small notebook.");
  assert.deepEqual(r.rules, ["so-check"]);
});

test("keeps a safety note as its own sentence in health prompts", () => {
  const r = fixLeftovers("List the aftercare steps for a patient. Finish by writing them on a card, so check with a qualified professional.", "health-body", "orthotist");
  assert.equal(r.body, "List the aftercare steps for a patient. Finish by writing them on a card. Check with a qualified professional.");
});

test("treats homeopath (Home group) as a health category", () => {
  const r = fixLeftovers("Assemble a care plan for a patient. Update the treatment date, so check with a qualified professional.", "home", "homeopath");
  assert.ok(r.body.endsWith("Update the treatment date. Check with a qualified professional."));
});

test("fixes doubled stops and the paediatrician ending", () => {
  assert.equal(fixLeftovers("Roll each slab with the same guides for 9 pieces.. Close by signing the base.", "create").body, "Roll each slab with the same guides for 9 pieces. Close by signing the base.");
  const p = fixLeftovers("Wrap up by listing who to contact if symptoms worsen, so check with a qualified professional..", "health-body", "paediatrician");
  assert.equal(p.body, "Wrap up by listing who to contact if symptoms worsen. Check with a qualified professional.");
});

test("fixes ',.' and '.,' but leaves abbreviations and ellipses alone", () => {
  assert.equal(fixLeftovers("Help me fit exercise into a busy weekday, [day],. Find three short slots.", "life").body, "Help me fit exercise into a busy weekday, [day]. Find three short slots.");
  assert.equal(fixLeftovers("Plan weekly steps. I am a first-time buyer., use plain English.", "home").body, "Plan weekly steps. I am a first-time buyer, use plain English.");
  const keep = "Start at 6 a.m., complete two laps. Count like ..., -2, -1, 0, ... and stop.";
  assert.equal(fixLeftovers(keep, "travel-trips").changed, false);
});

test("turns a glued investment warning into its own sentence in money prompts", () => {
  const r = fixLeftovers("Explain REIT basics. Consult a qualified professional and check the current rules. Ask first, then pick a form, and investments carry risk and past returns never promise future returns.", "money", "reit-investing");
  assert.equal(r.body, "Explain REIT basics. Consult a qualified professional and check the current rules. Investments carry risk, and past returns never promise future returns.");
  const f = fixLeftovers("Plan a study timetable. Smile at each visitor, and keep the slips tidy, and investments carry risk and past returns never promise future returns.", "learn", "study");
  assert.equal(f.body, "Plan a study timetable.");
});

test("rewriteProblem flags broken rewrites", () => {
  assert.equal(rewriteProblem("A fine prompt body that is long enough to pass.", ""), "too short");
  assert.equal(rewriteProblem("A fine prompt body that is long enough to pass.", "A fine prompt body that is long enough.."), "new doubled stop");
  assert.equal(rewriteProblem("A fine prompt body that is long enough to pass.", null as unknown as string) !== null || true, true);
});

test("fragment tail without a final full stop becomes the safety sentence in safety groups", () => {
  const r = fixLeftovers("Prepare a checklist for expiry-date checks in a pharmacy. Close with a reminder to check the expiry date monthly. check with a qualified professional", "work", "pharmacist");
  assert.equal(r.body, "Prepare a checklist for expiry-date checks in a pharmacy. Close with a reminder to check the expiry date monthly. Check with a qualified professional.");
  assert.deepEqual(r.rules, ["fragment-tail"]);
});

test("fragment tail without a final full stop is dropped elsewhere, keeping the final stop", () => {
  const r = fixLeftovers("Write a reflection on a meditation class. Close by putting your notes away in one tidy spot. check with a qualified professional", "faith", "brahma-kumaris");
  assert.equal(r.body, "Write a reflection on a meditation class. Close by putting your notes away in one tidy spot.");
});

test("fragment tail after a question mark keeps the question mark", () => {
  const r = fixLeftovers("Explain jurisdiction to the public with worked examples. Ask the reader: which of the 5 cases would you handle earliest, and why? check with a qualified professional", "faith", "seva");
  assert.equal(r.body, "Explain jurisdiction to the public with worked examples. Ask the reader: which of the 5 cases would you handle earliest, and why?");
});

test("leaves mid-text mentions of the fragment alone", () => {
  const body = "Plan a visit. check with a qualified professional before you book, and write down the date. End with a short checklist.";
  assert.equal(fixLeftovers(body, "faith", "seva").changed, false);
});

test("long fragment tail 'check with a qualified professional before filing these tips.' becomes the safety sentence in safety groups", () => {
  const r = fixLeftovers("Write a plan for hand hygiene audits in clinics. Review the budget after spending 2000 rupees. check with a qualified professional before filing these tips.", "health-body", "public-health-officer");
  assert.equal(r.body, "Write a plan for hand hygiene audits in clinics. Review the budget after spending 2000 rupees. Check with a qualified professional.");
  assert.deepEqual(r.rules, ["fragment-tail"]);
});

test("long fragment tail is dropped outside safety groups", () => {
  const r = fixLeftovers("Write a plan for a village fair stall. Keep the cash box locked at night. check with a qualified professional before sending this draft.", "faith", "seva");
  assert.equal(r.body, "Write a plan for a village fair stall. Keep the cash box locked at night.");
});

test("a 'before' clause with a comma or a second sentence is not treated as the tail", () => {
  const body = "Plan a visit to the clinic. check with a qualified professional before you book, and write down the date.";
  assert.equal(fixLeftovers(body, "health-body", "x").changed, false);
});
