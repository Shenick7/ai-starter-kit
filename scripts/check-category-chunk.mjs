// The category page may load a small client chunk for the UPI copy button.
// Preview samples live in lib/pack-previews.ts and must not be in that chunk.
// The cap is far below today's sample text, so adding more samples to a
// client component fails this check.
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";

const root = path.join(process.cwd(), ".next");
const cap = 32_000;
const marker = "Continuous line drawing challenge";

const manifestPath = path.join(root, "server/app/prompts/[category]/page_client-reference-manifest.js");
const text = await readFile(manifestPath, "utf8");
const manifest = readCategoryManifest(text);

function readCategoryManifest(source) {
  const page = "/prompts/[category]/page";
  const legacy = `globalThis.__RSC_MANIFEST["${page}"] = `;
  const start = source.indexOf(legacy);
  if (start >= 0) {
    const assigned = source.slice(start + legacy.length).trim().replace(/;$/, "");
    return JSON.parse(assigned);
  }
  const sandbox = { globalThis: {} };
  vm.runInNewContext(source, sandbox, { timeout: 1000 });
  const loaded = sandbox.globalThis.__RSC_MANIFEST?.[page];
  if (!loaded) throw new Error("category page client manifest is missing the page entry");
  return loaded;
}
const entry = manifest.entryJSFiles?.["[project]/app/prompts/[category]/page"];
const layout = new Set(manifest.entryJSFiles?.["[project]/app/layout"] || []);
if (!Array.isArray(entry) || entry.length === 0) {
  throw new Error("category page client manifest has no entry chunks");
}
const specific = entry.filter((rel) => !layout.has(rel));
if (specific.length === 0) {
  throw new Error("category page has no page-specific client chunk to measure");
}
for (const rel of specific) {
  const file = path.join(root, rel);
  const size = (await stat(file)).size;
  console.log(`${rel} ${size} bytes`);
  if (size > cap) {
    throw new Error(
      `category page client chunk ${rel} is ${size} bytes, over the ${cap} byte cap. Keep preview samples in lib/pack-previews.ts.`,
    );
  }
}

async function walk(dir, out = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "cache") continue;
      await walk(full, out);
    } else if (entry.name.endsWith(".js")) out.push(full);
  }
  return out;
}

const staticDir = path.join(root, "static");
for (const file of await walk(staticDir)) {
  const body = await readFile(file, "utf8");
  if (body.includes(marker)) {
    throw new Error(`preview sample text was bundled into client JS: ${path.relative(root, file)}`);
  }
}
console.log(`category client chunk ok; cap ${cap} bytes`);
