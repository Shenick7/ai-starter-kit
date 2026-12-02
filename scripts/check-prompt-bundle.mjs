// Fails if the client JavaScript for the built site still contains the prompt
// library. Paid prompt text must not appear under .next at all, except the
// Preview samples are server-rendered from lib/pack-previews.ts and must not
// appear in client JavaScript. scripts/check-category-chunk.mjs enforces that.
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const root = path.join(process.cwd(), ".next");
const paidCanary = "Give me a simple stop-motion video idea using [clay figures or paper cut-outs]";
const maxClientBytes = 1_500_000;

async function walk(dir, out = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "cache") continue;
      await walk(full, out);
    }
    else out.push(full);
  }
  return out;
}

const files = await walk(root);
let worst = { file: "", size: 0 };
const staticHits = [];
for (const file of files) {
  const rel = path.relative(root, file);
  if (rel === "cache" || rel.startsWith(`cache${path.sep}`)) continue;
  const size = (await stat(file)).size;
  const isShipped = file.endsWith(".js") || file.endsWith(".html") || file.endsWith(".rsc");
  if (rel.startsWith(`static${path.sep}`) && size > worst.size) worst = { file: rel, size };
  if (isShipped && size > 20_000_000) throw new Error(`${rel} is ${size} bytes`);
  if (!isShipped) continue;
  if (size < paidCanary.length) continue;
  const text = await readFile(file, "utf8");
  if (text.includes(paidCanary)) {
    throw new Error(`paid prompt text leaked into ${rel}`);
  }
  if (rel.startsWith(`static${path.sep}`) && text.includes("Give me 20 simple drawing ideas for a complete beginner")) {
    staticHits.push(rel);
  }
}
if (worst.size > maxClientBytes) {
  throw new Error(`client file ${worst.file} is ${worst.size} bytes`);
}
if (staticHits.length) {
  throw new Error(`free prompt text was bundled into client JS: ${staticHits.join(", ")}`);
}
console.log(`client bundle ok; largest static file ${worst.file} ${worst.size} bytes`);
