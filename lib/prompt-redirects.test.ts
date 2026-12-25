import { test } from "node:test";
import assert from "node:assert/strict";
import nextConfig from "../next.config";
import type { Redirect } from "next/dist/lib/load-custom-routes";
import { getRedirectStatus, modifyRouteRegex } from "next/dist/lib/redirect-status";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { matchHas } from "next/dist/shared/lib/router/utils/prepare-destination";

// Same matcher next start uses for next.config redirects (filesystem.ts).
function matchSource(source: string, pathname: string): Record<string, string> | false {
  const match = getPathMatch(source, {
    strict: true,
    removeUnnamedParams: true,
    sensitive: false,
    regexModifier: (regex) => modifyRouteRegex(regex, ["/_next"]),
  });
  const params = match(pathname);
  if (!params) return false;
  const named: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") named[key] = value;
  }
  return named;
}

function fill(destination: string, params: Record<string, string>): string {
  return destination.replace(/:([A-Za-z]+)/g, (_, name: string) => {
    const value = params[name];
    assert.equal(typeof value, "string", `${destination} missing :${name}`);
    return value;
  });
}

async function redirects(): Promise<Redirect[]> {
  const load = nextConfig.redirects;
  if (!load) throw new Error("next.config.ts has no redirects()");
  return load();
}

function firstMatch(rules: Redirect[], pathname: string, query: Record<string, string> = {}) {
  for (const rule of rules) {
    const params = matchSource(rule.source, pathname);
    if (!params) continue;
    if (rule.has) {
      const hasParams = matchHas({ headers: {} } as never, query, rule.has, rule.missing);
      if (!hasParams) continue;
      Object.assign(params, hasParams);
    }
    return { rule, params, location: fill(rule.destination, params) };
  }
  return null;
}

test("the More group page is not caught by the old category pagination redirects", async () => {
  const rules = await redirects();
  assert.equal(firstMatch(rules, "/prompts/groups/more"), null);
  assert.equal(firstMatch(rules, "/prompts/groups/more/2"), null);
  // The groups index itself canonicalises to /prompts with a 308.
  const groupsIndex = firstMatch(rules, "/prompts/groups", { page: "2" });
  assert.ok(groupsIndex);
  assert.equal(groupsIndex.location, "/prompts");
  assert.equal(getRedirectStatus(groupsIndex.rule), 308);
  const groupsIndexPageOne = firstMatch(rules, "/prompts/groups", { page: "1" });
  assert.ok(groupsIndexPageOne);
  assert.equal(groupsIndexPageOne.location, "/prompts");

  const categoryPageOne = rules.find((rule) => rule.destination === "/prompts/:category" && rule.source.endsWith("/p/1"));
  assert.ok(categoryPageOne);
  assert.equal(matchSource(categoryPageOne.source, "/prompts/groups/p/1"), false);

  // Page 1 of a group still canonicalises. "p" is just the group slug here,
  // so /prompts/groups/p/1 goes to /prompts/groups/p, which has no group.
  const groupPageOne = firstMatch(rules, "/prompts/groups/p/1");
  assert.ok(groupPageOne);
  assert.equal(groupPageOne.rule.source, "/prompts/groups/:group/1");
  assert.equal(groupPageOne.location, "/prompts/groups/p");

  const pageOne = firstMatch(rules, "/prompts/groups/more/1");
  assert.ok(pageOne);
  assert.equal(pageOne.location, "/prompts/groups/more");
  assert.equal(getRedirectStatus(pageOne.rule), 308);
});

test("category more and page-1 URLs still redirect", async () => {
  const rules = await redirects();

  const more = firstMatch(rules, "/prompts/yoga/more");
  assert.ok(more);
  assert.equal(more.location, "/prompts/yoga/p/2");
  assert.equal(getRedirectStatus(more.rule), 308);

  const namedMore = firstMatch(rules, "/prompts/more/more");
  assert.ok(namedMore);
  assert.equal(namedMore.location, "/prompts/more/p/2");

  const prefixed = firstMatch(rules, "/prompts/groups-extra/more");
  assert.ok(prefixed);
  assert.equal(prefixed.location, "/prompts/groups-extra/p/2");

  const pageOne = firstMatch(rules, "/prompts/yoga/p/1");
  assert.ok(pageOne);
  assert.equal(pageOne.location, "/prompts/yoga");
  assert.equal(getRedirectStatus(pageOne.rule), 308);

  const queryOne = firstMatch(rules, "/prompts/yoga", { page: "1" });
  assert.ok(queryOne);
  assert.equal(queryOne.location, "/prompts/yoga");

  const queryTwo = firstMatch(rules, "/prompts/yoga", { page: "2" });
  assert.ok(queryTwo);
  assert.equal(queryTwo.location, "/prompts/yoga/p/2");

  const queryTen = firstMatch(rules, "/prompts/yoga", { page: "10" });
  assert.ok(queryTen);
  assert.equal(queryTen.location, "/prompts/yoga/p/10");
});

test("old /search URLs permanently land on /prompts/search", async () => {
  const rules = await redirects();
  const bare = firstMatch(rules, "/search");
  assert.ok(bare);
  assert.equal(bare.location, "/prompts/search");
  assert.equal(getRedirectStatus(bare.rule), 308);

  const withQuery = firstMatch(rules, "/search", { q: "email" });
  assert.ok(withQuery);
  assert.equal(withQuery.location, "/prompts/search?q=email");
  assert.equal(getRedirectStatus(withQuery.rule), 308);
});
