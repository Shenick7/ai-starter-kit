import { test } from "node:test";
import assert from "node:assert/strict";
import { ALTERNATIVE_COUNT, LICENCE_NOTES, PAID_SWAPS, repoUrl } from "./free-alternatives";
import { TOOLS } from "./tools";

test("every swap has a job and at least one repo, and ids are unique", () => {
  assert.ok(PAID_SWAPS.length >= 10);
  assert.equal(new Set(PAID_SWAPS.map((s) => s.id)).size, PAID_SWAPS.length);
  for (const s of PAID_SWAPS) {
    assert.ok(s.job.length > 10, s.id);
    assert.ok(s.repos.length >= 1, s.id);
  }
  assert.equal(ALTERNATIVE_COUNT, PAID_SWAPS.reduce((n, s) => n + s.repos.length, 0));
});

test("repos are owner/name, unique, with a licence and plain wording", () => {
  const all = PAID_SWAPS.flatMap((s) => s.repos);
  assert.equal(new Set(all.map((r) => r.repo.toLowerCase())).size, all.length);
  for (const r of all) {
    assert.match(r.repo, /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/, r.repo);
    assert.equal(repoUrl(r), `https://github.com/${r.repo}`);
    assert.ok(r.licence.length > 1, r.repo);
    assert.ok(LICENCE_NOTES[r.kind], r.repo);
    assert.ok(!/[—–]/.test(r.what), `${r.repo} uses a dash`);
    assert.ok(r.what.length <= 200, `${r.repo} is too long`);
  }
});

test("paid tool pages exist where linked", () => {
  const slugs = new Set(TOOLS.map((t) => t.slug));
  for (const s of PAID_SWAPS) if (s.paidSlug) assert.ok(slugs.has(s.paidSlug), s.paidSlug);
});
