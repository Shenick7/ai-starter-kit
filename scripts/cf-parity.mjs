#!/usr/bin/env node
/**
 * Compare a local Cloudflare preview (wrangler dev) with production.
 *
 * Usage:
 *   node scripts/cf-parity.mjs
 *   LOCAL_BASE=http://127.0.0.1:8787 PROD_BASE=https://aikitstart.com node scripts/cf-parity.mjs
 *
 * Status codes for the required URL list must match. SEO tags are compared on
 * HTML pages. Content differences are reported and do not fail the check,
 * because production currently serves a hand-built snapshot that can lag main.
 */

const LOCAL_BASE = (process.env.LOCAL_BASE || "http://127.0.0.1:8787").replace(/\/$/, "");
const PROD_BASE = (process.env.PROD_BASE || "https://aikitstart.com").replace(/\/$/, "");
const UA = "aikitstart-cf-parity/1.0";

const REQUIRED_PATHS = [
  "/",
  "/prompts",
  "/prompts/yoga",
  "/prompts/business",
  "/prompts/south-indian-food",
  "/category/write",
  "/tools",
  "/learn",
  "/learn/what-is-ai",
  "/collections",
  "/about",
  "/about/shenick-jain",
  "/open-source",
  "/largest-ai-prompt-library",
  "/improve",
  "/robots.txt",
  "/sitemap.xml",
  "/sitemaps/0.xml",
  "/sitemaps/1.xml",
  "/llms.txt",
  "/opengraph-image",
  "/search",
  "/world-record",
  "/world-record/methodology",
  "/developers",
  "/advertise",
  "/pricing",
  "/packs",
  "/prompts/groups",
  "/api/health",
  "/api/mcp",
  "/api/open/categories",
  "/api/prompts/yoga/pdf",
  "/.well-known/mcp-registry-auth",
  "/4cd5dc642a436a13a6d6a43b61a726ac.txt",
];

const INFO_PATHS = ["/admin", "/go/chatgpt", "/prompts/search?q=yoga"];

function abs(base, path) {
  return `${base}${path}`;
}

async function fetchManual(url) {
  const res = await fetch(url, {
    method: "GET",
    redirect: "manual",
    headers: { "user-agent": UA, accept: "*/*" },
  });
  const buf = Buffer.from(await res.arrayBuffer());
  return { res, buf, text: buf.toString("utf8") };
}

function header(res, name) {
  return res.headers.get(name) || "";
}

function extract(html, re) {
  const m = html.match(re);
  return m ? m[1] : "";
}

function seoBits(html) {
  return {
    title: extract(html, /<title>([^<]*)<\/title>/i),
    canonical:
      extract(html, /rel=["']canonical["'][^>]*href=["']([^"']+)["']/i) ||
      extract(html, /href=["']([^"']+)["'][^>]*rel=["']canonical["']/i),
    google: extract(html, /name=["']google-site-verification["'][^>]*content=["']([^"']+)["']/i) ||
      extract(html, /content=["']([^"']+)["'][^>]*name=["']google-site-verification["']/i),
    aiproducts:
      extract(html, /name=["']aiproducts-verification["'][^>]*content=["']([^"']+)["']/i) ||
      extract(html, /content=["']([^"']+)["'][^>]*name=["']aiproducts-verification["']/i),
  };
}

function looksHtml(contentType, path) {
  return contentType.includes("text/html") || (!path.includes(".") && !path.startsWith("/api/") && !path.startsWith("/sitemaps/"));
}

async function sitemapSample(prodBase) {
  const paths = [];
  for (const file of ["/sitemaps/0.xml", "/sitemaps/1.xml"]) {
    try {
      const { text } = await fetchManual(abs(prodBase, file));
      const locs = [...text.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
      const step = Math.max(1, Math.floor(locs.length / 6));
      for (let i = 0; i < locs.length && paths.length < 12; i += step) {
        try {
          const u = new URL(locs[i]);
          paths.push(u.pathname);
        } catch {
          // skip bad loc
        }
      }
    } catch (err) {
      console.error(`Could not read production ${file}: ${err.message}`);
    }
  }
  return [...new Set(paths)];
}

function row(path, prodStatus, localStatus, notes) {
  return { path, prodStatus, localStatus, notes };
}

async function comparePath(path, required) {
  const notes = [];
  let prod;
  let local;
  try {
    prod = await fetchManual(abs(PROD_BASE, path));
  } catch (err) {
    return { required, result: row(path, "ERR", "-", `prod fetch failed: ${err.message}`), fail: required };
  }
  try {
    local = await fetchManual(abs(LOCAL_BASE, path));
  } catch (err) {
    return { required, result: row(path, String(prod.res.status), "ERR", `local fetch failed: ${err.message}`), fail: required };
  }

  const prodStatus = prod.res.status;
  const localStatus = local.res.status;
  let fail = false;
  if (prodStatus !== localStatus) {
    notes.push(`status ${prodStatus} vs ${localStatus}`);
    if (required) fail = true;
  }

  const prodLoc = header(prod.res, "location");
  const localLoc = header(local.res, "location");
  if (prodLoc || localLoc) {
    const norm = (value) => value.replace(PROD_BASE, "").replace(LOCAL_BASE, "");
    if (norm(prodLoc) !== norm(localLoc) && prodStatus === localStatus) {
      notes.push(`location ${prodLoc || "-"} vs ${localLoc || "-"}`);
    } else if (prodLoc || localLoc) {
      notes.push(`redirect ${prodLoc || "-"} | ${localLoc || "-"}`);
    }
  }

  const prodType = header(prod.res, "content-type");
  const localType = header(local.res, "content-type");
  if (path.endsWith(".pdf") || path.includes("/pdf")) {
    if (!prodType.includes("pdf")) notes.push(`prod content-type ${prodType || "-"}`);
    if (!localType.includes("pdf") && localStatus === 200) notes.push(`local content-type ${localType || "-"}`);
    if (prod.buf.subarray(0, 4).toString() !== "%PDF") notes.push("prod body is not a PDF");
    if (localStatus === 200 && local.buf.subarray(0, 4).toString() !== "%PDF") {
      notes.push("local body is not a PDF");
      if (required) fail = true;
    }
  }

  if (looksHtml(prodType, path) && prodStatus === 200 && localStatus === 200) {
    const p = seoBits(prod.text);
    const l = seoBits(local.text);
    if (p.canonical && l.canonical && p.canonical !== l.canonical) {
      notes.push(`canonical prod=${p.canonical} local=${l.canonical}`);
    }
    if (p.google && l.google && p.google !== l.google) {
      notes.push("google-site-verification differs");
      if (required) fail = true;
    }
    if (p.google && !l.google) {
      notes.push("local missing google-site-verification");
      if (required) fail = true;
    }
    if (p.aiproducts && !l.aiproducts) {
      notes.push("local missing aiproducts-verification");
      if (required) fail = true;
    }
    if (p.title && l.title && p.title !== l.title) {
      notes.push(`title differs`);
    }
    if (p.title && l.title && p.title === l.title && prod.text !== local.text) {
      notes.push("HTML body differs");
    } else if (prod.text !== local.text) {
      notes.push("HTML body differs");
    }
  } else if (prodStatus === 200 && localStatus === 200 && prod.text !== local.text) {
    notes.push("body differs");
  }

  if (path === "/robots.txt" && prodStatus === 200 && localStatus === 200) {
    const pn = prod.text.replace(/\r/g, "").trim();
    const ln = local.text.replace(/\r/g, "").trim();
    if (pn !== ln) notes.push("robots.txt text differs");
  }

  return {
    required,
    fail,
    result: row(path, String(prodStatus), String(localStatus), notes.join("; ") || "match"),
  };
}

async function localDbConfigured() {
  try {
    const { text } = await fetchManual(abs(LOCAL_BASE, "/api/health"));
    const body = JSON.parse(text);
    return body.db === "ok";
  } catch {
    return false;
  }
}

async function main() {
  const sample = await sitemapSample(PROD_BASE);
  const dbOk = await localDbConfigured();
  const required = [...REQUIRED_PATHS];
  const info = [...INFO_PATHS.filter((p) => !required.includes(p)), ...sample.filter((p) => !required.includes(p))];

  console.log(`Production: ${PROD_BASE}`);
  console.log(`Local:      ${LOCAL_BASE}`);
  console.log("");

  const rows = [];
  let failed = 0;

  for (const path of required) {
    const out = await comparePath(path, true);
    rows.push(out.result);
    if (out.fail) failed += 1;
  }
  for (const path of info) {
    const sitemapSamplePath = sample.includes(path);
    const needsDb = sitemapSamplePath && !dbOk;
    const out = await comparePath(path, sitemapSamplePath && dbOk);
    const tag = needsDb ? "sitemap sample; local DB unset" : sitemapSamplePath ? "sitemap sample" : "info";
    rows.push({ ...out.result, notes: `${out.result.notes} (${tag})` });
    if (out.fail) failed += 1;
  }

  if (!dbOk) {
    console.log("Local /api/health reports db!=ok. Sitemap URLs that live only in Postgres are listed as samples, not required.");
  }

  const pad = (s, n) => String(s).padEnd(n);
  console.log(`${pad("URL", 42)} ${pad("prod", 6)} ${pad("local", 6)} notes`);
  console.log("-".repeat(120));
  for (const r of rows) {
    console.log(`${pad(r.path, 42)} ${pad(r.prodStatus, 6)} ${pad(r.localStatus, 6)} ${r.notes}`);
  }
  console.log("");
  console.log(`Required URLs: ${required.length}; status/SEO failures: ${failed}`);
  if (failed) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
