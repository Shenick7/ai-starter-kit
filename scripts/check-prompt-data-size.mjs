// Stops a multi-million-prompt commit from landing in git. The current library
// is tens of megabytes. 200 MB still leaves room for a few more category
// batches, and rejects a 10-million-row dump. Import those into Neon instead.
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const dir = path.join(process.cwd(), "lib/prompts-data");
const MAX_TOTAL = 200 * 1024 * 1024;
const MAX_FILE = 2 * 1024 * 1024;
const files = (await readdir(dir)).filter((name) => name.endsWith(".ts"));
let total = 0;
for (const name of files) {
  const size = (await stat(path.join(dir, name))).size;
  total += size;
  if (size > MAX_FILE) {
    throw new Error(`${name} is ${size} bytes. Do not commit large prompt files. Use npm run prompts:import. See UPLOADING.md.`);
  }
}
if (total > MAX_TOTAL) {
  throw new Error(`lib/prompts-data is ${total} bytes, over the ${MAX_TOTAL} byte cap. Import new prompts into Neon instead of committing them. See UPLOADING.md.`);
}

const roots = ["app", "components"];
const banned = /from\s+["']@\/lib\/prompts["']|from\s+["']@\/lib\/prompts-data\/|prompts-data\//;
for (const root of roots) {
  const found = await scan(path.join(process.cwd(), root));
  for (const file of found) {
    if (!file.endsWith(".ts") && !file.endsWith(".tsx")) continue;
    const text = await readFile(file, "utf8");
    if (banned.test(text)) {
      throw new Error(`${path.relative(process.cwd(), file)} imports the prompt library. Pages must use lib/prompt-store.ts so the browser does not download every prompt.`);
    }
  }
}

async function scan(folder, out = []) {
  const entries = await readdir(folder, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) await scan(full, out);
    else out.push(full);
  }
  return out;
}

console.log(`prompt data ok: ${files.length} files, ${(total / 1024 / 1024).toFixed(1)} MB (cap 200 MB)`);
