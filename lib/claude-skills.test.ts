// Free Claude skills: valid names, complete fields, and zips that open.
// Run with: npx tsx --test lib/claude-skills.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLAUDE_SKILLS, SKILL_PACKS, skillMarkdown, skillPrompt, skillsInPack } from "./claude-skills";
import { crc32, makeZip } from "./zip";

test("skill names are valid folder names and unique", () => {
  const ids = new Set<string>();
  for (const s of CLAUDE_SKILLS) {
    assert.match(s.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, s.id);
    assert.ok(s.id.length <= 64, s.id);
    assert.ok(!ids.has(s.id), `duplicate ${s.id}`);
    ids.add(s.id);
  }
});

test("every skill belongs to a pack and every pack has skills", () => {
  const packs = new Set(SKILL_PACKS.map((p) => p.id));
  for (const s of CLAUDE_SKILLS) assert.ok(packs.has(s.pack), s.id);
  for (const p of SKILL_PACKS) assert.ok(skillsInPack(p.id).length >= 3, p.id);
});

test("every skill has what Claude needs", () => {
  for (const s of CLAUDE_SKILLS) {
    assert.ok(s.title && s.oneLine && s.when && s.output, s.id);
    assert.ok(s.ask.length >= 1 && s.steps.length >= 2, s.id);
    assert.ok(`${s.oneLine} ${s.when}`.length <= 1024, `${s.id} description too long`);
  }
});

test("SKILL.md starts with name and description", () => {
  const md = skillMarkdown(CLAUDE_SKILLS[0], "https://example.com");
  const lines = md.split("\n");
  assert.equal(lines[0], "---");
  assert.equal(lines[1], `name: ${CLAUDE_SKILLS[0].id}`);
  assert.match(lines[2], /^description: ".+"$/);
  assert.equal(lines[3], "---");
  assert.match(md, /Never make up prices/);
  assert.match(md, /https:\/\/example\.com\/claude-skills/);
});

test("the prompt version carries the rules", () => {
  for (const s of CLAUDE_SKILLS) assert.match(skillPrompt(s), /Never make up prices/);
});

test("crc32 matches the standard check value", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});

test("zip has a header per file and an end record", () => {
  const zip = makeZip([{ path: "a/SKILL.md", text: "hello" }, { path: "b/SKILL.md", text: "₹ world" }]);
  const v = new DataView(zip.buffer);
  assert.equal(v.getUint32(0, true), 0x04034b50);
  assert.equal(v.getUint32(zip.length - 22, true), 0x06054b50);
  assert.equal(v.getUint16(zip.length - 22 + 10, true), 2);
});
