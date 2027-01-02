#!/usr/bin/env node
/**
 * Reproducible Cloudflare Workers build for aikitstart.com.
 *
 * Produces a self-contained Worker + static assets bundle in .cf-dist/ from
 * a clean checkout of Shenick7/ai-starter-kit:
 *   1. Runs `npm run build` with NEXT_PUBLIC_SITE_URL=https://aikitstart.com
 *   2. Copies static files, _next/static, prerendered .html and .body outputs
 *   3. Starts local `next start` on an ephemeral port to render the remaining
 *      sitemap routes (/collections/*, /prompts/groups/*, indexed /prompts/*)
 *      plus /open-prompts/prompts-chat and /prompts/search
 *   4. Generates go-map.json and search-index.json from Neon DB
 *   5. Stamps the built CSS chunk hash and static tool slugs into worker.mjs
 *   6. Verifies bundle integrity (zero localhost:3000 leaks, required files)
 */
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { spawn, spawnSync } from "node:child_process";
import postgres from "postgres";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, ".cf-dist");
const PUB_DIR = path.join(OUT_DIR, "public");
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://aikitstart.com").replace(/\/$/, "");
const DATABASE_URL = process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED || "";

if (!DATABASE_URL) {
  console.error("ERROR: DATABASE_URL (or DATABASE_URL_UNPOOLED) must be set.");
  process.exit(1);
}

const buildEnv = {
  ...process.env,
  DATABASE_URL,
  NEXT_PUBLIC_SITE_URL: SITE_URL,
  NODE_ENV: "production",
};

function log(msg) {
  console.log(`[cf-build] ${msg}`);
}

function walk(dir, base = dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(full, base));
    else out.push(path.relative(base, full));
  }
  return out;
}

function copyFileEnsured(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDir(src, dest) {
  for (const rel of walk(src)) {
    copyFileEnsured(path.join(src, rel), path.join(dest, rel));
  }
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      srv.close(() => resolve(addr.port));
    });
  });
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { redirect: "manual" });
      if (res.status < 500) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for local Next.js server at ${url}`);
}

function extractSitemapPaths(xml) {
  const paths = [];
  const re = /<loc>([^<]+)<\/loc>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    try {
      const u = new URL(m[1].trim());
      paths.push(u.pathname.replace(/\/+$/, "") || "/");
    } catch {}
  }
  return paths;
}

function pathToHtmlFile(routePath) {
  if (routePath === "/") return path.join(PUB_DIR, "index.html");
  return path.join(PUB_DIR, routePath.replace(/^\//, "") + ".html");
}

async function renderDynamicRoutes(routes) {
  if (routes.length === 0) return;
  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  log(`Starting local next start on port ${port} to render ${routes.length} routes...`);

  const nextBin = path.join(ROOT, "node_modules", ".bin", "next");
  const child = spawn(nextBin, ["start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: ROOT,
    env: buildEnv,
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stderrBuf = "";
  child.stderr.on("data", (d) => { stderrBuf += d.toString(); });

  try {
    await waitForServer(`${baseUrl}/robots.txt`);
    const CONCURRENCY = 8;
    let idx = 0;
    let rendered = 0;
    const failures = [];

    async function worker() {
      while (idx < routes.length) {
        const route = routes[idx++];
        try {
          const res = await fetch(`${baseUrl}${route}`, {
            headers: { "user-agent": "aikitstart-cf-build/1.0" },
            redirect: "manual",
          });
          if (res.status !== 200) {
            failures.push(`${route} -> HTTP ${res.status}`);
            continue;
          }
          const html = await res.text();
          if (!html || html.length < 500 || !html.includes("</html>")) {
            failures.push(`${route} -> invalid HTML (len=${html.length})`);
            continue;
          }
          const dest = pathToHtmlFile(route);
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.writeFileSync(dest, html, "utf8");
          rendered++;
          if (rendered % 50 === 0 || rendered === routes.length) {
            log(`  rendered ${rendered}/${routes.length}`);
          }
        } catch (err) {
          failures.push(`${route} -> ${err.message}`);
        }
      }
    }

    await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
    // Capture /api/open/categories static JSON asset used by worker.mjs
    try {
      const ocRes = await fetch(`${baseUrl}/api/open/categories`, {
        headers: { "user-agent": "aikitstart-cf-build/1.0" },
      });
      if (ocRes.status !== 200) {
        failures.push(`/api/open/categories -> HTTP ${ocRes.status}`);
      } else {
        const ocBody = await ocRes.text();
        JSON.parse(ocBody);
        const ocDest = path.join(PUB_DIR, "api", "open", "categories");
        fs.mkdirSync(path.dirname(ocDest), { recursive: true });
        fs.writeFileSync(ocDest, ocBody, "utf8");
        log(`  captured /api/open/categories (${ocBody.length} bytes)`);
      }
    } catch (err) {
      failures.push(`/api/open/categories -> ${err.message}`);
    }

    if (failures.length > 0) {
      throw new Error(`Failed to render ${failures.length} routes:\n  ${failures.slice(0, 20).join("\n  ")}`);
    }
  } finally {
    child.kill("SIGTERM");
    await new Promise((r) => setTimeout(r, 300));
    if (!child.killed) child.kill("SIGKILL");
    if (stderrBuf.trim()) {
      const lines = stderrBuf.trim().split("\n").slice(-10);
      log(`next start stderr (last ${lines.length} lines):\n  ${lines.join("\n  ")}`);
    }
  }
}

async function generateDbJsonAssets() {
  log("Generating go-map.json and search-index.json from Neon DB...");
  const sql = postgres(DATABASE_URL, { max: 2, ssl: "require", idle_timeout: 5 });
  try {
    const entries = await sql`
      select slug, affiliate_url, url
      from entries
      where status = 'published'
      order by slug asc
    `;
    const goMap = {};
    for (const row of entries) {
      const target = (row.affiliate_url || row.url || "").trim();
      if (row.slug && /^https?:\/\//i.test(target)) {
        goMap[String(row.slug).toLowerCase()] = target;
      }
    }
    fs.writeFileSync(path.join(PUB_DIR, "go-map.json"), JSON.stringify(goMap), "utf8");
    log(`  go-map.json: ${Object.keys(goMap).length} slugs`);

    // Compact fallback search index (used only if live DB search fails)
    const cats = await sql`
      select slug, name
      from prompt_categories
      where hidden_at is null and prompt_count > 0 and parent_slug is not null
      order by prompt_count desc, slug asc
      limit 500
    `;
    const prompts = await sql`
      select p.title, p.category
      from prompts p
      join prompt_categories c on c.slug = p.category
      where c.hidden_at is null and not p.retired
      order by c.prompt_count desc, p.id asc
      limit 4800
    `;
    const searchIndex = {
      categories: cats.map((c) => [c.slug, c.name]),
      prompts: prompts.map((p) => [p.title, p.category]),
    };
    fs.writeFileSync(path.join(PUB_DIR, "search-index.json"), JSON.stringify(searchIndex), "utf8");
    log(`  search-index.json: ${searchIndex.categories.length} categories, ${searchIndex.prompts.length} prompts`);
  } finally {
    await sql.end({ timeout: 3 });
  }
}

async function main() {
  const skipNextBuild = process.argv.includes("--skip-next-build");
  if (!skipNextBuild) {
    log(`Running npm run build (NEXT_PUBLIC_SITE_URL=${SITE_URL})...`);
    const res = spawnSync("npm", ["run", "build"], {
      cwd: ROOT,
      env: buildEnv,
      stdio: "inherit",
    });
    if (res.status !== 0) process.exit(res.status || 1);
  } else {
    log("Skipping npm run build (--skip-next-build)");
  }

  log("Assembling .cf-dist/...");
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(PUB_DIR, { recursive: true });

  // 1. Copy repo public/ + cloudflare/_headers & _routes.json
  copyDir(path.join(ROOT, "public"), PUB_DIR);
  copyFileEnsured(path.join(ROOT, "cloudflare", "_headers"), path.join(PUB_DIR, "_headers"));
  copyFileEnsured(path.join(ROOT, "cloudflare", "_routes.json"), path.join(PUB_DIR, "_routes.json"));
  copyFileEnsured(path.join(ROOT, "cloudflare", "wrangler.jsonc"), path.join(OUT_DIR, "wrangler.jsonc"));

  // 2. Copy .next/static -> .cf-dist/public/_next/static
  copyDir(path.join(ROOT, ".next", "static"), path.join(PUB_DIR, "_next", "static"));

  // 3. Copy prerendered .html and .body files from .next/server/app
  const nextAppDir = path.join(ROOT, ".next", "server", "app");
  let htmlCount = 0;
  let bodyCount = 0;
  for (const rel of walk(nextAppDir)) {
    const src = path.join(nextAppDir, rel);
    if (rel.endsWith(".html")) {
      if (rel === "_global-error.html") continue;
      const destRel = rel === "_not-found.html" ? "404.html" : rel;
      copyFileEnsured(src, path.join(PUB_DIR, destRel));
      htmlCount++;
    } else if (rel.endsWith(".body")) {
      let destRel = rel.slice(0, -".body".length);
      if (/^sitemaps\/\d+$/.test(destRel)) destRel += ".xml";
      copyFileEnsured(src, path.join(PUB_DIR, destRel));
      // Mirror gift/download/<slug> as .html too for parity with live
      if (destRel.startsWith("gift/download/") && !destRel.endsWith(".html")) {
        copyFileEnsured(src, path.join(PUB_DIR, destRel + ".html"));
      }
      bodyCount++;
    }
  }
  log(`  copied ${htmlCount} prerendered HTML files and ${bodyCount} route bodies`);

  // 4. Collect all sitemap routes + extra dynamic routes not yet rendered
  const toRender = new Set();
  for (const sm of ["sitemaps/0.xml", "sitemaps/1.xml"]) {
    const smPath = path.join(PUB_DIR, sm);
    if (fs.existsSync(smPath)) {
      for (const route of extractSitemapPaths(fs.readFileSync(smPath, "utf8"))) {
        if (!fs.existsSync(pathToHtmlFile(route))) toRender.add(route);
      }
    }
  }
  for (const extra of ["/open-prompts/prompts-chat", "/prompts/search"]) {
    if (!fs.existsSync(pathToHtmlFile(extra))) toRender.add(extra);
  }

  await renderDynamicRoutes([...toRender].sort());

  // 5. Generate go-map.json and search-index.json
  await generateDbJsonAssets();

  // 6. Stamp worker.mjs with fresh CSS chunk hash and built tool slugs
  const cssFiles = walk(path.join(PUB_DIR, "_next", "static", "chunks")).filter((f) => f.endsWith(".css"));
  if (cssFiles.length === 0) throw new Error("No CSS chunk found in .cf-dist/public/_next/static/chunks/");
  const primaryCss = "/_next/static/chunks/" + cssFiles[0];

  const toolSlugs = fs
    .readdirSync(path.join(PUB_DIR, "tools"))
    .filter((f) => f.endsWith(".html"))
    .map((f) => f.slice(0, -".html".length))
    .sort();

  let workerOut = fs.readFileSync(path.join(ROOT, "cloudflare", "worker.mjs"), "utf8");
  const cssRe = /const CATEGORY_CSS = "[^"]+";/;
  const toolsRe = /^const DYN_STATIC_TOOL_SLUGS = new Set\(\[.*\]\);$/m;
  if (!cssRe.test(workerOut)) throw new Error("Could not find CATEGORY_CSS in cloudflare/worker.mjs");
  if (!toolsRe.test(workerOut)) throw new Error("Could not find DYN_STATIC_TOOL_SLUGS in cloudflare/worker.mjs");

  workerOut = workerOut.replace(cssRe, `const CATEGORY_CSS = ${JSON.stringify(primaryCss)};`);
  workerOut = workerOut.replace(toolsRe, `const DYN_STATIC_TOOL_SLUGS = new Set(${JSON.stringify(toolSlugs)});`);
  fs.writeFileSync(path.join(OUT_DIR, "worker.mjs"), workerOut, "utf8");
  log(`  stamped worker.mjs: CATEGORY_CSS=${primaryCss}, DYN_STATIC_TOOL_SLUGS=${toolSlugs.length} tools`);

  // 7. Bundle integrity checks
  const required = [
    "index.html",
    "404.html",
    "tool-finder.html",
    "tools.html",
    "prompts.html",
    "sitemap.xml",
    "sitemaps/0.xml",
    "sitemaps/1.xml",
    "robots.txt",
    "llms.txt",
    "go-map.json",
    "search-index.json",
    "api/open/categories",
    "_headers",
    "_routes.json",
  ];
  for (const r of required) {
    if (!fs.existsSync(path.join(PUB_DIR, r))) {
      throw new Error(`Missing required output file: .cf-dist/public/${r}`);
    }
  }

  let localhostLeaks = 0;
  for (const rel of walk(PUB_DIR)) {
    if (!/\.(html|xml|txt)$/.test(rel)) continue;
    const text = fs.readFileSync(path.join(PUB_DIR, rel), "utf8");
    if (text.includes("localhost:3000")) {
      console.error(`LEAK: localhost:3000 found in .cf-dist/public/${rel}`);
      localhostLeaks++;
    }
  }
  if (localhostLeaks > 0) {
    throw new Error(`Found localhost:3000 in ${localhostLeaks} output files.`);
  }

  const totalFiles = walk(PUB_DIR).length;
  log(`SUCCESS: .cf-dist/ ready (${totalFiles} static asset files, 0 localhost leaks).`);
}

main().catch((err) => {
  console.error("[cf-build] FAILED:", err);
  process.exit(1);
});
