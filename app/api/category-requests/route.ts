import { NextRequest, NextResponse } from "next/server";
import { hasDb, ready, sql, logError } from "@/lib/db";
import { clean, ipHash } from "@/lib/util";
import { verifyTurnstile } from "@/lib/turnstile";
import { tooMany } from "@/lib/ratelimit";
import { validateTopic, slugifyTopic, MAX_TOPIC_LENGTH } from "@/lib/category-requests";

export async function POST(req: NextRequest) {
  const j = await req.json().catch(() => ({}));
  if (clean(j.website)) return NextResponse.json({ ok: true, message: "Thanks! Your category is in the queue — we'll build it." }); // honeypot
  const ts = await verifyTurnstile(req, j["cf-turnstile-response"]);
  if (!ts.ok) return NextResponse.json({ error: ts.reason }, { status: 400 });
  const topic = clean(j.topic, MAX_TOPIC_LENGTH);
  const chk = validateTopic(topic);
  if (!chk.ok) return NextResponse.json({ error: chk.reason }, { status: 400 });
  if (!hasDb()) return NextResponse.json({ error: "Requests open very soon. Please try again later." }, { status: 503 });
  try {
    await ready();
    const ip = ipHash(req);
    if (await tooMany("category_requests", ip, 5)) return NextResponse.json({ error: "Too many attempts. Try again in an hour." }, { status: 429 });
    const slug = slugifyTopic(topic);
    const [existing] = await sql()`select name from prompt_categories where lower(slug) = lower(${slug}) or lower(name) = lower(${topic}) limit 1`;
    if (existing) return NextResponse.json({ ok: true, message: `Good news — '${existing.name}' already exists. Find it in the library.` });
    const [dup] = await sql()`select id from category_requests where lower(topic) = lower(${topic}) and status = 'new' limit 1`;
    if (dup) return NextResponse.json({ ok: true, message: "Already requested — it's in the queue and we'll build it." });
    const rows = await sql()`insert into category_requests (topic, slug, source, ip_hash) values (${topic}, ${slug}, ${clean(j.source, 60) || "site"}, ${ip}) returning id`;
    if (rows.length === 0) return NextResponse.json({ ok: true, message: "Already requested — it's in the queue and we'll build it." });
    return NextResponse.json({ ok: true, message: "Thanks! Your category is in the queue — we'll build it." });
  } catch (err: any) {
    // 42P01: the category_requests table is not applied yet (the migration
    // runs once after merge). Fail closed, do not create it here.
    if (err?.code === "42P01") return NextResponse.json({ error: "Requests open very soon. Please try again later." }, { status: 503 });
    await logError("category_requests", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
