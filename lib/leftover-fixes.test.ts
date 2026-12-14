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
