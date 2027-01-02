// aikitstart.com Cloudflare Worker — full dynamic features backed by Neon HTTP SQL + Resend.
// Static assets remain served from env.ASSETS. Rollback backup: /workspace/cloudflare-fallback/aikitstart-rollback/

const PERMANENT = 308;
const OWNER_EMAIL = "jainshenick@gmail.com";
const DEFAULT_NOTIFY_FROM = "AI Starter Kit <hello@aikitstart.com>";
const DEFAULT_RESEND_SEGMENT_ID = "415ec6e3-f8c5-458c-958f-dce5e18da585";
const TURNSTILE_SITE_KEY = "0x4AAAAAAF_-aAgsU8AY-1Fx";
const SITE_URL = "https://aikitstart.com";
const COMPLETE_PROMPT_COUNT = 1025;
const COMPLETE_FREE_COUNT = 25;

const TOOL_CATEGORY_SLUGS = new Set([
  "write", "slides", "images", "study", "research", "meetings", "video", "code", "automate",
]);

const EXACT = new Map([
  ["/world-record", "/largest-ai-prompt-library"],
  ["/world-record/methodology", "/largest-ai-prompt-library/methodology"],
  ["/prompts/groups", "/prompts"],
  ["/developers", "/open-source"],
  ["/advertise", "/sponsor"],
  ["/pricing", "/prompts"],
  ["/checkout", "/prompts"],
  ["/pack-checkout", "/prompts"],
  ["/packs", "/prompts"],
]);

const DISPOSABLE = new Set(`mailinator.com guerrillamail.com guerrillamail.net guerrillamail.org sharklasers.com grr.la 10minutemail.com 10minutemail.net
tempmail.com temp-mail.org temp-mail.io tempmail.net tempmailo.com tempr.email throwawaymail.com yopmail.com yopmail.net yopmail.fr getnada.com nada.email
trashmail.com trashmail.net trashmail.de mailnesia.com maildrop.cc dispostable.com fakeinbox.com mintemail.com mytemp.email emailondeck.com mohmal.com
spamgourmet.com mailcatch.com moakt.com tmail.ws tmpmail.org tmpmail.net burnermail.io discard.email spambox.us mailpoof.com inboxkitten.com
33mail.com anonaddy.me getairmail.com harakirimail.com mail.tm emailfake.com fakemail.net armyspy.com cuvox.de dayrep.com einrot.com fleckens.hu
gustr.com jourrapide.com rhyta.com superrito.com teleworm.us mailforspam.com tempinbox.com spam4.me byom.de luxusmail.org minuteinbox.com
emailtemporanea.net crazymailing.com 1secmail.com 1secmail.net 1secmail.org esiix.com wwjmp.com xojxe.com yoggm.com kzccv.com qiott.com
mailsac.com mvrht.net bccto.me chacuo.net linshiyouxiang.net 20minutemail.com mailtemp.info tempail.com dropmail.me emltmp.com spymail.one`.split(/\s+/));

const COMMON_DOMAINS = new Set([
  "gmail.com","googlemail.com","yahoo.com","yahoo.co.in","outlook.com","hotmail.com","live.com",
  "icloud.com","me.com","proton.me","protonmail.com","rediffmail.com","zoho.com","aol.com",
]);
const BLOCKED_EXACT = new Set([
  "example.com","example.org","example.net","test.com","test.org","test.in","localhost","invalid",
  "email.com","domain.com","abc.com","xyz.com","asdf.com",
]);
const JUNK_LOCAL = /^(test|testing|tester|asdf+|qwer(ty)?|abc|abcd|aaa+|xxx+|fake|spam|null|none|noreply|no-reply|admin|user|demo|sample|foo|bar|foobar|a|aa|123+|1234+)(\d*)$/i;

const FILLER = new Set([
  "a","an","and","the","to","of","in","for","my","me","on","with","or","is","it","at","by",
  "ai","prompt","prompts","chatgpt","chat","gpt","best","top",
]);
const UNINFLECTED = new Set([
  "series","species","christmas","diabetes","maths","clothes","basis","tennis","news","buses","gases","canvas",
]);
const TOO_COMMON = new Set(["note"]);

const SPONSOR_DEFAULT_PRICE_INR = { featured: 1800, bar: 1400, newsletter: 850 };

function redirect(url, to, status = PERMANENT) {
  return Response.redirect(new URL(to, url).toString(), status);
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extraHeaders,
    },
  });
}

function clean(v, max = 500) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function isHttpUrl(v) {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function slugify(s, max = 60) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, max);
}

// --- Neon HTTP SQL ---
function neonEndpoint(dbUrl) {
  const u = new URL(dbUrl);
  return `https://${u.hostname}/sql`;
}

async function sqlQuery(env, query, params = [], timeoutMs = 8000) {
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL not configured");
  const r = await fetch(neonEndpoint(env.DATABASE_URL), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Neon-Connection-String": env.DATABASE_URL,
    },
    body: JSON.stringify({ query, params }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await r.text();
  if (!r.ok) {
    let parsed;
    try { parsed = JSON.parse(text); } catch {}
    const err = new Error(parsed?.message || `Neon SQL HTTP ${r.status}: ${text.slice(0, 200)}`);
    err.code = parsed?.code;
    throw err;
  }
  const j = JSON.parse(text);
  return j.rows || [];
}

async function sqlTx(env, queries, timeoutMs = 8000) {
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL not configured");
  const r = await fetch(neonEndpoint(env.DATABASE_URL), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Neon-Connection-String": env.DATABASE_URL,
    },
    body: JSON.stringify({ queries }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await r.text();
  if (!r.ok) {
    let parsed;
    try { parsed = JSON.parse(text); } catch {}
    const err = new Error(parsed?.message || `Neon SQL TX HTTP ${r.status}: ${text.slice(0, 200)}`);
    err.code = parsed?.code;
    throw err;
  }
  const j = JSON.parse(text);
  return j.results || [];
}

async function logError(env, location, e) {
  if (!env.DATABASE_URL) return;
  try {
    const msg = String(e?.message || e || "unknown").slice(0, 1000);
    await sqlQuery(env, "insert into errors (location, message) values ($1, $2)", [String(location).slice(0, 80), msg], 3000);
  } catch {}
}

// --- Security & Validation ---
async function ipHash(req, env) {
  const ip = req.headers.get("cf-connecting-ip")
    || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim()
    || "unknown";
  const salt = env.IP_HASH_SALT || "aikitstart-cf-fallback-salt-v1";
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + salt));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

function timingSafeStrEq(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function isAdmin(req, env) {
  const token = env.ADMIN_TOKEN || "";
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  return timingSafeStrEq(token, got);
}

function adminGuard(req, env) {
  if (!isAdmin(req, env)) return json({ error: "unauthorized" }, 401);
  if (!env.DATABASE_URL) return json({ error: "database not configured" }, 503);
  return null;
}

const ALLOWED_RL_TABLES = new Set(["submissions", "signups", "sponsor_inquiries", "messages", "category_requests"]);
async function tooMany(env, table, ip, max = 5) {
  if (!ALLOWED_RL_TABLES.has(table)) return false;
  const rows = await sqlQuery(
    env,
    `select count(*)::int as n from ${table} where ip_hash = $1 and created_at > now() - interval '1 hour'`,
    [ip],
    4000,
  );
  return Number(rows[0]?.n || 0) >= max;
}

async function verifyTurnstile(req, env, token) {
  if (typeof token !== "string" || !token.trim()) {
    return { ok: false, reason: "Please complete the human check and try again." };
  }
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    // Token presence is enforced; cryptographic siteverify activates once TURNSTILE_SECRET_KEY is configured.
    console.warn("turnstile: TURNSTILE_SECRET_KEY is not set; accepting a present token without siteverify");
    return { ok: true, skipped: true };
  }
  try {
    const ip = req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    const body = new URLSearchParams({ secret, response: token.trim() });
    if (ip) body.set("remoteip", ip);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const j = await r.json().catch(() => ({}));
    if (j.success) return { ok: true, skipped: false };
    return { ok: false, reason: "Please complete the human check and try again." };
  } catch {
    return { ok: false, reason: "The human check could not be verified. Please try again." };
  }
}

async function checkEmail(raw) {
  const email = String(raw || "").trim().toLowerCase();
  if (email.length > 254 || !/^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(email)) {
    return { ok: false, reason: "Please enter a valid email address." };
  }
  const [local, domain] = email.split("@");
  if (local.includes("+test") || JUNK_LOCAL.test(local)) {
    return { ok: false, reason: "Please use your real email address." };
  }
  if (
    BLOCKED_EXACT.has(domain) || domain.endsWith(".test") || domain.endsWith(".example") ||
    domain.endsWith(".invalid") || domain.endsWith(".local")
  ) {
    return { ok: false, reason: "Please use your real email address." };
  }
  if (DISPOSABLE.has(domain) || [...DISPOSABLE].some(d => domain.endsWith("." + d))) {
    return { ok: false, reason: "Disposable email addresses aren't accepted." };
  }
  if (COMMON_DOMAINS.has(domain)) return { ok: true, email };
  try {
    const mxR = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`, {
      headers: { accept: "application/dns-json" },
      signal: AbortSignal.timeout(2500),
    });
    if (mxR.ok) {
      const mx = await mxR.json();
      if (mx.Status === 3) return { ok: false, reason: "That email domain doesn't exist." };
      const answers = Array.isArray(mx.Answer) ? mx.Answer.filter(a => a.type === 15) : [];
      if (answers.length === 0) {
        const aR = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=A`, {
          headers: { accept: "application/dns-json" },
          signal: AbortSignal.timeout(2500),
        });
        if (aR.ok) {
          const a = await aR.json();
          const aAns = Array.isArray(a.Answer) ? a.Answer.filter(x => x.type === 1) : [];
          if (aAns.length === 0) return { ok: false, reason: "That email domain can't receive mail." };
        }
      } else if (answers.every(a => /^0\s*\.$/.test(String(a.data || "").trim()))) {
        return { ok: false, reason: "That email domain can't receive mail." };
      }
    }
  } catch {
    // Transient DNS/timeout errors: allow
  }
  return { ok: true, email };
}

async function sendOwnerEmail(env, subject, text, replyTo) {
  const key = env.RESEND_API_KEY;
  if (!key) {
    await logError(env, "contact_email", "RESEND_API_KEY not set");
    return "Couldn't send just now. Please email me directly.";
  }
  const from = env.NOTIFY_FROM || DEFAULT_NOTIFY_FROM;
  const payload = { from, to: [OWNER_EMAIL], subject, text };
  if (replyTo) payload.reply_to = [replyTo];
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!r.ok) {
    const body = await r.text().catch(() => "");
    await logError(env, "contact_email", `${r.status} ${body.slice(0, 300)}`);
    return "Couldn't send just now. Please email me directly.";
  }
  return null;
}

// --- Search Logic (mirrors lib/search-query.ts & lib/prompt-db.ts) ---
function searchQueryForDb(query) {
  const original = String(query || "").trim();
  const tokens = original.toLowerCase().match(/[a-z0-9]+/g) || [];
  if (!tokens.some(t => FILLER.has(t))) return original;
  const words = tokens.filter(w => w.length >= 2 && !FILLER.has(w));
  if (words.length === 0 || words.every(w => w === "free")) return original;
  return words.slice(0, 8).join(" ");
}

function searchTermForms(word) {
  const forms = [word];
  if (FILLER.has(word) || UNINFLECTED.has(word) || !/^[a-z]+$/.test(word)) return forms;
  const add = (v, min) => {
    if (v.length >= min && !forms.includes(v) && !FILLER.has(v) && !TOO_COMMON.has(v) && forms.length < 2) forms.push(v);
  };
  if (word.length >= 5 && /[^aeiou]ies$/.test(word)) { add(word.slice(0, -3) + "y", 3); return forms; }
  if (word.length >= 5 && /(?:ss|sh|ch|x|z)es$/.test(word)) { add(word.slice(0, -2), 3); return forms; }
  if (word.length >= 5 && word.endsWith("s") && !/(?:ss|ous|us|sis|xis|ics)$/.test(word)) { add(word.slice(0, -1), 3); return forms; }
  if (word.length >= 4 && /[^aeiou]y$/.test(word)) { add(word.slice(0, -1) + "ies", 5); }
  return forms;
}

function toPrefixTsquery(q) {
  const parts = String(q || "").toLowerCase().match(/[a-z0-9]+/g);
  if (!parts?.length) return null;
  return parts.slice(0, 8).map(p => `${p}:*`).join(" & ");
}

function exactLexemeTsquery(q) {
  const parts = String(q || "").toLowerCase().match(/[a-z0-9]+/g);
  if (!parts?.length) return null;
  const terms = parts.slice(0, 8);
  const allowShort = terms.length === 1;
  let any = false;
  const rendered = terms.map(part => {
    if (!/^[a-z]+$/.test(part)) return `${part}:*`;
    const alt = searchTermForms(part)[1];
    if (!alt || (!allowShort && alt.length < 5)) return `${part}:*`;
    any = true;
    return `(${part}:* | ${alt})`;
  });
  return any ? rendered.join(" & ") : null;
}

function likeContains(q) {
  return "%" + String(q || "").replace(/[\%_]/g, ch => "\\" + ch) + "%";
}

const FENCED_PROMPTS_SQL = `
  with matches as materialized (
    select id, category from prompts
    where not retired and search_vector @@ to_tsquery('simple', $1)
    limit 500
  )
  select id, public_id, category, title, body, use_case from prompts
  where id in (
    select id from matches
    where category in (
      select slug from prompt_categories
      where parent_slug is not null and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT} and hidden_at is null
    )
    order by id asc
    limit $2
  )
  order by id asc
`;

const WALK_PROMPTS_SQL = `
  select id, public_id, category, title, body, use_case from prompts
  where not retired
    and category in (
      select slug from prompt_categories
      where parent_slug is not null and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT} and hidden_at is null
    )
    and search_vector @@ to_tsquery('simple', $1)
  order by id asc
  limit $2
`;

const SEARCH_CATS_SQL = `
  select c.slug, c.name, c.emoji, c.blurb, c.caption,
    c.prompt_count as "promptCount", c.free_count as "freeCount",
    c.parent_slug as "groupSlug", coalesce(g.name, '') as "groupName"
  from prompt_categories c
  left join prompt_categories g on g.slug = c.parent_slug
  where c.parent_slug is not null
    and c.prompt_count >= ${COMPLETE_PROMPT_COUNT} and c.free_count >= ${COMPLETE_FREE_COUNT}
    and c.hidden_at is null
    and (
      c.search_vector @@ to_tsquery('simple', $1)
      or c.name ilike $2 escape '\\'
    )
  order by c.name
  limit 12
`;

async function runTimedSql(env, sqlStr, params, stmtMs) {
  const results = await sqlTx(env, [
    { query: `set local statement_timeout = '${stmtMs}ms'`, params: [] },
    { query: sqlStr, params },
  ], stmtMs + 2000);
  return results[1]?.rows || [];
}

async function dbSearchPromptsAndCats(env, rawQuery, limit = 50) {
  const q = String(rawQuery || "").trim().slice(0, 80);
  if (q.length < 2) return { categories: [], prompts: [], source: "database" };
  const dbq = searchQueryForDb(q);
  const ts = toPrefixTsquery(dbq);
  if (!ts) return { categories: [], prompts: [], source: "database" };

  const catPromise = runTimedSql(env, SEARCH_CATS_SQL, [ts, likeContains(dbq)], 3000).catch(() => []);

  let prompts = [];
  try {
    prompts = await runTimedSql(env, FENCED_PROMPTS_SQL, [ts, limit], 4000);
  } catch {
    prompts = await runTimedSql(env, WALK_PROMPTS_SQL, [ts, limit], 4000);
  }

  if (prompts.length < limit) {
    const alt = exactLexemeTsquery(dbq);
    if (alt) {
      try {
        const extra = await runTimedSql(env, FENCED_PROMPTS_SQL, [alt, limit], 2500);
        const seen = new Set(prompts.map(p => String(p.id)));
        for (const row of extra) {
          if (!seen.has(String(row.id))) {
            seen.add(String(row.id));
            prompts.push(row);
            if (prompts.length >= limit) break;
          }
        }
      } catch {}
    }
  }

  const categories = await catPromise;
  return { categories, prompts: prompts.slice(0, limit), source: "database" };
}

let indexPromise;
async function loadIndex(env, url) {
  if (!indexPromise) {
    indexPromise = env.ASSETS.fetch(new Request(new URL("/search-index.json", url))).then(r => r.json());
  }
  return indexPromise;
}

async function staticFallbackSearch(term, env, url, limit = 50) {
  const index = await loadIndex(env, url);
  const words = term.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1).slice(0, 6);
  const categories = [];
  for (const [slug, name] of index.categories || []) {
    const hay = (slug.replace(/-/g, " ") + " " + name).toLowerCase();
    if (words.length && words.every(w => hay.includes(w))) {
      categories.push({ slug, name, promptCount: COMPLETE_PROMPT_COUNT, groupSlug: "", groupName: "", blurb: "" });
    }
    if (categories.length >= 12) break;
  }
  const prompts = [];
  for (const [title, category] of index.prompts || []) {
    const hay = (title + " " + category.replace(/-/g, " ")).toLowerCase();
    if (words.length && words.every(w => hay.includes(w))) {
      prompts.push({ id: "", public_id: "", title, body: "", category });
    }
    if (prompts.length >= limit) break;
  }
  return { categories, prompts, source: "static-fallback" };
}

// --- API Route Handlers ---
async function handleSubscribe(req, env) {
  const j = await req.json().catch(() => ({}));
  if (clean(j.website)) return json({ ok: true, message: "You're in!" });
  const ts = await verifyTurnstile(req, env, j["cf-turnstile-response"]);
  if (!ts.ok) return json({ error: ts.reason }, 400);
  const chk = await checkEmail(clean(j.email, 254));
  if (!chk.ok) return json({ error: chk.reason }, 400);
  if (!env.DATABASE_URL) return json({ error: "Signups open very soon. Please try again later." }, 503);
  try {
    const ip = await ipHash(req, env);
    if (await tooMany(env, "signups", ip, 5)) return json({ error: "Too many attempts. Try again in an hour." }, 429);
    const rows = await sqlQuery(
      env,
      "insert into signups (email, source, ip_hash) values ($1, $2, $3) on conflict (email) do nothing returning id",
      [chk.email, clean(j.source, 60) || "site", ip],
    );
    if (rows.length === 0) return json({ ok: true, message: "You're already subscribed. See you in the next issue!" });
    const key = env.RESEND_API_KEY;
    const seg = env.RESEND_SEGMENT_ID || DEFAULT_RESEND_SEGMENT_ID;
    if (key && seg) {
      const r = await fetch("https://api.resend.com/contacts", {
        method: "POST",
        headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
        body: JSON.stringify({ email: chk.email, unsubscribed: false, segments: [{ id: seg }] }),
      });
      const body = await r.json().catch(() => ({}));
      if (r.ok && body.id) {
        await sqlQuery(env, "update signups set resend_contact_id = $1 where id = $2", [body.id, rows[0].id]);
      } else {
        await logError(env, "resend_contact", `${r.status} ${JSON.stringify(body).slice(0, 300)}`);
      }
    }
    return json({ ok: true, message: "You're in! Look out for the next issue." });
  } catch (e) {
    await logError(env, "subscribe", e);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}

async function handleContact(req, env) {
  const j = await req.json().catch(() => ({}));
  if (clean(j.website)) return json({ ok: true, message: "Thanks! Your message is on its way. I'll reply by email." });
  const ts = await verifyTurnstile(req, env, j["cf-turnstile-response"]);
  if (!ts.ok) return json({ error: ts.reason }, 400);
  const name = typeof j.name === "string" ? j.name.trim() : "";
  const message = typeof j.message === "string" ? j.message.trim() : "";
  if (!name || name.length > 100) return json({ error: "Please add your name (100 characters or fewer)." }, 400);
  if (message.length < 5 || message.length > 5000) return json({ error: "Please write a message between 5 and 5000 characters." }, 400);
  const chk = await checkEmail(clean(j.email, 254));
  if (!chk.ok) return json({ error: chk.reason }, 400);
  try {
    const ip = await ipHash(req, env);
    if (env.DATABASE_URL) {
      if (await tooMany(env, "messages", ip, 5)) return json({ error: "Too many messages. Try again in an hour." }, 429);
      await sqlQuery(env, "insert into messages (name, email, message, ip_hash) values ($1, $2, $3, $4)", [name, chk.email, message, ip]);
    }
    const err = await sendOwnerEmail(
      env,
      `New message on AI Starter Kit from ${name.replace(/[\r\n]+/g, " ")}`,
      `Name: ${name}\nEmail: ${chk.email}\n\n${message}`,
      chk.email,
    );
    if (err) return json({ error: err }, 503);
    return json({ ok: true, message: "Thanks! Your message is on its way. I'll reply by email." });
  } catch (e) {
    await logError(env, "contact", e);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}

async function handleSubmit(req, env) {
  const j = await req.json().catch(() => ({}));
  if (clean(j.website)) return json({ ok: true });
  const ts = await verifyTurnstile(req, env, j["cf-turnstile-response"]);
  if (!ts.ok) return json({ error: ts.reason }, 400);
  const name = clean(j.name, 80);
  const url = clean(j.url, 300);
  const category = clean(j.category, 40);
  const tagline = clean(j.tagline, 160);
  const free = clean(j.free_plan, 600);
  if (!name || !isHttpUrl(url) || !tagline) {
    return json({ error: "Please fill in the name, a valid https:// link and a one-line description." }, 400);
  }
  if (!TOOL_CATEGORY_SLUGS.has(category)) return json({ error: "Please choose a task." }, 400);
  const chk = await checkEmail(clean(j.email, 254));
  if (!chk.ok) return json({ error: chk.reason }, 400);
  if (!env.DATABASE_URL) return json({ error: "Submissions open very soon." }, 503);
  try {
    const ip = await ipHash(req, env);
    if (await tooMany(env, "submissions", ip, 5)) return json({ error: "Too many submissions. Try again later." }, 429);
    await sqlQuery(
      env,
      "insert into submissions (name, url, category, tagline, free_plan, submitter_email, ip_hash) values ($1, $2, $3, $4, $5, $6, $7)",
      [name, url, category, tagline, free, chk.email, ip],
    );
    return json({ ok: true, message: "Thanks! Your tool is in the review queue. We check every submission by hand." });
  } catch (e) {
    await logError(env, "submit", e);
    return json({ error: "Something went wrong." }, 500);
  }
}

async function handleSubmitPrompt(req, env) {
  const OK = "Thanks! Your prompt is in the review queue. We'll email you if it goes live.";
  const j = await req.json().catch(() => ({}));
  if (clean(j.website)) return json({ ok: true, message: OK });
  const ts = await verifyTurnstile(req, env, j["cf-turnstile-response"]);
  if (!ts.ok) return json({ error: ts.reason }, 400);
  const title = clean(j.title, 120);
  const text = typeof j.text === "string" ? j.text.trim() : "";
  const useCase = clean(j.useCase, 200);
  const name = clean(j.name, 100);
  if (!title || title.length > 120) return json({ error: "Please add a title (120 characters or fewer)." }, 400);
  if (text.length < 40 || text.length > 4000) return json({ error: "Please paste a prompt between 40 and 4000 characters." }, 400);
  if (useCase.length > 200) return json({ error: "Please keep the use case to 200 characters." }, 400);
  if (!name || name.length > 100) return json({ error: "Please add the name to credit (100 characters or fewer)." }, 400);
  if (j.agree !== "yes") return json({ error: "Please tick the box to confirm the prompt is yours to share under CC BY 4.0." }, 400);
  const chk = await checkEmail(clean(j.email, 254));
  if (!chk.ok) return json({ error: chk.reason }, 400);
  const head = [
    "[Prompt submission]",
    `Title: ${title}`,
    ...(useCase ? [`Use case: ${useCase}`] : []),
    `Credit as: ${name}`,
    "Agreed: wrote it or may share it; publish under CC BY 4.0 with credit",
  ];
  const body = `${head.join("\n")}\n\n${text}`;
  try {
    const ip = await ipHash(req, env);
    if (env.DATABASE_URL) {
      if (await tooMany(env, "messages", ip, 5)) return json({ error: "Too many submissions. Try again in an hour." }, 429);
      await sqlQuery(env, "insert into messages (name, email, message, ip_hash) values ($1, $2, $3, $4)", [name, chk.email, body, ip]);
    }
    await sendOwnerEmail(env, `New prompt submission: ${title.replace(/[\r\n]+/g, " ")}`, `${body}\n\nFrom: ${name} <${chk.email}>`, chk.email);
    return json({ ok: true, message: OK });
  } catch (e) {
    await logError(env, "submit_prompt", e);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}

async function handleInquiry(req, env) {
  const j = await req.json().catch(() => ({}));
  if (clean(j.website)) return json({ ok: true });
  const ts = await verifyTurnstile(req, env, j["cf-turnstile-response"]);
  if (!ts.ok) return json({ error: ts.reason }, 400);
  const name = clean(j.name, 100);
  const company = clean(j.company, 120);
  const toolUrl = clean(j.tool_url, 300);
  const slot = clean(j.slot, 30);
  const message = clean(j.message, 2000);
  if (!name) return json({ error: "Please add your name." }, 400);
  const chk = await checkEmail(clean(j.email, 254));
  if (!chk.ok) return json({ error: chk.reason }, 400);
  if (!env.DATABASE_URL) return json({ error: "Please try again shortly." }, 503);
  try {
    const ip = await ipHash(req, env);
    if (await tooMany(env, "sponsor_inquiries", ip, 5)) return json({ error: "Too many messages. Try again later." }, 429);
    await sqlQuery(
      env,
      "insert into sponsor_inquiries (name, email, company, tool_url, slot, message, ip_hash) values ($1, $2, $3, $4, $5, $6, $7)",
      [name, chk.email, company, toolUrl, slot, message, ip],
    );
    if (env.NOTIFY_OWNER === "1" && env.RESEND_API_KEY) {
      await sendOwnerEmail(
        env,
        `New sponsor inquiry: ${company || name}`,
        `Name: ${name}\nEmail: ${chk.email}\nCompany: ${company}\nTool: ${toolUrl}\nSlot: ${slot}\n\n${message}`,
        chk.email,
      ).catch(() => {});
    }
    return json({ ok: true, message: "Thanks! We'll reply by email within 2 working days." });
  } catch (e) {
    await logError(env, "inquiry", e);
    return json({ error: "Something went wrong." }, 500);
  }
}

async function handleCategoryRequest(req, env) {
  const j = await req.json().catch(() => ({}));
  if (clean(j.website)) return json({ ok: true, message: "Thanks! Your request is in the queue." });
  const ts = await verifyTurnstile(req, env, j["cf-turnstile-response"]);
  if (!ts.ok) return json({ error: ts.reason }, 400);
  const topic = clean(j.topic, 120);
  if (topic.length < 3) return json({ error: "Please describe the category you'd like (at least 3 characters)." }, 400);
  if (!env.DATABASE_URL) return json({ error: "Requests open very soon. Please try again later." }, 503);
  try {
    const ip = await ipHash(req, env);
    if (await tooMany(env, "category_requests", ip, 5)) return json({ error: "Too many attempts. Try again in an hour." }, 429);
    const slug = slugify(topic, 80);
    const existing = await sqlQuery(env, "select name from prompt_categories where lower(slug) = lower($1) or lower(name) = lower($2) limit 1", [slug, topic]);
    if (existing[0]) return json({ ok: true, message: `Good news — '${existing[0].name}' already exists. Find it in the library.` });
    const dup = await sqlQuery(env, "select id from category_requests where lower(topic) = lower($1) and status = 'new' limit 1", [topic]);
    if (dup[0]) return json({ ok: true, message: "Already requested — it's in the queue and we'll build it." });
    await sqlQuery(env, "insert into category_requests (topic, slug, source, ip_hash) values ($1, $2, $3, $4)", [topic, slug, clean(j.source, 60) || "site", ip]);
    return json({ ok: true, message: "Thanks! Your request is in the queue." });
  } catch (e) {
    if (e?.code === "42P01") return json({ error: "Requests open very soon. Please try again later." }, 503);
    await logError(env, "category_requests", e);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}

async function handleHealth(env) {
  let db = "unconfigured";
  let stats = { categories: 0, free: 0, total: 0, hiddenCategories: 0, hiddenPrompts: 0, libraryTotal: 0 };
  if (env.DATABASE_URL) {
    try {
      await sqlQuery(env, "select 1 as ok", [], 4000);
      db = "ok";
      const rows = await sqlQuery(
        env,
        `select
          count(*) filter (where hidden_at is null)::int as categories,
          coalesce(sum(prompt_count) filter (where hidden_at is null), 0)::int as visible_prompts,
          count(*) filter (where hidden_at is not null)::int as hidden_categories,
          coalesce(sum(prompt_count) filter (where hidden_at is not null), 0)::int as hidden_prompts,
          coalesce(sum(prompt_count), 0)::int as library_total
        from prompt_categories
        where parent_slug is not null and prompt_count >= ${COMPLETE_PROMPT_COUNT} and free_count >= ${COMPLETE_FREE_COUNT}`,
        [],
        4000,
      );
      if (rows[0]) {
        const r = rows[0];
        stats = {
          categories: Number(r.categories || 0),
          free: Number(r.visible_prompts || 0),
          total: Number(r.visible_prompts || 0),
          hiddenCategories: Number(r.hidden_categories || 0),
          hiddenPrompts: Number(r.hidden_prompts || 0),
          libraryTotal: Number(r.library_total || 0),
        };
      }
    } catch {
      db = "error";
    }
  }
  const ok = db === "ok";
  return json({ ok, db, prompts: ok ? "database" : "fallback", ...stats }, ok ? 200 : 503);
}

async function handleOpenSearch(req, env, url, ctx) {
  const cors = {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "content-type",
  };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  const cache = caches.default;
  const cached = await cache.match(req);
  if (cached) return cached;

  const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
  const rawLimit = Number(url.searchParams.get("limit"));
  const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 50) : 20;

  let res;
  if (q.length < 2) {
    res = { categories: [], prompts: [], source: "database" };
  } else {
    try {
      res = await dbSearchPromptsAndCats(env, q, limit);
    } catch (e) {
      await logError(env, "open_search", e);
      res = await staticFallbackSearch(q, env, url, limit);
    }
  }

  const body = {
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    source: SITE_URL,
    query: q,
    categories: res.categories.map(c => ({
      slug: c.slug,
      name: c.name,
      promptCount: Number(c.promptCount || 0),
      groupSlug: c.groupSlug || "",
      groupName: c.groupName || "",
      blurb: c.blurb || "",
      url: `${SITE_URL}/prompts/${c.slug}`,
    })),
    prompts: res.prompts.map(p => ({
      id: p.public_id || String(p.id || ""),
      title: p.title,
      text: p.body || "",
      category: p.category,
      categoryUrl: `${SITE_URL}/prompts/${p.category}`,
    })),
  };

  const response = new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=300, s-maxage=900",
      ...cors,
    },
  });
  if (res.source === "database" && q.length >= 2) ctx.waitUntil(cache.put(req, response.clone()));
  return response;
}

async function handleSearchPage(req, env, url, ctx) {
  const term = (url.searchParams.get("q") || "").trim().slice(0, 80);
  if (!term) return env.ASSETS.fetch(req);

  const cache = caches.default;
  const cacheKey = new Request(new URL(`/prompts/search?q=${encodeURIComponent(term.toLowerCase())}`, url.origin));
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  let res;
  try {
    res = await dbSearchPromptsAndCats(env, term, 50);
  } catch (e) {
    await logError(env, "search_page", e);
    res = await staticFallbackSearch(term, env, url, 50);
  }

  const catHtml = res.categories.length
    ? `<ul class="cats">${res.categories.map(c => `<li><a href="/prompts/${esc(c.slug)}">${esc(c.name)}</a>${c.promptCount ? ` <span class="cnt">${Number(c.promptCount).toLocaleString("en-US")} prompts</span>` : ""}</li>`).join("")}</ul>`
    : `<p class="muted">No matching categories.</p>`;

  const promptHtml = res.prompts.length
    ? `<div class="plist">${res.prompts.map((p, idx) => `<article class="pcard" data-prompt-id="${esc(p.public_id || p.id || String(idx + 1))}"><div class="phead"><h3>${esc(p.title)}</h3><a class="pcat" href="/prompts/${esc(p.category)}">${esc(String(p.category || "").replace(/-/g, " "))}</a></div>${p.body ? `<pre class="pbody">${esc(p.body)}</pre><button class="copy-btn" type="button" onclick="navigator.clipboard?.writeText(this.previousElementSibling.textContent);this.textContent='Copied!';setTimeout(()=>this.textContent='Copy prompt',1500)">Copy prompt</button>` : `<p><a href="/prompts/${esc(p.category)}">Open category →</a></p>`}</article>`).join("")}</div>`
    : `<p class="muted">No matching prompts found for “${esc(term)}”. Try a shorter or simpler phrase.</p>`;

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, follow"><link rel="canonical" href="${SITE_URL}/prompts"><title>Search: ${esc(term)} | AI Starter Kit</title><style>
:root{--bg:#fff;--card:#fff;--ink:#0b1f44;--muted:#464155;--line:#e5e7eb;--hard:#034694}
*{box-sizing:border-box}body{font-family:system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--ink);margin:0;line-height:1.55}
header{background:var(--hard);color:#fff;padding:12px 16px}header a{color:#fff;text-decoration:none;font-weight:600;margin-right:16px}
main{max-width:860px;margin:24px auto;padding:0 16px 48px}
h1{font-size:1.6rem;margin:0 0 12px}h2{font-size:1.15rem;margin:24px 0 10px}
form.search{display:flex;gap:8px;margin:12px 0 20px}form.search input{flex:1;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:1rem}
form.search button,.copy-btn{background:var(--hard);color:#fff;border:0;border-radius:8px;padding:10px 16px;font-weight:600;cursor:pointer}
.cats{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:0}.cats li{border:1px solid var(--line);border-radius:8px;padding:6px 10px;background:#f8fafc}.cats a{color:var(--hard);text-decoration:none;font-weight:600}.cnt{color:var(--muted);font-size:.85rem}
.plist{display:grid;gap:14px}.pcard{border:1px solid var(--line);border-radius:12px;padding:16px;background:var(--card)}.phead{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:8px}.phead h3{margin:0;font-size:1.05rem}.pcat{font-size:.85rem;color:var(--hard);text-decoration:none;background:#eff6ff;padding:2px 8px;border-radius:999px}
.pbody{white-space:pre-wrap;font-family:inherit;background:#f8fafc;border:1px solid var(--line);border-radius:8px;padding:12px;margin:8px 0 10px;font-size:.94rem;overflow-x:auto}
.copy-btn{padding:6px 12px;font-size:.85rem}.muted{color:var(--muted)}
</style></head><body>
<header><a href="/">AI Starter Kit</a><a href="/prompts">Prompts</a><a href="/start">Start Here</a><a href="/submit">Submit a Tool</a></header>
<main>
<h1>Search results for “${esc(term)}”</h1>
<form class="search" action="/prompts/search" method="get" role="search"><input name="q" value="${esc(term)}" maxlength="80" aria-label="Search prompts"><button type="submit">Search</button></form>
<h2>Categories (${res.categories.length})</h2>
${catHtml}
<h2>${res.prompts.length} prompts</h2>
${promptHtml}
${res.source === "static-fallback" ? '<p class="muted"><small>Showing quick fallback results while the database is busy.</small></p>' : ""}
</main><footer style="max-width:860px;margin:0 auto;padding:20px 16px 40px;border-top:1px solid var(--line);font-size:.88rem;color:var(--muted)"><a href="/prompts" style="color:var(--hard);margin-right:14px">Prompts</a><a href="/open-source" style="color:var(--hard);margin-right:14px">Open source</a><a href="/about" style="color:var(--hard);margin-right:14px">About</a><a href="/contact" style="color:var(--hard);margin-right:14px">Contact</a><a href="/privacy" style="color:var(--hard);margin-right:14px">Privacy</a><a href="/terms" style="color:var(--hard)">Terms</a><div style="margin-top:8px">© ${currentYearIST()} AI Starter Kit · A <a href="/about/shenick-jain" style="color:var(--hard)">Shenick Jain</a> Product</div></footer></body></html>`;

  const response = new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": res.source === "database" ? "public, max-age=300, s-maxage=900" : "no-store",
      "x-robots-tag": "noindex, follow",
    },
  });
  if (res.source === "database") ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}

// --- Admin Endpoints ---
async function handleAdmin(req, env, url, path) {
  const g = adminGuard(req, env);
  if (g) return g;

  try {
    if (path === "/api/admin/stats" && req.method === "GET") {
      const [base, counts, topPages, topClicks, recentErrors] = await Promise.all([
        sqlQuery(env, `select
          (select count(*)::int from pageviews where created_at > now() - interval '30 days') as pv30,
          (select count(*)::int from pageviews) as pvall,
          (select count(*)::int from signups) as subs,
          (select count(*)::int from entries where status='published') as tools,
          (select count(*)::int from sponsor_clicks where created_at > now() - interval '30 days') as clicks30,
          (select min(created_at) from pageviews) as since`),
        sqlQuery(env, `select
          (select count(*)::int from submissions where status='pending') as pending_submissions,
          (select count(*)::int from sponsor_inquiries) as sponsor_inquiries,
          (select count(*)::int from errors where created_at > now() - interval '7 days') as errors_7d,
          (select count(*)::int from pageviews where created_at > now() - interval '1 day') as pageviews_24h,
          (select count(*)::int from signups where created_at > now() - interval '7 days') as signups_7d`),
        sqlQuery(env, "select path, count(*)::int as views from pageviews where created_at > now() - interval '30 days' group by path order by views desc limit 20"),
        sqlQuery(env, "select slug, count(*)::int as clicks from sponsor_clicks where created_at > now() - interval '30 days' group by slug order by clicks desc limit 20"),
        sqlQuery(env, "select location, message, created_at from errors order by created_at desc limit 10"),
      ]);
      const r = base[0] || {};
      const c = counts[0] || {};
      return json({
        pageviews30d: Number(r.pv30 || 0),
        pageviewsAll: Number(r.pvall || 0),
        subscribers: Number(r.subs || 0),
        tools: Number(r.tools || 0),
        sponsorClicks30d: Number(r.clicks30 || 0),
        since: r.since ? new Date(r.since).toISOString().slice(0, 10) : null,
        pending_submissions: Number(c.pending_submissions || 0),
        sponsor_inquiries: Number(c.sponsor_inquiries || 0),
        errors_7d: Number(c.errors_7d || 0),
        pageviews_24h: Number(c.pageviews_24h || 0),
        signups_7d: Number(c.signups_7d || 0),
        topPages,
        topClicks,
        recentErrors,
      });
    }

    if (path === "/api/admin/queue" && req.method === "GET") {
      const status = url.searchParams.get("status") || "pending";
      const rows = await sqlQuery(env, "select * from submissions where status = $1 order by created_at asc limit 200", [status]);
      return json({ count: rows.length, submissions: rows });
    }

    if (path === "/api/admin/approve" && req.method === "POST") {
      const j = await req.json().catch(() => ({}));
      const id = Number(j.id);
      const action = j.action;
      if (!id || !["approve", "reject"].includes(action)) return json({ error: "need id and action approve|reject" }, 400);
      const sRows = await sqlQuery(env, "select * from submissions where id = $1", [id]);
      const s = sRows[0];
      if (!s) return json({ error: "not found" }, 404);
      if (action === "reject") {
        await sqlQuery(env, "update submissions set status='rejected', reviewed_at=now() where id = $1", [id]);
        return json({ ok: true, status: "rejected" });
      }
      const o = j.overrides || {};
      const slug = slugify(o.slug || s.name, 60);
      const categories = Array.isArray(o.categories) && o.categories.length ? o.categories : [s.category];
      const start = JSON.stringify(Array.isArray(o.start) ? o.start : []);
      const inserted = await sqlQuery(
        env,
        `insert into entries (slug, name, url, categories, tagline, what, start, free_plan, verdict, verdict_note, source_url)
         values ($1, $2, $3, $4::text[], $5, $6, $7::jsonb, $8, $9, $10, $11)
         on conflict (slug) do nothing returning slug`,
        [
          slug,
          o.name || s.name,
          s.url,
          categories,
          o.tagline || s.tagline,
          o.what || s.tagline,
          start,
          o.free_plan || s.free_plan || "Check the tool's website for current plans.",
          o.verdict || "mostly",
          o.verdict_note || "Free-plan details supplied by the maker; verify on their site.",
          o.source_url || s.url,
        ],
      );
      if (!inserted[0]) return json({ error: `an entry with slug "${slug}" already exists; pass overrides.slug` }, 409);
      await sqlQuery(env, "update submissions set status='approved', reviewed_at=now() where id = $1", [id]);
      return json({ ok: true, status: "approved", slug });
    }

    if (path === "/api/admin/rows" && req.method === "GET") {
      const ALLOWED = new Set(["pageviews", "sponsor_clicks", "signups", "zero_result_searches", "errors"]);
      const table = url.searchParams.get("table") || "";
      const limit = Math.min(Number(url.searchParams.get("limit")) || 50, 500);
      if (!ALLOWED.has(table)) return json({ error: `table must be one of ${[...ALLOWED].join("|")}` }, 400);
      const rows = await sqlQuery(env, `select * from ${table} order by id desc limit $1`, [limit]);
      return json({ table, rows });
    }

    if (path === "/api/admin/sponsors") {
      if (req.method === "GET") {
        const [weeks, inquiries] = await Promise.all([
          sqlQuery(env, "select w.*, (select count(*)::int from sponsor_clicks c where c.sponsor_week_id=w.id) as clicks from sponsor_weeks w order by week_start desc limit 100"),
          sqlQuery(env, "select * from sponsor_inquiries order by created_at desc limit 100"),
        ]);
        return json({ sponsorWeeks: weeks, inquiries });
      }
      if (req.method === "POST") {
        const j = await req.json().catch(() => ({}));
        if (!["featured", "bar", "newsletter"].includes(j.slot) || !j.sponsor_name || !/^[a-z0-9-]{2,60}$/.test(j.go_slug || "") || !isHttpUrl(j.target_url || "") || !j.week_start || !j.week_end) {
          return json({ error: "need slot, sponsor_name, go_slug (a-z0-9-), target_url, week_start, week_end" }, 400);
        }
        const price = Number(j.price_inr) || SPONSOR_DEFAULT_PRICE_INR[j.slot] || 1800;
        const rows = await sqlQuery(
          env,
          `insert into sponsor_weeks (slot, sponsor_name, go_slug, target_url, headline, entry_slug, week_start, week_end, price_inr, status)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning *`,
          [j.slot, j.sponsor_name, j.go_slug, j.target_url, j.headline || null, j.entry_slug || null, j.week_start, j.week_end, price, j.status || "booked"],
        );
        return json({ ok: true, sponsorWeek: rows[0] });
      }
    }

    if (path === "/api/admin/searches" && req.method === "GET") {
      const rows = await sqlQuery(
        env,
        "select query, count(*)::int as times, max(created_at) as last_seen from zero_result_searches where created_at > now() - interval '90 days' group by query order by times desc, last_seen desc limit 100",
      );
      return json({ zeroResultSearches: rows });
    }

    if (path === "/api/admin/delete" && req.method === "POST") {
      const ALLOWED = new Set(["submissions", "sponsor_inquiries", "signups", "pageviews", "sponsor_clicks", "zero_result_searches", "sponsor_weeks", "errors"]);
      const j = await req.json().catch(() => ({}));
      const table = j.table;
      const ids = Array.isArray(j.ids) ? j.ids.map(Number).filter(n => Number.isInteger(n) && n > 0).slice(0, 500) : [];
      if (!ALLOWED.has(table) || ids.length === 0) return json({ error: `need table (${[...ALLOWED].join("|")}) and ids[]` }, 400);
      const rows = await sqlQuery(env, `delete from ${table} where id = any($1::bigint[]) returning id`, [ids]);
      return json({ ok: true, table, deleted: rows.map(r => r.id) });
    }

    return json({ error: "not found" }, 404);
  } catch (e) {
    await logError(env, `admin:${path}`, e);
    return json({ error: "admin request failed" }, 500);
  }
}

async function handlePv(req, env, ctx) {
  if (!env.DATABASE_URL) return new Response(null, { status: 204 });
  const ua = req.headers.get("user-agent") || "";
  if (/bot|crawl|spider|headless|preview|lighthouse/i.test(ua)) return new Response(null, { status: 204 });
  const j = await req.json().catch(() => ({}));
  const p = typeof j.path === "string" && j.path.startsWith("/") ? j.path.slice(0, 200) : null;
  if (!p) return new Response(null, { status: 204 });
  const ref = typeof j.ref === "string" ? j.ref.slice(0, 300) : null;
  ctx.waitUntil(
    sqlQuery(env, "insert into pageviews (path, referrer) values ($1, $2)", [p, ref], 3000).catch(() => {}),
  );
  return new Response(null, { status: 204 });
}

// --- Turnstile Widget Injection for Static HTML Forms ---
const TURNSTILE_PAGES = new Set(["/", "/submit", "/start", "/contact", "/submit-prompt", "/sponsor"]);

function injectTurnstileHtml(response) {
  const headScript = `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script>`;
  const bootScript = `<div class="cf-turnstile" data-sitekey="${TURNSTILE_SITE_KEY}" style="display:none" aria-hidden="true"></div><script>(function(){var K="${TURNSTILE_SITE_KEY}";function mount(form){if(form.dataset.tsMounted)return;form.dataset.tsMounted="1";var slot=document.createElement("div");slot.className="turnstile-slot";var inp=form.querySelector('input[name="cf-turnstile-response"]');if(!inp){inp=document.createElement("input");inp.type="hidden";inp.name="cf-turnstile-response";form.appendChild(inp);}var btn=form.querySelector('button[type="submit"],button:not([type])');if(btn&&btn.parentNode===form)form.insertBefore(slot,btn);else form.appendChild(slot);function render(){if(!window.turnstile){setTimeout(render,150);return;}try{window.turnstile.render(slot,{sitekey:K,theme:"light",callback:function(t){inp.value=t;},"expired-callback":function(){inp.value="";},"error-callback":function(){inp.value="";}});}catch(e){}}render();}function scan(){document.querySelectorAll('form').forEach(function(f){if(f.querySelector('input[name="website"]'))mount(f);});}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(scan,250);});else setTimeout(scan,250);setTimeout(scan,1200);})();</script>`;
  return new HTMLRewriter()
    .on("head", { element(el) { el.append(headScript, { html: true }); } })
    .on("body", { element(el) { el.append(bootScript, { html: true }); } })
    .transform(response);
}


// Repair React Flight length-prefixed text chunks (<id>:T<hexLen>,<json>) whose declared
// byte lengths became 1-11 bytes too short during the 30 Dec static snapshot URL rewrite.
const FLIGHT_ENCODER = new TextEncoder();
function fixFlightTChunks(html) {
  if (!html || !html.includes(":T")) return html;
  const re = /self\.__next_f\.push\(\[1,"((?:\\.|[^"\\])*)"\]\)/g;
  const pushes = [];
  let m;
  let full = "";
  while ((m = re.exec(html)) !== null) {
    let decoded;
    try {
      decoded = JSON.parse('"' + m[1] + '"');
    } catch {
      continue;
    }
    pushes.push({
      matchStart: m.index,
      matchEnd: m.index + m[0].length,
      rawInner: m[1],
      fullStart: full.length,
      fullEnd: full.length + decoded.length,
    });
    full += decoded;
  }
  if (!pushes.length) return html;

  const patches = [];
  const tRe = /(?:^|\n|\}|\])([0-9a-f]+):T([0-9a-f]+),/g;
  let tm;
  while ((tm = tRe.exec(full)) !== null) {
    const id = tm[1];
    const hexLen = tm[2];
    const declared = parseInt(hexLen, 16);
    const payloadStart = tm.index + tm[0].length;
    const first = full[payloadStart];
    if (first !== "{" && first !== "[") continue;
    let depth = 0, inStr = false, esc = false, end = -1;
    for (let i = payloadStart; i < full.length; i++) {
      const ch = full[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === "\\") esc = true;
        else if (ch === '"') inStr = false;
      } else {
        if (ch === '"') inStr = true;
        else if (ch === "{" || ch === "[") depth++;
        else if (ch === "}" || ch === "]") {
          depth--;
          if (depth === 0) { end = i + 1; break; }
        }
      }
    }
    if (end === -1) continue;
    const actualBytes = FLIGHT_ENCODER.encode(full.slice(payloadStart, end)).length;
    if (actualBytes !== declared) {
      const oldTok = id + ":T" + hexLen + ",";
      const newTok = id + ":T" + actualBytes.toString(16) + ",";
      const headerStart = payloadStart - oldTok.length;
      const pIdx = pushes.findIndex(p => headerStart >= p.fullStart && headerStart + oldTok.length <= p.fullEnd);
      if (pIdx !== -1) patches.push({ pIdx, oldTok, newTok });
    }
  }
  if (!patches.length) return html;

  const byPush = new Map();
  for (const pt of patches) {
    if (!byPush.has(pt.pIdx)) byPush.set(pt.pIdx, []);
    byPush.get(pt.pIdx).push(pt);
  }
  let out = html;
  for (const pIdx of [...byPush.keys()].sort((a, b) => b - a)) {
    const p = pushes[pIdx];
    let inner = p.rawInner;
    for (const pt of byPush.get(pIdx)) {
      inner = inner.replace(pt.oldTok, pt.newTok);
    }
    out = out.slice(0, p.matchStart) + 'self.__next_f.push([1,"' + inner + '"])' + out.slice(p.matchEnd);
  }
  return out;
}

function currentYearIST() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric" }).format(new Date());
}

function updateCopyrightYear(html) {
  // Static pages were built in 2026 and revalidate slowly. Rewrite only the
  // copyright year, in both the visible HTML and the React Flight payload.
  // 2026 and the current year are both 4 digits, so Flight chunk lengths stay valid.
  const year = currentYearIST();
  if (!/^\d{4}$/.test(year) || year === "2026") return html;
  return html
    .split("© <!-- -->2026<!-- -->").join("© <!-- -->" + year + "<!-- -->")
    .split('\\"© \\",2026,\\"').join('\\"© \\",' + year + ',\\"');
}

async function fixFlightHtmlResponse(res, path = "") {
  const html = await res.text();
  const fixed = updateCopyrightYear(fixFlightTChunks(html));
  const headers = new Headers(res.headers);
  headers.delete("content-length");
  headers.set("content-type", "text/html; charset=utf-8");
  const out = new Response(fixed, { status: res.status, statusText: res.statusText, headers });
  if (TURNSTILE_PAGES.has(path) || fixed.includes('name="website"')) {
    return injectTurnstileHtml(out);
  }
  return out;
}


// --- Dynamic DB fallback for /prompts/<slug> and /prompts/<slug>/p/<n> when ASSETS returns 404 ---
const CATEGORY_PAGE_SIZE = 50;
const CATEGORY_CSS = "/_next/static/chunks/1ql1z1x817851.css";
const CATEGORY_TOTAL_LABEL = "10,196";

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, "\u003c").replace(/>/g, "\u003e");
}

function renderCategoryHtml(cat, prompts, siblings, page, totalPages) {
  const slug = cat.slug;
  const name = cat.name;
  const emoji = cat.emoji || "";
  const blurb = cat.blurb || ("Free " + name.toLowerCase() + " AI prompts for ChatGPT, Claude, Gemini and Grok.");
  const parentSlug = cat.parent_slug || "";
  const parentName = cat.parent_name || "";
  const totalPrompts = Number(cat.prompt_count || prompts.length);
  const startIdx = (page - 1) * CATEGORY_PAGE_SIZE + 1;
  const endIdx = Math.min(startIdx + prompts.length - 1, totalPrompts);
  const pageSuffix = page > 1 ? "/p/" + page : "";
  const canonicalUrl = SITE_URL + "/prompts/" + slug + pageSuffix;
  const titleText = page > 1
    ? name + " AI Prompts (Page " + page + ") — Free Library | AI Starter Kit"
    : name + " AI Prompts — Free Library | AI Starter Kit";
  const descText = "All " + totalPrompts.toLocaleString("en-US") + " " + name.toLowerCase() + " prompts are free to copy into ChatGPT, Claude or Gemini. No sign-up. Part of a library of 10,100+ categories.";

  const crumbsLd = [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: "Prompts", item: SITE_URL + "/prompts" },
  ];
  if (parentSlug && parentName) {
    crumbsLd.push({ "@type": "ListItem", position: 3, name: parentName, item: SITE_URL + "/prompts/groups/" + parentSlug });
    crumbsLd.push({ "@type": "ListItem", position: 4, name: name, item: canonicalUrl });
  } else {
    crumbsLd.push({ "@type": "ListItem", position: 3, name: name, item: canonicalUrl });
  }

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": canonicalUrl + "#page",
        url: canonicalUrl,
        name: name + " AI prompts",
        description: descText,
        isPartOf: { "@id": SITE_URL + "/prompts#page" },
        breadcrumb: { "@id": canonicalUrl + "#crumbs" },
        inLanguage: "en",
        isAccessibleForFree: true,
        dateModified: "2026-12-14T13:26:18.457Z",
        mainEntity: { "@id": canonicalUrl + "#prompts" },
      },
      {
        "@type": "BreadcrumbList",
        "@id": canonicalUrl + "#crumbs",
        itemListElement: crumbsLd,
      },
      {
        "@type": "ItemList",
        "@id": canonicalUrl + "#prompts",
        name: "Free " + name + " AI prompts",
        numberOfItems: prompts.length,
        itemListOrder: "https://schema.org/ItemListUnordered",
        itemListElement: prompts.map((p, idx) => ({
          "@type": "ListItem",
          position: startIdx + idx,
          name: p.title,
        })),
      },
    ],
  };

  let cards = "";
  for (let i = 0; i < prompts.length; i++) {
    const p = prompts[i];
    const t = esc(p.title || "");
    const b = p.body || "";
    const bEsc = esc(b);
    const enc = encodeURIComponent(b);
    cards +=
      '<article class="card"><h3>' + t + '</h3>' +
      '<p class="prompt">' + bEsc + '</p>' +
      '<div class="prompt-actions">' +
      '<button type="button" class="btn ghost copybtn" aria-label="Copy prompt: ' + t + '">Copy</button>' +
      '<div class="launch"><span class="launch-label">Open in</span>' +
      '<a class="chip-btn" href="https://chatgpt.com/?q=' + enc + '" target="_blank" rel="noopener noreferrer" aria-label="Open in ChatGPT">ChatGPT</a>' +
      '<a class="chip-btn" href="https://claude.ai/new?q=' + enc + '" target="_blank" rel="noopener noreferrer" aria-label="Open in Claude">Claude</a>' +
      '<a class="chip-btn" href="https://grok.com/?q=' + enc + '" target="_blank" rel="noopener noreferrer" aria-label="Open in Grok">Grok</a>' +
      '<button type="button" class="chip-btn geminibtn" aria-label="Open in Gemini">Gemini</button>' +
      '</div></div></article>';
  }

  const prevHref = page > 2 ? "/prompts/" + slug + "/p/" + (page - 1) : "/prompts/" + slug;
  const prevHtml = page > 1
    ? '<a rel="prev" href="' + prevHref + '">← Previous</a>'
    : '<span class="muted">← Previous</span>';
  const nextHtml = page < totalPages
    ? '<a rel="next" href="/prompts/' + slug + '/p/' + (page + 1) + '">Next →</a>'
    : '<span class="muted">Next →</span>';

  let sibHtml = "";
  if (siblings && siblings.length) {
    let items = "";
    for (let i = 0; i < siblings.length; i++) {
      const s = siblings[i];
      items += '<article class="card"><a class="card-link" href="/prompts/' + esc(s.slug) + '"><h3>' +
        (s.emoji ? '<span aria-hidden="true">' + esc(s.emoji) + ' </span>' : "") +
        esc(s.name) + '</h3><small class="muted">Free to copy</small></a></article>';
    }
    sibHtml = '<h2 class="sec">More from ' + esc(parentName || "Prompts") + '</h2><div class="grid">' + items + '</div>';
  }

  const crumbGroup = parentSlug && parentName
    ? '<a href="/prompts/groups/' + esc(parentSlug) + '">' + esc(parentName) + '</a> / '
    : "";
  const filedUnder = parentName ? ", filed under " + esc(parentName) : "";

  return '<!DOCTYPE html><html lang="en"><head>' +
    '<meta charset="utf-8"/>' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"/>' +
    '<title>' + esc(titleText) + '</title>' +
    '<meta name="description" content="' + esc(descText) + '"/>' +
    '<link rel="canonical" href="' + esc(canonicalUrl) + '"/>' +
    '<meta property="og:title" content="' + esc(titleText) + '"/>' +
    '<meta property="og:description" content="' + esc(descText) + '"/>' +
    '<meta property="og:url" content="' + esc(canonicalUrl) + '"/>' +
    '<meta property="og:type" content="website"/>' +
    '<link rel="icon" href="/favicon.ico"/>' +
    '<link rel="stylesheet" href="' + CATEGORY_CSS + '"/>' +
    '<script type="application/ld+json">' + safeJsonLd(ld) + '</script>' +
    '</head><body>' +
    '<header class="top"><div class="wrap"><a class="logo" href="/">AI Starter <span>Kit</span></a>' +
    '<button class="menuBtn" type="button" aria-expanded="false" aria-controls="main-nav">☰ Menu</button>' +
    '<nav id="main-nav" class="main" aria-label="Main">' +
    '<a href="/start">Start here</a><a href="/prompts">Prompts</a><a href="/prompts/search">Search</a>' +
    '<a href="/improve">Improve prompt</a><a href="/free-tools">Free tools</a><a href="/claude-skills">Claude skills</a>' +
    '<a href="/tools">AI tools</a><a href="/learn">Learn</a><a href="/prompts/saved">Saved</a><a href="/tool-finder">Tool finder</a>' +
    '</nav></div></header>' +
    '<main class="wrap"><div>' +
    '<p class="crumbs"><a href="/">Home</a> / <a href="/prompts">Prompts</a> / ' + crumbGroup + esc(name) + '</p>' +
    '<div class="prose">' +
    '<h1>' + (emoji ? '<span aria-hidden="true">' + esc(emoji) + ' </span>' : "") + esc(name) + ' AI prompts</h1>' +
    '<p class="muted" style="font-size:19px">' + esc(blurb) + '</p>' +
    '<p>' + esc(name) + ' is one of ' + CATEGORY_TOTAL_LABEL + ' categories in the AI Starter Kit prompt library' + filedUnder + '. This category has ' + totalPrompts.toLocaleString("en-US") + ' prompts, and every one of them is free to read and copy.</p>' +
    '<p>These prompts work in ChatGPT, Claude, Gemini, Grok and other AI tools. Copy one, or open it in the tool with one click, and replace the [bracketed] parts with your own details. No sign-up.</p>' +
    '<p class="muted">Showing ' + startIdx + '–' + endIdx + ' of ' + totalPrompts.toLocaleString("en-US") + '. 100% free.</p>' +
    '<p class="muted freshness">Last updated: <time dateTime="2026-12-14T13:26:18.457Z">14 December 2026</time></p>' +
    '<p><a class="btn" href="/api/prompts/' + esc(slug) + '/pdf" download="aikitstart-' + esc(slug) + '-prompts.pdf">Download All Prompts (PDF)</a></p>' +
    '<p class="muted">Every prompt in this category, as a branded PDF. Free to share under <a href="/open-source">CC BY 4.0</a> if you credit aikitstart.com.</p>' +
    '</div>' +
    '<div class="grid">' + cards + '</div>' +
    '<nav class="pager" aria-label="Prompt pages">' + prevHtml + '<span>Page ' + page + ' of ' + totalPages + '</span>' + nextHtml + '</nav>' +
    sibHtml +
    '</div></main>' +
    '<footer class="foot"><div class="wrap">' +
    '<div class="row"><a href="/prompts">Prompts</a><a href="/prompts/search">Search</a><a href="/collections">Collections</a><a href="/learn">Learn</a><a href="/tools">AI tools</a><a href="/open-source">Open source</a><a href="/largest-ai-prompt-library">Live counts</a><a href="/about">About</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div>' +
    '<div style="flex-basis:100%;font-size:13px">© ' + currentYearIST() + ' AI Starter Kit · A <a href="/about/shenick-jain">Shenick Jain</a> Product · <a href="https://x.com/Shenick_7" target="_blank" rel="noopener me">X</a> · <a href="https://instagram.com/shenick7" target="_blank" rel="noopener me">Instagram</a></div>' +
    '</div></footer>' +
    '<script>' +
    'document.addEventListener("click",function(e){' +
    'var b=e.target.closest(".copybtn");' +
    'if(b){var p=b.closest("article")&&b.closest("article").querySelector(".prompt");if(!p)return;var txt=p.textContent||"";' +
    'if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).catch(function(){});}' +
    'else{var ta=document.createElement("textarea");ta.value=txt;document.body.appendChild(ta);ta.select();try{document.execCommand("copy");}catch(_){}ta.remove();}' +
    'var old=b.textContent;b.textContent="Copied!";setTimeout(function(){b.textContent=old;},1500);return;}' +
    'var g=e.target.closest(".geminibtn");' +
    'if(g){var gp=g.closest("article")&&g.closest("article").querySelector(".prompt");if(gp&&navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(gp.textContent||"").catch(function(){});}window.open("https://gemini.google.com/app","_blank","noopener");return;}' +
    'var m=e.target.closest(".menuBtn");' +
    'if(m){var nav=document.getElementById("main-nav");if(nav){var open=nav.classList.toggle("open");m.setAttribute("aria-expanded",String(open));}}' +
    '});' +
    '</script>' +
    '</body></html>';
}

async function serveNotFound(env, url) {
  try {
    const r = await env.ASSETS.fetch(new Request(new URL("/404.html", url.origin)));
    if (r && r.status < 500) {
      const html = updateCopyrightYear(fixFlightTChunks(await r.text()));
      return new Response(html, {
        status: 404,
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
      });
    }
  } catch {}
  return new Response('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><title>Page not found | AI Starter Kit</title></head><body><h1>404 — Page not found</h1><p><a href="/prompts">Browse all prompts</a></p></body></html>', {
    status: 404,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}

async function handleDynamicCategoryPage(request, env, url, ctx, slug, page) {
  if (!/^[a-z0-9-]{2,80}$/.test(slug) || !Number.isInteger(page) || page < 1 || page > 200) {
    return serveNotFound(env, url);
  }
  const canonicalPath = page > 1 ? "/prompts/" + slug + "/p/" + page : "/prompts/" + slug;
  const cache = caches.default;
  const cacheKey = new Request(new URL(canonicalPath, url.origin));
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  if (!env.DATABASE_URL) return serveNotFound(env, url);

  try {
    const catRows = await sqlQuery(
      env,
      "SELECT c.slug, c.name, c.emoji, c.blurb, c.parent_slug, c.prompt_count, p.name AS parent_name " +
      "FROM prompt_categories c LEFT JOIN prompt_categories p ON p.slug = c.parent_slug " +
      "WHERE c.slug = $1 AND c.hidden_at IS NULL AND c.prompt_count > 0 LIMIT 1",
      [slug],
      9000
    );
    const cat = catRows[0];
    if (!cat) return serveNotFound(env, url);

    const totalPrompts = Number(cat.prompt_count || 0);
    const totalPages = Math.max(1, Math.ceil(totalPrompts / CATEGORY_PAGE_SIZE));
    if (page > totalPages) return serveNotFound(env, url);

    const offset = (page - 1) * CATEGORY_PAGE_SIZE;
    const [prompts, siblings] = await Promise.all([
      sqlQuery(
        env,
        "SELECT public_id, title, body FROM prompts WHERE category = $1 AND NOT retired " +
        "ORDER BY is_free DESC, sort_key ASC, id ASC LIMIT " + CATEGORY_PAGE_SIZE + " OFFSET $2",
        [slug, offset],
        10000
      ),
      cat.parent_slug
        ? sqlQuery(
            env,
            "SELECT slug, name, emoji FROM prompt_categories " +
            "WHERE parent_slug = $1 AND slug <> $2 AND hidden_at IS NULL AND prompt_count > 0 " +
            "ORDER BY name ASC LIMIT 6",
            [cat.parent_slug, slug],
            4000
          ).catch(() => [])
        : Promise.resolve([]),
    ]);

    if (!prompts.length) return serveNotFound(env, url);

    const html = renderCategoryHtml(cat, prompts, siblings, page, totalPages);
    const response = new Response(html, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "public, max-age=3600, s-maxage=3600",
        "x-content-type-options": "nosniff",
        "referrer-policy": "strict-origin-when-cross-origin",
        "x-frame-options": "SAMEORIGIN",
        "content-security-policy": "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'",
      },
    });
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch (e) {
    await logError(env, "dynamic_category_page", e);
    return serveNotFound(env, url);
  }
}

// ---------------------------------------------------------------------------
// Approved DB tools without a static page (added 2 Jan 2027).
// Approving a submission inserts a row into entries (status 'published'), but tool
// pages, /tools, /category/<slug> and the sitemap are static snapshot files, so newly
// approved tools never appeared. These helpers render/inject them from the DB.
// ---------------------------------------------------------------------------
const DYN_TOOL_CATS = {
  write: { label: "Write", best: "Emails, essays, captions and cleaner writing." },
  slides: { label: "Make slides", best: "Presentations and visuals from a short prompt." },
  video: { label: "Edit video", best: "Cut, caption and create videos without pro skills." },
  study: { label: "Study & research", best: "Understand topics, notes and sources faster." },
  images: { label: "Make images", best: "Pictures, logos and designs from words." },
  audio: { label: "Voice & music", best: "Songs, voiceovers and narration." },
  automate: { label: "Automate stuff", best: "Let apps do repetitive tasks for you." },
  meetings: { label: "Meeting notes", best: "Record, transcribe and summarise calls." },
  build: { label: "Build an app", best: "Make a website or app by describing it." },
};
const DYN_TOOL_VERDICTS = {
  yes: "Free plan is enough to start",
  mostly: "Free plan works, with limits",
  trial: "Free credits or trial only",
  no: "No free plan",
};
const DYN_TOOL_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DYN_TOOL_TTL = 300;
let dynToolsMemo = { at: 0, rows: null };

function dynToolCats(v) {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string") {
    const s = v.trim();
    if (s.startsWith("[")) { try { return JSON.parse(s).map(String); } catch {} }
    if (s.startsWith("{")) return s.slice(1, -1).split(",").map((x) => x.replace(/^"|"$/g, "").trim()).filter(Boolean);
  }
  return [];
}
function dynToolList(v) {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string" && v.trim().startsWith("[")) { try { const a = JSON.parse(v); return Array.isArray(a) ? a.map(String) : []; } catch {} }
  return [];
}

async function dynPublishedTools(env) {
  if (!env.DATABASE_URL) return [];
  const now = Date.now();
  if (dynToolsMemo.rows && now - dynToolsMemo.at < 60000) return dynToolsMemo.rows;
  const rows = await sqlQuery(
    env,
    "select slug, name, url, categories, tagline, what, start, free_plan, verdict, verdict_note, source_url, pick, created_at from entries where status = 'published' order by pick desc, name asc",
    [],
    6000,
  );
  const out = rows.map((r) => ({
    slug: String(r.slug || ""),
    name: String(r.name || ""),
    url: String(r.url || ""),
    categories: dynToolCats(r.categories),
    tagline: String(r.tagline || ""),
    what: String(r.what || ""),
    start: dynToolList(r.start),
    free_plan: String(r.free_plan || ""),
    verdict: String(r.verdict || "mostly"),
    verdict_note: String(r.verdict_note || ""),
    source_url: String(r.source_url || r.url || ""),
    pick: !!r.pick,
    created_at: r.created_at ? new Date(r.created_at).toISOString() : null,
  })).filter((t) => DYN_TOOL_SLUG.test(t.slug) && t.slug.length <= 60);
  dynToolsMemo = { at: now, rows: out };
  return out;
}

async function dynStaticToolExists(env, origin, slug) {
  try {
    const r = await env.ASSETS.fetch(new Request(new URL("/tools/" + slug, origin), { method: "HEAD" }));
    return r.status !== 404;
  } catch {
    return false;
  }
}

// Tool slugs that have a static page in the snapshot (public/tools/<slug>.html), 2 Jan 2027.
// Checked without asset subrequests: probing all ~50 static pages with ASSETS.fetch hit the
// Workers Free subrequest limit (error 1101) on the new tool pages.
const DYN_STATIC_TOOL_SLUGS = new Set(["adobe-firefly", "aiscribereview", "bolt", "canva", "capcut", "chatgpt", "chatpdf", "claude", "clipchamp", "codedex", "copilot", "cutreel", "deepl", "descript", "edform", "elevenlabs", "fathom", "fireflies", "gamma", "gemini", "gemini-notebook", "goblin-tools", "google-ai-studio", "grammarly", "grok", "heygen", "ideogram", "ifttt", "khanmigo", "kling-4-5", "learnkata", "leonardo", "lovable", "magi-2", "make", "microsoft-designer", "midjourney", "mistral", "morphic", "muse-video-2", "napkin", "notion", "otter", "perplexity", "privro", "quillbot", "runway", "speechify", "suno", "zapier"]);

async function dynNewTools(env, origin) {
  const all = await dynPublishedTools(env);
  return { all, fresh: all.filter((t) => !DYN_STATIC_TOOL_SLUGS.has(t.slug)) };
}

function dynCheckedLabel(iso) {
  if (!iso) return "Jan 2027";
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", month: "short", year: "numeric" }).format(new Date(iso));
  } catch {
    return "Jan 2027";
  }
}
function dynHost(u) {
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return "the tool's website"; }
}

function dynCardHtml(t) {
  const cat = DYN_TOOL_CATS[t.categories[0]] || null;
  const verdict = DYN_TOOL_VERDICTS[t.verdict] ? t.verdict : "mostly";
  return '<article class="card">' +
    (cat ? '<p class="for">Best for: <!-- -->' + esc(cat.label) + "</p>" : "") +
    '<h3><a href="/tools/' + esc(t.slug) + '">' + esc(t.name) + "</a></h3>" +
    "<p>" + esc(t.tagline) + "</p>" +
    '<div class="row"><span class="pill v-' + verdict + '">' + DYN_TOOL_VERDICTS[verdict] + "</span></div>" +
    '<p class="muted" style="font-size:13px;margin:0">Last checked: <!-- -->' + esc(dynCheckedLabel(t.created_at)) + "</p>" +
    '<div class="row"><a href="/tools/' + esc(t.slug) + '">How to start →</a></div></article>';
}

function dynCardFlight(t) {
  const cat = DYN_TOOL_CATS[t.categories[0]] || null;
  const verdict = DYN_TOOL_VERDICTS[t.verdict] ? t.verdict : "mostly";
  const link = (text) => ["$", "$L17", null, { href: "/tools/" + t.slug, children: text }];
  const children = [];
  if (cat) children.push(["$", "p", null, { className: "for", children: ["Best for: ", cat.label] }]);
  children.push(["$", "h3", null, { children: link(t.name) }]);
  children.push(["$", "p", null, { children: t.tagline }]);
  children.push(["$", "div", null, { className: "row", children: ["$", "span", null, { className: "pill v-" + verdict, children: DYN_TOOL_VERDICTS[verdict] }] }]);
  children.push(["$", "p", null, { className: "muted", style: { fontSize: 13, margin: 0 }, children: ["Last checked: ", dynCheckedLabel(t.created_at)] }]);
  children.push(["$", "div", null, { className: "row", children: link("How to start →") }]);
  return ["$", "article", t.slug, { className: "card", children }];
}

const DYN_FLIGHT_RE = /self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g;
function dynEditFlight(html, edit) {
  const pushes = [];
  let full = "";
  let m;
  DYN_FLIGHT_RE.lastIndex = 0;
  while ((m = DYN_FLIGHT_RE.exec(html)) !== null) {
    let decoded;
    try { decoded = JSON.parse(m[1]); } catch { return html; }
    pushes.push({ start: m.index, end: m.index + m[0].length, from: full.length, to: full.length + decoded.length, decoded });
    full += decoded;
  }
  if (!pushes.length) return html;
  const edits = [];
  edit(full, (at, removeLen, insert) => edits.push({ at, removeLen, insert }));
  if (!edits.length) return html;
  const byPush = new Map();
  for (const e of edits) {
    const idx = pushes.findIndex((p) => e.at >= p.from && e.at + e.removeLen <= p.to);
    if (idx === -1) return html;
    if (!byPush.has(idx)) byPush.set(idx, []);
    byPush.get(idx).push(e);
  }
  let out = html;
  for (const idx of [...byPush.keys()].sort((a, b) => b - a)) {
    const p = pushes[idx];
    let d = p.decoded;
    for (const e of byPush.get(idx).sort((a, b) => b.at - a.at)) {
      const s = e.at - p.from;
      d = d.slice(0, s) + e.insert + d.slice(s + e.removeLen);
    }
    out = out.slice(0, p.start) + "self.__next_f.push([1," + JSON.stringify(d) + "])" + out.slice(p.end);
  }
  return out;
}

function dynMatchBracket(full, s) {
  let depth = 0, inStr = false, esc2 = false;
  for (let i = s; i < full.length; i++) {
    const ch = full[i];
    if (inStr) {
      if (esc2) esc2 = false;
      else if (ch === "\\") esc2 = true;
      else if (ch === '"') inStr = false;
    } else if (ch === '"') inStr = true;
    else if (ch === "[" || ch === "{") depth++;
    else if (ch === "]" || ch === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function dynInjectToolsListing(html, fresh) {
  if (!fresh.length) return html;
  const marker = "</article></div></div></div><!--$-->";
  if (html.split(marker).length !== 2) return html;
  html = html.replace(marker, "</article>" + fresh.map(dynCardHtml).join("") + marker.slice("</article>".length));
  html = html.replace(/(Showing <!-- -->)(\d+)(<!-- --> of <!-- -->)(\d+)(<!-- --> tools)/, (all, a, n1, b, n2, c) => a + (Number(n1) + fresh.length) + b + (Number(n2) + fresh.length) + c);
  return dynEditFlight(html, (full, add) => {
    const i = full.indexOf('{"tools":[');
    if (i === -1) return;
    const s = full.indexOf("[", i);
    const e = dynMatchBracket(full, s);
    if (e === -1) return;
    let arr;
    try { arr = JSON.parse(full.slice(s, e + 1)); } catch { return; }
    const have = new Set(arr.map((t) => t && t.slug));
    const addTools = fresh.filter((t) => !have.has(t.slug)).map((t) => ({
      slug: t.slug, name: t.name, url: t.url, categories: t.categories, tagline: t.tagline, what: t.what || t.tagline,
      start: t.start, freePlan: t.free_plan, verdict: DYN_TOOL_VERDICTS[t.verdict] ? t.verdict : "mostly", verdictNote: t.verdict_note,
      sourceUrl: t.source_url, pick: t.pick, affiliateUrl: null,
    }));
    if (!addTools.length) return;
    add(e, 0, (arr.length ? "," : "") + addTools.map((t) => JSON.stringify(t)).join(","));
  });
}

function dynInjectCategoryListing(html, fresh) {
  if (!fresh.length) return html;
  const marker = '</article></div><div class="prose"><section class="faq"';
  if (html.split(marker).length !== 2) return html;
  html = html.replace(marker, "</article>" + fresh.map(dynCardHtml).join("") + marker.slice("</article>".length));
  return dynEditFlight(html, (full, add) => {
    const key = '"className":"grid","children":[';
    const g = full.indexOf(key);
    if (g === -1) return;
    const s = g + key.length - 1;
    const e = dynMatchBracket(full, s);
    if (e === -1) return;
    const addCards = fresh.filter((t) => !full.includes('"href":"/tools/' + t.slug + '"'));
    if (!addCards.length) return;
    add(e, 0, (full[e - 1] === "[" ? "" : ",") + addCards.map((t) => JSON.stringify(dynCardFlight(t))).join(","));
  });
}

async function dynServeListing(request, env, url, ctx, kind, cat) {
  const asset = await env.ASSETS.fetch(request);
  if (asset.status === 404 || (request.method !== "GET" && request.method !== "HEAD")) return asset;
  const ct = asset.headers.get("content-type") || "";
  if (!asset.ok || !ct.includes("text/html")) return asset;
  const base = await fixFlightHtmlResponse(asset, url.pathname.replace(/\/+$/, "") || "/");
  let fresh = [];
  try {
    const r = await dynNewTools(env, url.origin);
    fresh = kind === "tools" ? r.fresh : r.fresh.filter((t) => t.categories.includes(cat));
    const pageHtml = await base.clone().text();
    fresh = fresh.filter((t) => !pageHtml.includes('href="/tools/' + t.slug + '"'));
  } catch (e) {
    try { await logError(env, "dynamic_tools_listing", e); } catch {}
  }
  if (!fresh.length) return base;
  let html = await base.text();
  html = kind === "tools" ? dynInjectToolsListing(html, fresh) : dynInjectCategoryListing(html, fresh);
  const headers = new Headers(base.headers);
  headers.delete("content-length");
  headers.delete("etag");
  headers.set("cache-control", "public, max-age=0, s-maxage=" + DYN_TOOL_TTL);
  return new Response(request.method === "HEAD" ? null : html, { status: 200, headers });
}

function dynRenderToolMain(t, all, staticSlugs) {
  const catSlug = t.categories.find((c) => DYN_TOOL_CATS[c]) || "";
  const cat = DYN_TOOL_CATS[catSlug] || null;
  const verdict = DYN_TOOL_VERDICTS[t.verdict] ? t.verdict : "mostly";
  const pageUrl = "https://aikitstart.com/tools/" + t.slug;
  const host = dynHost(t.url);
  const steps = t.start.length ? t.start : ["Open " + host + " in your browser.", "Look for the free option or free trial before you sign up or pay.", "Try it with one real task, and check the tool's own pricing page before upgrading."];
  const note = t.verdict_note || "Free-plan details supplied by the maker; verify on their site.";
  const freePlan = t.free_plan || "Check the tool's website for current plans.";
  const checked = dynCheckedLabel(t.created_at);
  const related = all.filter((e) => e.slug !== t.slug && staticSlugs.has(e.slug) && catSlug && e.categories.includes(catSlug)).slice(0, 3);
  const ld = [
    { "@context": "https://schema.org", "@type": "SoftwareApplication", name: t.name, description: t.tagline, url: pageUrl, applicationCategory: cat ? cat.label : "AI tool", operatingSystem: "Web", sameAs: t.url, isAccessibleForFree: verdict !== "no" },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://aikitstart.com" },
      ...(cat ? [{ "@type": "ListItem", position: 2, name: cat.label, item: "https://aikitstart.com/category/" + catSlug }] : []),
      { "@type": "ListItem", position: cat ? 3 : 2, name: t.name, item: pageUrl },
    ] },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [
      { "@type": "Question", name: "Is " + t.name + " free?", acceptedAnswer: { "@type": "Answer", text: note + " " + freePlan } },
      { "@type": "Question", name: "How do I start with " + t.name + "?", acceptedAnswer: { "@type": "Answer", text: steps[0] } },
      { "@type": "Question", name: "Where can I check " + t.name + "'s current pricing?", acceptedAnswer: { "@type": "Answer", text: "On " + t.name + "'s own pricing page, linked from this page. Plans change often, so always confirm before you pay." } },
    ] },
  ];
  const faq = '<section class="faq" aria-label="Common questions"><h2>Common questions</h2>' +
    "<details><summary>Is " + esc(t.name) + " free?</summary><p>" + esc(note) + " " + esc(freePlan) + "</p></details>" +
    "<details><summary>How do I start with " + esc(t.name) + "?</summary><p>" + esc(steps[0]) + "</p></details>" +
    "<details><summary>Where can I check " + esc(t.name) + "&#x27;s current pricing?</summary><p>On " + esc(t.name) + "&#x27;s own pricing page, linked from this page. Plans change often, so always confirm before you pay.</p></details></section>";
  return '<main class="wrap"><div class="prose">' +
    ld.map((o) => '<script type="application/ld+json">' + safeJsonLd(o) + "</script>").join("") +
    '<p class="crumbs"><a href="/">Home</a> / ' + (cat ? '<a href="/category/' + esc(catSlug) + '">' + esc(cat.label) + "</a>" : '<a href="/tools">All tools</a>') + "</p>" +
    (cat ? '<p class="for">Best for: <!-- -->' + esc(cat.best) + "</p>" : "") +
    "<h1>" + esc(t.name) + "</h1>" +
    '<p class="muted" style="font-size:19px">' + esc(t.tagline) + "</p>" +
    '<div class="row"><span class="pill v-' + verdict + '">' + DYN_TOOL_VERDICTS[verdict] + '</span><a class="btn" href="/go/' + esc(t.slug) + '" rel="sponsored ugc nofollow">Open <!-- -->' + esc(t.name) + "<!-- --> ↗</a></div>" +
    "<h2>What it is</h2><p>" + esc(t.what || t.tagline) + "</p>" +
    "<h2>How to start in 5 minutes</h2><ol>" + steps.map((s) => "<li>" + esc(s) + "</li>").join("") + "</ol>" +
    '<h2>Is the free plan enough?</h2><div class="box"><p><b>' + esc(note) + "</b></p><p>" + esc(freePlan) + "</p>" +
    '<p class="muted" style="font-size:14px">Source: <a href="' + esc(t.source_url || t.url) + '" rel="nofollow noopener" target="_blank">' + esc(t.name) + "<!-- -->&#x27;s own pricing page</a>, checked <!-- -->" + esc(checked) + "<!-- -->. Plans change; confirm before you pay.</p></div>" +
    (related.length ? '<h2>Similar tools</h2><div class="grid">' + related.map(dynCardHtml).join("") + "</div>" : "") +
    faq +
    "</div><!--$--><!--/$--></main>";
}

const DYN_TOOL_UI_SCRIPT = '<script>document.addEventListener("click",function(e){' +
  'var m=e.target.closest&&e.target.closest(".menuBtn");if(m){var nav=document.getElementById("main-nav");if(nav){var open=nav.classList.toggle("open");m.setAttribute("aria-expanded",String(open));}return;}' +
  'var c=e.target.closest&&e.target.closest(".sbar button");if(c){var bar=c.closest(".sbar");if(bar)bar.remove();}' +
  '});</script>';

async function dynServeToolPage(request, env, url, ctx, slug) {
  let data;
  try {
    data = await dynNewTools(env, url.origin);
  } catch {
    return null;
  }
  const t = data.fresh.find((x) => x.slug === slug);
  if (!t) return null;
  const tplRes = await env.ASSETS.fetch(new Request(new URL("/tools/speechify", url.origin)));
  if (!tplRes.ok) return null;
  let html = await tplRes.text();
  const staticSlugs = new Set(data.all.filter((x) => !data.fresh.includes(x)).map((x) => x.slug));
  const a = html.indexOf('<main class="wrap">');
  const b = html.indexOf("</main>", a);
  if (a === -1 || b === -1) return null;
  html = html.slice(0, a) + dynRenderToolMain(t, data.all, staticSlugs) + html.slice(b + "</main>".length);
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/g, (all, attrs) => (/application\/ld\+json/.test(attrs) ? all : ""));
  html = html.replace(/<link rel="preload" as="script"[^>]*>/g, "");
  const title = "Is " + t.name + " free? What it is and how to start | AI Starter Kit";
  const desc = t.tagline + " How to start in 5 minutes and whether " + t.name + "'s free plan is enough.";
  const pageUrl = "https://aikitstart.com/tools/" + t.slug;
  const og = "https://aikitstart.com/opengraph-image";
  html = html.replace(/<title>[^<]*<\/title>/, "<title>" + esc(title) + "</title>");
  const setMeta = (attr, key, value) => {
    const re = new RegExp('<meta ' + attr + '="' + key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '" content="[^"]*"/?>');
    html = html.replace(re, '<meta ' + attr + '="' + key + '" content="' + esc(value) + '"/>');
  };
  setMeta("name", "description", desc);
  setMeta("property", "og:title", title);
  setMeta("property", "og:description", desc);
  setMeta("property", "og:url", pageUrl);
  setMeta("property", "og:image", og);
  setMeta("name", "twitter:title", title);
  setMeta("name", "twitter:description", desc);
  setMeta("name", "twitter:image", og);
  html = html.replace(/<link rel="canonical" href="[^"]*"\/?>/, '<link rel="canonical" href="' + esc(pageUrl) + '"/>');
  html = updateCopyrightYear(html);
  html = html.replace("</body>", DYN_TOOL_UI_SCRIPT + "</body>");
  return new Response(request.method === "HEAD" ? null : html, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=" + DYN_TOOL_TTL },
  });
}

async function dynServeSitemap(request, env, url, ctx) {
  const asset = await env.ASSETS.fetch(request);
  if (!asset.ok) return asset;
  let xml = await asset.text();
  try {
    const { fresh } = await dynNewTools(env, url.origin);
    const add = fresh.filter((t) => !xml.includes("<loc>https://aikitstart.com/tools/" + t.slug + "</loc>"));
    if (!xml.includes("<loc>https://aikitstart.com/tool-finder</loc>") && xml.includes("</urlset>")) {
      xml = xml.replace("</urlset>", "<url><loc>https://aikitstart.com/tool-finder</loc><lastmod>2027-01-02</lastmod></url></urlset>");
    }
    if (add.length && xml.includes("</urlset>")) {
      xml = xml.replace("</urlset>", add.map((t) => "<url><loc>https://aikitstart.com/tools/" + esc(t.slug) + "</loc></url>").join("") + "</urlset>");
    }
  } catch {}
  const headers = new Headers(asset.headers);
  headers.delete("content-length");
  headers.delete("etag");
  return new Response(request.method === "HEAD" ? null : xml, { status: asset.status, headers });
}

async function dynWithEdgeCache(request, ctx, build) {
  if (request.method !== "GET") return build();
  const cache = caches.default;
  const key = new Request("https://aikitstart.com" + new URL(request.url).pathname + "?__dyntools=2", { method: "GET" });
  try {
    const hit = await cache.match(key);
    if (hit) return hit;
  } catch {}
  const res = await build();
  if (res && res.status === 200) {
    const copy = res.clone();
    const headers = new Headers(copy.headers);
    headers.set("cache-control", "public, max-age=" + DYN_TOOL_TTL);
    const stored = new Response(copy.body, { status: 200, headers });
    if (ctx && ctx.waitUntil) ctx.waitUntil(cache.put(key, stored).catch(() => {}));
  }
  return res;
}


const restoredWorker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const rawPath = url.pathname;
    const path = rawPath.replace(/\/+$/, "") || "/";
    const q = url.searchParams;

    const isLocal = url.hostname === "127.0.0.1" || url.hostname === "localhost";
    if ((!isLocal && url.protocol === "http:") || url.hostname === "www.aikitstart.com") {
      url.protocol = "https:";
      if (url.hostname === "www.aikitstart.com") url.hostname = "aikitstart.com";
      return Response.redirect(url.toString(), PERMANENT);
    }

    // Fast path for immutable static assets, sitemaps, icons
    if (
      rawPath.startsWith("/_next/") ||
      (rawPath.startsWith("/sitemaps/") && rawPath !== "/sitemaps/0.xml") ||
      rawPath === "/sitemap.xml" ||
      rawPath === "/robots.txt" ||
      (/\.(css|js|png|jpg|jpeg|webp|svg|ico|woff2?|txt|xml|json)$/i.test(rawPath) && rawPath !== "/sitemaps/0.xml")
    ) {
      return env.ASSETS.fetch(request);
    }

    // Redirects
    if (EXACT.has(path)) return redirect(url, EXACT.get(path));
    if (path === "/search") return redirect(url, q.get("q") ? "/prompts/search?q=" + encodeURIComponent(q.get("q")) : "/prompts/search");
    if (path === "/prompts" && q.get("q")) return redirect(url, "/prompts/search?q=" + encodeURIComponent(q.get("q")));
    if (path === "/prompts" && /^[a-z0-9-]+$/.test(q.get("group") || "")) return redirect(url, "/prompts/groups/" + q.get("group"));
    if (path === "/prompts" && q.has("cursor")) return redirect(url, "/prompts");

    let m;
    if ((m = path.match(/^\/prompts\/groups\/([a-z0-9-]+)\/1$/))) return redirect(url, "/prompts/groups/" + m[1]);
    if ((m = path.match(/^\/prompts\/(?!groups(?:\/|$))([^/]+)\/p\/1$/))) return redirect(url, "/prompts/" + m[1]);
    if ((m = path.match(/^\/prompts\/(?!groups(?:\/|$))([^/]+)\/more$/))) return redirect(url, "/prompts/" + m[1] + "/p/2");
    if ((m = path.match(/^\/prompts\/(?!groups(?:\/|$))([^/]+)$/)) && q.has("page")) {
      const page = q.get("page");
      return redirect(url, page === "1" ? path : /^([2-9]|[1-9][0-9]+)$/.test(page) ? path + "/p/" + page : path);
    }

    // Dynamic search page
    if (path === "/prompts/search" && (q.get("q") || "").trim()) {
      return handleSearchPage(request, env, url, ctx);
    }

    // Outbound /go/<slug> redirects with non-blocking click logging
    if (path.startsWith("/go/")) {
      const slug = path.slice(4).toLowerCase();
      const map = await env.ASSETS.fetch(new Request(new URL("/go-map.json", url)));
      const table = map.ok ? await map.json() : {};
      let target = table[slug];
      if (!target && env.DATABASE_URL && /^[a-z0-9-]{2,60}$/.test(slug)) {
        try {
          const rows = await sqlQuery(env, "select url from entries where slug = $1 and status = 'published' limit 1", [slug], 2000);
          if (rows[0]?.url) target = rows[0].url;
        } catch {}
      }
      if (!target) target = new URL("/prompts/search?q=" + encodeURIComponent(slug), url).toString();
      if (env.DATABASE_URL && !/bot|crawl|spider|headless/i.test(request.headers.get("user-agent") || "")) {
        ctx.waitUntil(
          sqlQuery(env, "insert into sponsor_clicks (slug, referrer) values ($1, $2)", [slug.slice(0, 60), (request.headers.get("referer") || "").slice(0, 300) || null], 3000).catch(() => {}),
        );
      }
      return new Response(null, { status: 302, headers: { location: target, "x-robots-tag": "noindex" } });
    }

    // Dynamic API routes
    if (path === "/api/health" && request.method === "GET") return handleHealth(env);
    if (path === "/api/subscribe" && request.method === "POST") return handleSubscribe(request, env);
    if (path === "/api/contact" && request.method === "POST") return handleContact(request, env);
    if (path === "/api/submit" && request.method === "POST") return handleSubmit(request, env);
    if (path === "/api/submit-prompt" && request.method === "POST") return handleSubmitPrompt(request, env);
    if (path === "/api/inquiry" && request.method === "POST") return handleInquiry(request, env);
    if (path === "/api/category-requests" && request.method === "POST") return handleCategoryRequest(request, env);
    if (path === "/api/open/search" && (request.method === "GET" || request.method === "OPTIONS")) return handleOpenSearch(request, env, url, ctx);
    if (path === "/api/open/categories" && (request.method === "GET" || request.method === "OPTIONS")) return handleOpenCategories(request, env);
    {
      const openPromptMatch = path.match(/^\/api\/open\/prompts\/([^/]+)$/);
      if (openPromptMatch && (request.method === "GET" || request.method === "OPTIONS")) return handleOpenCategoryPrompts(request, env, url, ctx, openPromptMatch[1]);
    }
    if (path === "/api/mcp" && (request.method === "GET" || request.method === "POST" || request.method === "OPTIONS")) return handleMcp(request, env, url, ctx);
    if (path === "/api/pv" && request.method === "POST") return handlePv(request, env, ctx);
    if (path.startsWith("/api/admin/")) return handleAdmin(request, env, url, path);
    {
      const pdfMatch = path.match(/^\/api\/prompts\/([^/]+)\/pdf$/);
      if (pdfMatch && (request.method === "GET" || request.method === "HEAD")) return handleCategoryPdf(request, env, pdfMatch[1]);
    }
    if (path === "/api/cron/newsletter" && (request.method === "GET" || request.method === "POST")) return handleNewsletterCron(request, env);

    if (path.startsWith("/api/") || path.startsWith("/admin")) {
      if (request.method === "GET" || request.method === "HEAD") {
        const asset = await env.ASSETS.fetch(request);
        if (asset.status !== 404) return asset;
      }
      return new Response("This feature is temporarily unavailable while the site runs in fallback mode.", {
        status: 503,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    // Category pagination: serve snapshot if present (with Flight fix), else render from DB
    if ((m = path.match(/^\/prompts\/(?!groups(?:\/|$))([a-z0-9-]+)\/p\/(\d+)$/))) {
      const asset = await env.ASSETS.fetch(request);
      if (asset.status !== 404) {
        const act = asset.headers.get("content-type") || "";
        return asset.ok && act.includes("text/html") ? fixFlightHtmlResponse(asset, path) : asset;
      }
      return handleDynamicCategoryPage(request, env, url, ctx, m[1], Number(m[2]));
    }

    // Category page: serve snapshot if present (with Flight fix), else render from DB (real 404 if hidden/missing)
    if ((m = path.match(/^\/prompts\/(?!groups(?:\/|$)|search$|saved$|generator$)([a-z0-9-]+)$/))) {
      const asset = await env.ASSETS.fetch(request);
      if (asset.status !== 404) {
        const act = asset.headers.get("content-type") || "";
        return asset.ok && act.includes("text/html") ? fixFlightHtmlResponse(asset, path) : asset;
      }
      return handleDynamicCategoryPage(request, env, url, ctx, m[1], 1);
    }

    // Approved DB tools that have no static page yet (2 Jan 2027)
    if (path === "/sitemaps/0.xml" && (request.method === "GET" || request.method === "HEAD")) {
      return dynWithEdgeCache(request, ctx, () => dynServeSitemap(request, env, url, ctx));
    }
    if (path === "/tools" && (request.method === "GET" || request.method === "HEAD")) {
      return dynWithEdgeCache(request, ctx, () => dynServeListing(request, env, url, ctx, "tools", ""));
    }
    if ((m = path.match(/^\/category\/([a-z0-9-]+)$/)) && (request.method === "GET" || request.method === "HEAD")) {
      const catSlug = m[1];
      return dynWithEdgeCache(request, ctx, () => dynServeListing(request, env, url, ctx, "category", catSlug));
    }
    if ((m = path.match(/^\/tools\/([a-z0-9-]+)$/)) && (request.method === "GET" || request.method === "HEAD")) {
      const toolSlug = m[1];
      const toolAsset = await env.ASSETS.fetch(request);
      if (toolAsset.status !== 404) {
        const tact = toolAsset.headers.get("content-type") || "";
        return toolAsset.ok && tact.includes("text/html") ? fixFlightHtmlResponse(toolAsset, path) : toolAsset;
      }
      const dyn = await dynWithEdgeCache(request, ctx, async () => (await dynServeToolPage(request, env, url, ctx, toolSlug)) || new Response(null, { status: 404, headers: { "x-dyn-miss": "1" } }));
      if (dyn.headers.get("x-dyn-miss") !== "1") return dyn;
      return serveNotFound(env, url);
    }

    const res = await env.ASSETS.fetch(request);
    const ct = res.headers.get("content-type") || "";
    // /prompts/search (no query) is stored as application/octet-stream but is HTML.
    const looksHtml = ct.includes("text/html") || (path === "/prompts/search" && (ct.includes("octet-stream") || ct === ""));
    if (res.ok && looksHtml) {
      return fixFlightHtmlResponse(res, path);
    }
    return res;
  },
};

// Restore the indexing behavior used at the Cloudflare cutover.
const REAL_INDEXING_HOSTS = new Set(["aikitstart.com", "www.aikitstart.com"]);
export default {
  ...restoredWorker,
  async fetch(request, env, ctx) {
    let res = await restoredWorker.fetch(request, env, ctx);
    if (res.status === 101 || res.webSocket) return res;
    const url = new URL(request.url);
    const headers = new Headers(res.headers);
    if (!REAL_INDEXING_HOSTS.has(url.hostname.toLowerCase())) {
      headers.set("X-Robots-Tag", "noindex");
    } else if (!url.pathname.startsWith("/gift/download/")) {
      const tag = headers.get("X-Robots-Tag");
      if (tag && tag.trim().toLowerCase() === "noindex") headers.delete("X-Robots-Tag");
    }
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  },
  // Weekly newsletter: cron trigger "30 3 * * 1" (Monday 03:30 UTC = 09:00 IST), same as the old Vercel cron.
  async scheduled(event, env, ctx) {
    const run = runNewsletterJob(env, "cron:" + (event?.cron || "")).then(
      (r) => console.log("newsletter cron result", JSON.stringify(r.body)),
      (e) => console.error("newsletter cron failed", String(e?.message || e)),
    );
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(run);
    else await run;
  },
};


// ---------------------------------------------------------------------------
// Gap fixes prepared 31 Dec 2026 (not deployed until Shenick approves).
// ---------------------------------------------------------------------------

// --- Category PDF downloads -------------------------------------------------
// On Vercel, /api/prompts/<category>/pdf generated the PDF on each request with
// pdf-lib (app/api/prompts/[category]/pdf/route.ts). That takes ~0.6-1.1 s of CPU
// per category, far above the Workers Free limit of 10 ms CPU per request, so the
// same PDFs are prebuilt on the box (build-pdfs-fast.mjs, same lib/category-pdf.ts)
// and stored as static files named /pdf/<slug>.pdf. They are read from the PDFS
// service binding (a separate assets-only Worker "aikitstart-pdfs") or, if the
// files were added to this Worker's own assets, from env.ASSETS.
const PDF_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Hand-written categories that exist only in the repo fallback, not in the database.
const PDF_LOCAL_ONLY_SLUGS = new Set(["festival-offer-post", "vehicle-service-schedule"]);

function pdfText(body, status) {
  return new Response(body, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

function pdfDownloadName(slug) {
  const safe = slug.toLowerCase().replace(/[^a-z0-9-]+/g, "").slice(0, 80) || "category";
  return "aikitstart-" + safe + "-prompts.pdf";
}

async function fetchPrebuiltPdf(request, env, slug) {
  const target = new URL("/pdf/" + slug + ".pdf", "https://pdfs.internal");
  const init = { method: request.method === "HEAD" ? "HEAD" : "GET" };
  if (env.PDFS && typeof env.PDFS.fetch === "function") {
    try {
      const r = await env.PDFS.fetch(new Request(target, init));
      if (r.status !== 404) return r;
    } catch (e) {
      console.error("pdf: PDFS binding failed", String(e?.message || e));
    }
  }
  if (env.ASSETS && typeof env.ASSETS.fetch === "function") {
    const r = await env.ASSETS.fetch(new Request(new URL("/pdf/" + slug + ".pdf", request.url), init));
    const ct = r.headers.get("content-type") || "";
    // A missing asset falls through to the 404 page (HTML); only accept a real PDF file.
    if (r.ok && !ct.includes("text/html")) return r;
  }
  return null;
}

async function categoryIsPublic(env, slug) {
  if (PDF_LOCAL_ONLY_SLUGS.has(slug)) return true;
  if (!env.DATABASE_URL) return null;
  try {
    const rows = await sqlQuery(
      env,
      "select 1 as ok from prompt_categories where slug = $1 and parent_slug is not null and prompt_count >= " + COMPLETE_PROMPT_COUNT + " and free_count >= " + COMPLETE_FREE_COUNT + " and hidden_at is null limit 1",
      [slug],
      4000,
    );
    return rows.length > 0;
  } catch {
    return null;
  }
}

async function handleCategoryPdf(request, env, rawSlug) {
  let slug = rawSlug;
  try { slug = decodeURIComponent(rawSlug); } catch {}
  slug = slug.toLowerCase();
  if (!PDF_SLUG.test(slug) || slug.length > 80) return pdfText("Category not found\n", 404);
  const found = await fetchPrebuiltPdf(request, env, slug);
  if (found) {
    const cache = "public, s-maxage=86400, stale-while-revalidate=604800";
    const headers = new Headers({
      "content-type": "application/pdf",
      "content-disposition": 'attachment; filename="' + pdfDownloadName(slug) + '"',
      "cache-control": cache,
      "cdn-cache-control": cache,
      "x-content-type-options": "nosniff",
    });
    const len = found.headers.get("content-length");
    if (len) headers.set("content-length", len);
    return new Response(request.method === "HEAD" ? null : found.body, { status: 200, headers });
  }
  const visible = await categoryIsPublic(env, slug);
  if (visible === false) return pdfText("Category not found\n", 404);
  return pdfText("These prompts are taking too long to load. Please try again.\n", 503);
}

// --- Weekly newsletter ------------------------------------------------------
// Port of app/api/cron/newsletter/route.ts + newsletter/template.ts + newsletter/issues.ts.
const NEWSLETTER_ISSUES = [
  {
    number: 1,
    trickTitle: "Turn a messy voice note into a neat to-do list",
    trickSteps: [
      "Open ChatGPT, Claude or Gemini on your phone.",
      "Tap the microphone and ramble everything on your mind for a minute.",
      "Type: \"Turn that into a to-do list grouped by today, this week and later. Keep each item under 8 words.\"",
      "Copy the list into your notes app. Done.",
    ],
    picks: [
      { name: "Gamma", slug: "gamma", line: "type a topic, get a slide deck in a minute." },
      { name: "Perplexity", slug: "perplexity", line: "answers with clickable sources, so you can check facts." },
      { name: "Gemini Notebook", slug: "gemini-notebook", line: "upload your notes and get quiz questions or a spoken summary." },
      { name: "CapCut", slug: "capcut", line: "free video editor with templates and auto-captions." },
      { name: "Suno", slug: "suno", line: "describe a song and it writes and sings it." },
    ],
    sponsor: null,
  },
  {
    number: 2,
    trickTitle: "Write a job application email in 5 minutes",
    trickSteps: [
      "Open ChatGPT on your phone — the free plan is enough.",
      "Paste the job ad, then add two lines about you: your work and your city.",
      "Type: \"Write a short job application email in simple English, under 120 words, polite and clear, for this job.\"",
      "Paste the result into Grammarly (free) and fix the mistakes it shows.",
      "Read it once out loud. Change any word you would not say yourself, then send.",
    ],
    picks: [
      { name: "ChatGPT", slug: "chatgpt", line: "write the first draft of an email, message or application in simple English." },
      { name: "Grammarly", slug: "grammarly", line: "paste your draft in and it catches spelling and grammar mistakes." },
      { name: "QuillBot", slug: "quillbot", line: "rewrite a stiff sentence in simpler words." },
      { name: "Canva", slug: "canva", line: "make a clean one-page resume with free templates." },
      { name: "Notion", slug: "notion", line: "keep a simple list of jobs you applied to, with dates and replies." },
    ],
    sponsor: null,
  },
  {
    number: 3,
    trickTitle: "Summarise any long message in 5 simple lines",
    trickSteps: [
      "Copy the long message, article or notice you want to understand.",
      "Open Claude or Google Gemini on your phone — the free plan is enough.",
      "Paste the text, then type: \"Summarise this in 5 simple lines in easy English.\"",
      "Still not clear? Ask: \"Explain it like I am 12 years old.\"",
      "Save the short version in your notes app — and check any dates, amounts or names against the original before you act on them.",
    ],
    picks: [
      { name: "Claude", slug: "claude", line: "paste a long message and ask for a 5-line summary in simple English." },
      { name: "Google Gemini", slug: "gemini", line: "free, and it can read long PDFs and web pages for you." },
      { name: "Mistral", slug: "mistral", line: "a free chatbot that gives short, plain answers." },
      { name: "Google AI Studio", slug: "google-ai-studio", line: "free, and it handles very long documents." },
      { name: "Khanmigo", slug: "khanmigo", line: "ask it to explain any difficult paragraph in simple words, like a patient teacher." },
    ],
    sponsor: null,
  },
  {
    "number": 6,
    "trickTitle": "Turn a New Year goal into a simple 7-day plan",
    "trickSteps": [
      "Pick one thing you want to learn or change this year, like cooking a new dish or using AI at work.",
      "Open ChatGPT or Google Gemini on your phone. The free plan is enough.",
      "Type your goal, then add: \"Make a 7-day plan for a beginner. Give me one task a day that takes no more than 10 minutes. Use simple English.\"",
      "Ask: \"Make day one even easier, and tell me what to do if I miss a day.\"",
      "Do the first task today, and save the plan in your notes app."
    ],
    "picks": [
      {
        "name": "ChatGPT",
        "slug": "chatgpt",
        "line": "turn your goal into a short daily plan."
      },
      {
        "name": "Google Gemini",
        "slug": "gemini",
        "line": "ask for a beginner-friendly plan in simple English."
      },
      {
        "name": "Goblin Tools",
        "slug": "goblin-tools",
        "line": "break a big task into smaller steps."
      },
      {
        "name": "Gemini Notebook",
        "slug": "gemini-notebook",
        "line": "upload your notes and create quiz questions or a spoken summary."
      },
      {
        "name": "Notion",
        "slug": "notion",
        "line": "save your plan and tick off each day as you go."
      }
    ],
    "sponsor": null
  },
];

function newsletterEscape(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function renderNewsletterIssue(i) {
  const u = (p) => i.siteUrl + p + (p.includes("?") ? "&" : "?") + "utm_source=newsletter&utm_medium=email&utm_campaign=issue-" + i.number;
  const F = "font-family:Arial,Helvetica,sans-serif;color:#16181d;";
  const sponsorInner = i.sponsor
    ? 'Sponsored by <a href="' + i.siteUrl + "/go/" + i.sponsor.goSlug + '" style="color:#4f46e5;font-weight:bold">' + newsletterEscape(i.sponsor.name) + "</a>: " + newsletterEscape(i.sponsor.line)
    : 'Sponsored by: this spot is open. <a href="' + u("/sponsor") + '" style="color:#4f46e5;font-weight:bold">Feature your AI tool here</a>.';
  const row = (inner, pad = "0 0 18px 0") => '<tr><td style="padding:' + pad + '">' + inner + "</td></tr>";
  const html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta http-equiv="X-UA-Compatible" content="IE=edge"><title>AI Starter Kit #' + i.number + '</title></head>\n<body style="margin:0;padding:0;background-color:#fbfaf7">\n<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#fbfaf7" style="background-color:#fbfaf7"><tr><td align="center" style="padding-top:24px;padding-bottom:24px;padding-left:16px;padding-right:16px">\n<table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">\n' +
    row('<p style="' + F + 'margin:0;font-size:18px;line-height:24px;font-weight:bold">AI Starter Kit <span style="color:#5b6170;font-weight:normal;font-size:14px">#' + i.number + "</span></p>", "0 0 12px 0") + "\n" +
    row('<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#f5f3ff" style="background-color:#f5f3ff;padding-top:10px;padding-bottom:10px;padding-left:12px;padding-right:12px;' + F + 'font-size:14px;line-height:20px">' + sponsorInner + "</td></tr></table>") + "\n" +
    row('<h1 style="' + F + 'font-size:22px;line-height:28px;margin:0">This week\'s 5-minute trick: ' + newsletterEscape(i.trickTitle) + "</h1>", "0 0 8px 0") + "\n" +
    row('<ol style="' + F + 'padding-left:20px;margin:0;font-size:16px;line-height:24px">' + i.trickSteps.map((s) => '<li style="' + F + 'font-size:16px;line-height:24px">' + newsletterEscape(s) + "</li>").join("") + "</ol>", "0 0 20px 0") + "\n" +
    row('<h2 style="' + F + 'font-size:18px;line-height:24px;margin:0">5 tools worth a look</h2>', "0 0 8px 0") + "\n" +
    row('<ul style="' + F + 'padding-left:20px;margin:0;font-size:16px;line-height:24px">' + i.picks.slice(0, 5).map((p) => '<li style="' + F + 'font-size:16px;line-height:24px"><a href="' + u("/tools/" + p.slug) + '" style="color:#4f46e5;font-weight:bold">' + newsletterEscape(p.name) + "</a>: " + newsletterEscape(p.line) + "</li>").join("") + "</ul>", "0 0 20px 0") + "\n" +
    row('<table cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#4f46e5" style="background-color:#4f46e5;padding-top:10px;padding-bottom:10px;padding-left:16px;padding-right:16px"><a href="' + u("/") + '" style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:20px;color:#ffffff;font-weight:bold;text-decoration:none">Find a tool for your task &rarr;</a></td></tr></table>', "0 0 20px 0") + "\n" +
    row('<p style="font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#5b6170;margin:0">You\'re getting this because you signed up at AI Starter Kit. <a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:#5b6170">Unsubscribe</a>.</p>', "0") + "\n" +
    "</table></td></tr></table></body></html>";
  const text = "AI Starter Kit #" + i.number + "\n\n" + (i.sponsor ? "Sponsored by " + i.sponsor.name + ": " + i.sponsor.line + " " + i.siteUrl + "/go/" + i.sponsor.goSlug : "Sponsored by: this spot is open. " + i.siteUrl + "/sponsor") + "\n\nThis week's 5-minute trick: " + i.trickTitle + "\n" + i.trickSteps.map((s, n) => (n + 1) + ". " + s).join("\n") + "\n\n5 tools worth a look\n" + i.picks.slice(0, 5).map((p) => "- " + p.name + ": " + p.line + " " + i.siteUrl + "/tools/" + p.slug).join("\n") + "\n\nUnsubscribe: {{{RESEND_UNSUBSCRIBE_URL}}}";
  return { subject: "#" + i.number + ": " + i.trickTitle + " (5-minute AI trick)", html, text };
}

function latestNewsletterIssue() {
  return NEWSLETTER_ISSUES[NEWSLETTER_ISSUES.length - 1];
}

// Highest issue number already sent through Resend Broadcasts, including manual sends
// (issues #4 and #5 were sent by hand on 22 and 29 Dec IST and are not in newsletter_sends).
async function highestBroadcastIssueSent(key) {
  const r = await fetch("https://api.resend.com/broadcasts", { headers: { authorization: "Bearer " + key } });
  if (!r.ok) throw new Error("could not list Resend broadcasts: HTTP " + r.status);
  const j = await r.json().catch(() => ({}));
  const list = Array.isArray(j.data) ? j.data : Array.isArray(j) ? j : [];
  let highest = 0;
  for (const b of list) {
    if (String(b.status || "").toLowerCase() !== "sent") continue;
    const m = String(b.name || "").match(/#\s*(\d+)/) || String(b.subject || "").match(/^\s*#\s*(\d+)/);
    if (m) highest = Math.max(highest, Number(m[1]));
  }
  return highest;
}

async function runNewsletterJob(env, trigger) {
  const done = (body, status = 200) => ({ body, status });
  if (!env.DATABASE_URL) return done({ error: "database not configured" }, 503);
  const key = env.RESEND_API_KEY;
  const audience = env.RESEND_AUDIENCE_ID || env.RESEND_SEGMENT_ID || DEFAULT_RESEND_SEGMENT_ID;
  if (!key || !audience) return done({ error: "newsletter cron not configured (RESEND_API_KEY or RESEND_AUDIENCE_ID missing)" }, 503);
  try {
    const issue = latestNewsletterIssue();
    const sent = await sqlQuery(env, "select id from newsletter_sends where issue_number = $1", [issue.number]);
    if (sent.length > 0) return done({ ok: true, skipped: "already-sent", issue: issue.number, trigger });
    const highest = await highestBroadcastIssueSent(key);
    if (highest >= issue.number) return done({ ok: true, skipped: "already-sent-broadcast", issue: issue.number, highest_broadcast_issue: highest, trigger });
    const [{ n }] = await sqlQuery(env, "select count(*)::int as n from signups");
    if (Number(n) === 0) return done({ ok: true, skipped: "no-subscribers", issue: issue.number, trigger });
    let sponsor = null;
    try {
      const rows = await sqlQuery(env, "select sponsor_name, go_slug, headline from sponsor_weeks where slot = 'newsletter' and status in ('booked', 'live') and week_start <= current_date and week_end >= current_date order by week_start desc limit 1");
      if (rows[0]) sponsor = { name: rows[0].sponsor_name, goSlug: rows[0].go_slug || "", line: rows[0].headline || "" };
    } catch {}
    const out = renderNewsletterIssue({ ...issue, siteUrl: SITE_URL, sponsor: sponsor || issue.sponsor || null });
    const from = env.NEWSLETTER_FROM || env.NOTIFY_FROM || DEFAULT_NOTIFY_FROM;
    const created = await fetch("https://api.resend.com/broadcasts", {
      method: "POST",
      headers: { authorization: "Bearer " + key, "content-type": "application/json" },
      body: JSON.stringify({ audience_id: audience, segment_id: audience, name: "AI Starter Kit #" + issue.number, from, subject: out.subject, html: out.html, text: out.text }),
    });
    const createdBody = await created.json().catch(() => ({}));
    if (!created.ok || !createdBody.id) {
      await logError(env, "cron_newsletter_create", created.status + " " + JSON.stringify(createdBody).slice(0, 300));
      return done({ error: "could not create the broadcast" }, 502);
    }
    const sentRes = await fetch("https://api.resend.com/broadcasts/" + createdBody.id + "/send", {
      method: "POST",
      headers: { authorization: "Bearer " + key, "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    if (!sentRes.ok) {
      const b = await sentRes.json().catch(() => ({}));
      await logError(env, "cron_newsletter_send", sentRes.status + " " + JSON.stringify(b).slice(0, 300));
      return done({ error: "broadcast created but could not be sent", broadcast_id: createdBody.id }, 502);
    }
    await sqlQuery(env, "insert into newsletter_sends (issue_number, broadcast_id, recipients) values ($1, $2, $3)", [issue.number, createdBody.id, Number(n)]);
    return done({ ok: true, issue: issue.number, broadcast_id: createdBody.id, recipients: Number(n), trigger });
  } catch (e) {
    await logError(env, "cron_newsletter", e);
    return done({ error: "something went wrong" }, 500);
  }
}

// Manual trigger, same contract as Vercel: Authorization: Bearer <CRON_SECRET>.
// Without CRON_SECRET on the Worker nothing can be sent through this URL.
async function handleNewsletterCron(request, env) {
  if (!env.CRON_SECRET) return json({ error: "newsletter cron not configured (CRON_SECRET missing)" }, 503);
  const got = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!got || !timingSafeStrEq(env.CRON_SECRET, got)) return json({ error: "unauthorized" }, 401);
  const r = await runNewsletterJob(env, "http");
  return json(r.body, r.status);
}



// ---------------------------------------------------------------------------
// Reverse-audit fixes (1 Jan 2027 IST): /api/open/categories JSON content-type,
// /api/open/prompts/<slug> CC BY 4.0 endpoint, and /api/mcp JSON-RPC endpoint.
// ---------------------------------------------------------------------------
const OPEN_CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

async function handleOpenCategories(req, env) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: OPEN_CORS });
  const asset = await env.ASSETS.fetch(req);
  if (asset.ok) {
    const body = await asset.text();
    return new Response(body, {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, max-age=300, s-maxage=900",
        ...OPEN_CORS,
      },
    });
  }
  return json({ error: "not found" }, 404, OPEN_CORS);
}

async function handleOpenCategoryPrompts(req, env, url, ctx, rawSlug) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: OPEN_CORS });
  const slug = String(rawSlug || "").trim().toLowerCase();
  if (!/^[a-z0-9-]{2,80}$/.test(slug)) return json({ error: "invalid category" }, 400, OPEN_CORS);

  const cache = caches.default;
  const cached = await cache.match(req);
  if (cached) return cached;

  if (!env.DATABASE_URL) return json({ error: "database not configured" }, 503, OPEN_CORS);
  const rawLimit = Number(url.searchParams.get("limit"));
  const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 50;
  const rawOffset = Number(url.searchParams.get("offset"));
  const offset = Number.isInteger(rawOffset) && rawOffset >= 0 ? Math.min(rawOffset, 5000) : 0;

  try {
    const cats = await sqlQuery(
      env,
      "SELECT slug, name, blurb, prompt_count FROM prompt_categories WHERE slug = $1 AND hidden_at IS NULL AND prompt_count > 0 LIMIT 1",
      [slug],
      8000
    );
    const cat = cats[0];
    if (!cat) return json({ error: "category not found" }, 404, OPEN_CORS);

    const rows = await sqlQuery(
      env,
      "SELECT public_id, title, body FROM prompts WHERE category = $1 AND NOT retired ORDER BY is_free DESC, sort_key ASC, id ASC LIMIT $2 OFFSET $3",
      [slug, limit, offset],
      9000
    );

    const payload = {
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      source: SITE_URL,
      category: {
        slug: cat.slug,
        name: cat.name,
        blurb: cat.blurb || "",
        promptCount: Number(cat.prompt_count || 0),
        url: `${SITE_URL}/prompts/${cat.slug}`,
        pdfUrl: `${SITE_URL}/api/prompts/${cat.slug}/pdf`,
      },
      offset,
      limit,
      prompts: rows.map(p => ({
        id: p.public_id || "",
        title: p.title,
        text: p.body || "",
      })),
    };
    const response = new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, max-age=300, s-maxage=900",
        ...OPEN_CORS,
      },
    });
    ctx.waitUntil(cache.put(req, response.clone()));
    return response;
  } catch (e) {
    await logError(env, "open_category_prompts", e);
    return json({ error: "temporarily unavailable" }, 503, OPEN_CORS);
  }
}

const MCP_TOOLS = [
  {
    name: "search_prompts",
    description: "Search 10M+ free CC BY 4.0 AI prompts on aikitstart.com by keyword.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search term, e.g. 'yoga' or 'resume'" },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 10 },
      },
      required: ["query"],
    },
  },
  {
    name: "get_category_prompts",
    description: "Fetch prompts for a specific category slug on aikitstart.com.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "Category slug, e.g. 'yoga' or 'business'" },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 10 },
      },
      required: ["category"],
    },
  },
  {
    name: "list_categories",
    description: "List featured prompt categories on aikitstart.com.",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", minimum: 1, maximum: 100, default: 25 },
      },
    },
  },
];

async function handleMcp(req, env, url, ctx) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: OPEN_CORS });
  if (req.method === "GET") {
    return json({
      name: "aikitstart",
      version: "1.0.0",
      protocolVersion: "2024-11-05",
      license: "CC BY 4.0",
      source: SITE_URL,
      endpoint: `${SITE_URL}/api/mcp`,
      tools: MCP_TOOLS.map(t => ({ name: t.name, description: t.description })),
    }, 200, OPEN_CORS);
  }

  const rpc = await req.json().catch(() => null);
  if (!rpc || rpc.jsonrpc !== "2.0" || typeof rpc.method !== "string") {
    return json({ jsonrpc: "2.0", id: rpc?.id ?? null, error: { code: -32600, message: "Invalid JSON-RPC request" } }, 400, OPEN_CORS);
  }
  const id = rpc.id ?? null;

  if (rpc.method === "initialize") {
    return json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "aikitstart", version: "1.0.0" },
      },
    }, 200, OPEN_CORS);
  }
  if (rpc.method === "notifications/initialized" || rpc.method === "ping") {
    return json({ jsonrpc: "2.0", id, result: {} }, 200, OPEN_CORS);
  }
  if (rpc.method === "tools/list") {
    return json({ jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } }, 200, OPEN_CORS);
  }
  if (rpc.method === "tools/call") {
    const name = rpc.params?.name;
    const args = rpc.params?.arguments || {};
    try {
      if (name === "search_prompts") {
        const q = String(args.query || "").trim().slice(0, 80);
        const lim = Math.min(Math.max(Number(args.limit) || 10, 1), 50);
        const res = q.length >= 2 ? await dbSearchPromptsAndCats(env, q, lim) : { categories: [], prompts: [] };
        return json({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(res) }] } }, 200, OPEN_CORS);
      }
      if (name === "get_category_prompts") {
        const slug = String(args.category || "").trim().toLowerCase();
        const lim = Math.min(Math.max(Number(args.limit) || 10, 1), 50);
        if (!/^[a-z0-9-]{2,80}$/.test(slug)) {
          return json({ jsonrpc: "2.0", id, result: { isError: true, content: [{ type: "text", text: "Invalid category slug" }] } }, 200, OPEN_CORS);
        }
        const rows = await sqlQuery(env, "SELECT public_id, title, body FROM prompts WHERE category = $1 AND NOT retired ORDER BY is_free DESC, sort_key ASC, id ASC LIMIT $2", [slug, lim], 8000);
        return json({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify({ category: slug, prompts: rows }) }] } }, 200, OPEN_CORS);
      }
      if (name === "list_categories") {
        const lim = Math.min(Math.max(Number(args.limit) || 25, 1), 100);
        const rows = await sqlQuery(env, "SELECT slug, name, prompt_count FROM prompt_categories WHERE hidden_at IS NULL AND prompt_count > 0 ORDER BY prompt_count DESC, name ASC LIMIT $1", [lim], 8000);
        return json({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify({ categories: rows }) }] } }, 200, OPEN_CORS);
      }
      return json({ jsonrpc: "2.0", id, error: { code: -32601, message: "Unknown tool: " + String(name) } }, 404, OPEN_CORS);
    } catch (e) {
      await logError(env, "mcp_" + String(name), e);
      return json({ jsonrpc: "2.0", id, result: { isError: true, content: [{ type: "text", text: "Temporary database error" }] } }, 200, OPEN_CORS);
    }
  }
  return json({ jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found" } }, 404, OPEN_CORS);
}
