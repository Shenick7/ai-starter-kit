import { NextRequest, NextResponse } from "next/server";
import { hasDb, ready, sql, logError } from "@/lib/db";
import { checkEmail } from "@/lib/email";
import { clean, ipHash, OWNER_EMAIL } from "@/lib/util";
import { tooMany } from "@/lib/ratelimit";

const hits = new Map<string, number[]>();
const HOUR = 60 * 60 * 1000;

// Used only when the database limiter can't run, the same way the contact form does it.
function tooManyMemory(ip: string, max = 5) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < HOUR);
  if (recent.length >= max) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}


const OK = "Thanks! Your prompt is in the review queue. We'll email you if it goes live.";

// Prompt submissions reuse the existing messages table (no schema change) and email the owner.
// Nothing is published automatically: every prompt is checked by a person first.
async function emailOwner(subject: string, body: string, replyTo: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    await logError("submit_prompt_email", "RESEND_API_KEY not set");
    return;
  }
  const from = process.env.NOTIFY_FROM || "AI Starter Kit <onboarding@resend.dev>";
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from, to: [OWNER_EMAIL], reply_to: [replyTo], subject, text: body }),
  });
  if (!r.ok) await logError("submit_prompt_email", `${r.status} ${(await r.text().catch(() => "")).slice(0, 300)}`);
}

export async function POST(req: NextRequest) {
  const j = await req.json().catch(() => ({}));
  if (clean(j.website)) return NextResponse.json({ ok: true, message: OK });
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const title = str(j.title);
  const text = str(j.text);
  const useCase = str(j.useCase);
  const name = str(j.name);
  if (!title || title.length > 120) return NextResponse.json({ error: "Please add a title (120 characters or fewer)." }, { status: 400 });
  if (text.length < 40 || text.length > 4000) return NextResponse.json({ error: "Please paste a prompt between 40 and 4000 characters." }, { status: 400 });
  if (useCase.length > 200) return NextResponse.json({ error: "Please keep the use case to 200 characters." }, { status: 400 });
  if (!name || name.length > 100) return NextResponse.json({ error: "Please add the name to credit (100 characters or fewer)." }, { status: 400 });
  if (j.agree !== "yes") return NextResponse.json({ error: "Please tick the box to confirm the prompt is yours to share under CC BY 4.0." }, { status: 400 });
  const chk = await checkEmail(clean(j.email, 254));
  if (!chk.ok) return NextResponse.json({ error: chk.reason }, { status: 400 });

  const head = [
    "[Prompt submission]",
    `Title: ${title}`,
    ...(useCase ? [`Use case: ${useCase}`] : []),
    `Credit as: ${name}`,
    "Agreed: wrote it or may share it; publish under CC BY 4.0 with credit",
  ];
  const body = `${head.join("\n")}\n\n${text}`;

  try {
    const ip = ipHash(req);
    if (hasDb()) {
      await ready();
      if (await tooMany("messages", ip, 5)) return NextResponse.json({ error: "Too many submissions. Try again in an hour." }, { status: 429 });
      await sql()`insert into messages (name, email, message, ip_hash) values (${name}, ${chk.email}, ${body}, ${ip})`;
    } else if (tooManyMemory(ip, 5)) {
      return NextResponse.json({ error: "Too many submissions. Try again in an hour." }, { status: 429 });
    }
    await emailOwner(`New prompt submission: ${title.replace(/[\r\n]+/g, " ")}`, `${body}\n\nFrom: ${name} <${chk.email}>`, chk.email);
    return NextResponse.json({ ok: true, message: OK });
  } catch (e) {
    await logError("submit_prompt", e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
