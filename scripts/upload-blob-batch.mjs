#!/usr/bin/env node
// Upload an approved JSONL batch to the private Vercel Blob store (Path B).
//
// Wraps one approved JSONL file into the envelope the blob-enqueue cron
// expects — { batch_id, agent_id, category, rows } — and PUTs it to the
// private store under ingest/<batch_id>.json. The cron reads the blob,
// validates it, and writes one ingest_queue row; the drain cron then
// ingests it through the quality floor and the uniqueness gate.
//
// Usage:
//   BLOB_READ_WRITE_TOKEN=<token> node scripts/upload-blob-batch.mjs \
//     --jsonl <approved-batch>.jsonl --category <slug> --agent-id <id> \
//     [--batch-id <uuid>]
//
// The token is read from the environment only. It is never logged, never
// printed, and never written to the repo. On success this prints ONLY
// the batch_id, category, row count, and blob pathname — never prompt
// text. It exits non-zero if the token is unset, the JSONL is missing or
// invalid, or the upload fails. It never touches the database and never
// enqueues anything itself; the cron does that.
//
// See docs/path-b-blob.md for the envelope format and the full flow.

import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

const MAX_ROWS_PER_BATCH = 5000;
const MAX_BLOB_BYTES = 10 * 1024 * 1024; // The cron refuses any blob over 10 MB.
const BLOB_UPLOAD_BASE = "https://blob.vercel-storage.com";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fail(message) {
  console.error(`upload-blob-batch: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--jsonl" || arg === "--category" || arg === "--agent-id" || arg === "--batch-id") {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) {
        fail(`missing value for ${arg}`);
      }
      args[arg.slice(2)] = value;
      i++;
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: BLOB_READ_WRITE_TOKEN=<token> node scripts/upload-blob-batch.mjs --jsonl <file.jsonl> --category <slug> --agent-id <id> [--batch-id <uuid>]",
      );
      process.exit(0);
    } else {
      fail(`unknown argument: ${arg}`);
    }
  }
  return args;
}

// Parse one JSON object per line. Blank lines are skipped. Error messages
// carry only the line number, never the line content, so no prompt text
// can leak into logs.
function parseJsonl(text) {
  const rows = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    let obj;
    try {
      obj = JSON.parse(line);
    } catch {
      fail(`invalid JSON on line ${i + 1}`);
    }
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
      fail(`line ${i + 1} is not a JSON object`);
    }
    const title = typeof obj.title === "string" ? obj.title.trim() : "";
    const body = typeof obj.body === "string" ? obj.body.trim() : "";
    if (!title || !body) {
      fail(`line ${i + 1} has no title or no body`);
    }
    const row = { title, body };
    if (obj.use_case !== undefined) {
      if (typeof obj.use_case !== "string") fail(`line ${i + 1}: use_case must be a string`);
      if (obj.use_case) row.use_case = obj.use_case;
    }
    if (obj.sub_topic !== undefined) {
      if (typeof obj.sub_topic !== "string") fail(`line ${i + 1}: sub_topic must be a string`);
      if (obj.sub_topic) row.sub_topic = obj.sub_topic;
    }
    rows.push(row);
  }
  return rows;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.jsonl) fail("--jsonl <file.jsonl> is required");
  if (!args.category) fail("--category <slug> is required");
  if (!args["agent-id"]) fail("--agent-id <id> is required");

  const category = args.category.trim();
  if (!category) fail("--category must be a non-empty slug");
  if (/\s/.test(category)) fail("--category must be a slug with no whitespace");

  const agentId = args["agent-id"].trim();
  if (!agentId) fail("--agent-id must be a non-empty string");

  const token = process.env.BLOB_READ_WRITE_TOKEN || "";
  if (!token) {
    fail("BLOB_READ_WRITE_TOKEN is not set in the environment");
  }

  let batchId;
  if (args["batch-id"]) {
    batchId = args["batch-id"].trim();
    if (!UUID_RE.test(batchId)) fail("--batch-id must be a UUID");
  } else {
    batchId = randomUUID();
  }

  let text;
  try {
    text = await readFile(args.jsonl, "utf8");
  } catch (err) {
    fail(`cannot read ${args.jsonl}: ${err.code || err.message}`);
  }

  const rows = parseJsonl(text);
  if (rows.length < 1) fail("JSONL has no rows");
  if (rows.length > MAX_ROWS_PER_BATCH) {
    fail(`${rows.length} rows (max ${MAX_ROWS_PER_BATCH})`);
  }

  const envelope = { batch_id: batchId, agent_id: agentId, category, rows };
  const body = JSON.stringify(envelope);
  if (Buffer.byteLength(body, "utf8") > MAX_BLOB_BYTES) {
    fail(`envelope is over ${MAX_BLOB_BYTES} bytes; the cron refuses blobs over 10 MB`);
  }

  const pathname = `ingest/${batchId}.json`;
  const url = `${BLOB_UPLOAD_BASE}/${pathname}`;
  let res;
  try {
    res = await fetch(url, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body,
    });
  } catch (err) {
    fail(`upload failed: ${err.message}`);
  }
  if (res.status !== 200) {
    let detail = "";
    try {
      detail = (await res.text()).slice(0, 200);
    } catch {
      detail = "";
    }
    fail(`upload failed: HTTP ${res.status}${detail ? ` — ${detail}` : ""}`);
  }

  console.log(`batch_id: ${batchId}`);
  console.log(`category: ${category}`);
  console.log(`rows: ${rows.length}`);
  console.log(`blob: ${pathname}`);
}

await main();
