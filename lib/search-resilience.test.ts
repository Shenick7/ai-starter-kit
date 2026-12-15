import { test } from "node:test";
import assert from "node:assert/strict";
import { rejectFailedSearch, withTimeoutRetry } from "./search-resilience";

const isTimeout = (e: unknown) => e instanceof Error && e.message === "statement timeout";

test("timeout retry: first success is returned, retry never runs", async () => {
  let retries = 0;
  const result = await withTimeoutRetry(
    async () => "ok",
    async () => {
      retries += 1;
      return "retry";
    },
    isTimeout,
  );
  assert.equal(result, "ok");
  assert.equal(retries, 0);
});

test("timeout retry: statement timeout retries once and returns its result", async () => {
  let attempts = 0;
  const result = await withTimeoutRetry(
    async () => {
      attempts += 1;
      throw new Error("statement timeout");
    },
    async () => {
      attempts += 1;
      return "bitmap result";
    },
    isTimeout,
  );
  assert.equal(result, "bitmap result");
  assert.equal(attempts, 2);
});

test("timeout retry: non-timeout errors are not retried", async () => {
  let retries = 0;
  await assert.rejects(
    withTimeoutRetry(
      async () => {
        throw new Error("connection lost");
      },
      async () => {
        retries += 1;
        return "retry";
      },
      isTimeout,
    ),
    /connection lost/,
  );
  assert.equal(retries, 0);
});

test("timeout retry: a second timeout still surfaces as a timeout", async () => {
  await assert.rejects(
    withTimeoutRetry(
      async () => {
        throw new Error("statement timeout");
      },
      async () => {
        throw new Error("statement timeout");
      },
      isTimeout,
    ),
    /statement timeout/,
  );
});

test("failed search pages are rejected so they are never cached", async () => {
  await assert.rejects(
    rejectFailedSearch(Promise.resolve({ prompts: [], failed: true })),
    /timed out/,
  );
});

test("successful and empty search pages pass through unchanged", async () => {
  const hit = { prompts: [{ id: "yoga-1" }], failed: undefined };
  assert.equal(await rejectFailedSearch(Promise.resolve(hit)), hit);
  const empty: { prompts: { id: string }[]; failed?: boolean } = { prompts: [] };
  assert.equal(await rejectFailedSearch(Promise.resolve(empty)), empty);
});
