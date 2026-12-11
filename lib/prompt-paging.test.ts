import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PROMPT_PAGE_SIZE,
  categoryPageCount,
  categoryPageOffset,
  categoryPromptHref,
  parsePromptPage,
  visiblePageCount,
} from "./prompt-paging";

test("a full category is 50 prompts per page, not one payload of 1,025", () => {
  assert.equal(PROMPT_PAGE_SIZE, 50);
  assert.equal(categoryPageCount(1025), 21);
  assert.equal(categoryPageCount(50), 1);
  assert.equal(categoryPageCount(51), 2);
  assert.equal(categoryPageCount(0), 1);
  assert.equal(categoryPageOffset(1), 0);
  assert.equal(categoryPageOffset(2), 50);
  assert.equal(categoryPageOffset(21), 1000);
});

test("page links stay on the cached category URL for page 1", () => {
  assert.equal(categoryPromptHref("yoga", 1), "/prompts/yoga");
  assert.equal(categoryPromptHref("yoga", 0), "/prompts/yoga");
  assert.equal(categoryPromptHref("yoga", 2), "/prompts/yoga/p/2");
  assert.equal(parsePromptPage(undefined), 1);
  assert.equal(parsePromptPage("2"), 2);
  assert.equal(parsePromptPage("01"), null);
  assert.equal(parsePromptPage("0"), null);
  assert.equal(parsePromptPage("foo"), null);
  assert.equal(parsePromptPage("10000"), null);
});

test("the pager does not offer empty pages when fewer rows came back", () => {
  assert.equal(visiblePageCount({ promptCount: 1025, page: 1, promptsOnPage: 25, hasNext: false }), 1);
  assert.equal(visiblePageCount({ promptCount: 1025, page: 1, promptsOnPage: 50, hasNext: true }), 21);
  assert.equal(visiblePageCount({ promptCount: 1025, page: 21, promptsOnPage: 25, hasNext: false }), 21);
});
