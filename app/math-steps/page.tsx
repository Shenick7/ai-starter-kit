import Link from "next/link";
import type { Metadata } from "next";
import MathStepsMaker from "@/components/MathStepsMaker";
import { SignupForm } from "@/components/Forms";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";

// Step-by-step maths helper for students. Static; the maker runs in the browser.
const URL = `${SITE_URL}/math-steps`;
const TITLE = "Free Step-by-Step Math Solver Prompt (No Login)";
const DESCRIPTION =
  "Type any maths problem and get a ready prompt that makes ChatGPT, Claude or Gemini solve it step by step, check your working or set practice problems. Free, no login.";
const SHARE_TEXT = `Free step-by-step maths helper: type the problem, get every step explained, or check your own working. No login: ${URL}`;

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | AI Starter Kit` },
  description: DESCRIPTION,
  alternates: { canonical: "/math-steps" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function MathStepsPage() {
  return (
    <div>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: SITE_URL }, { name: "Maths step by step", url: URL }])} />
      <p className="crumbs"><Link href="/">Home</Link> / Maths step by step</p>
      <div className="prose">
        <h1>Solve any maths problem step by step ✏️</h1>
        <p>
          <strong>Free. No login.</strong> Type the problem, choose what you want and tap ChatGPT, Claude or Gemini. Every step comes with a short reason, and the answer is checked at the end.
        </p>
      </div>

      <section id="maker">
        <h2 className="sec">Type your problem</h2>
        <MathStepsMaker />
      </section>

      <div className="prose">
        <h2>Four ways to use it</h2>
        <ul>
          <li><strong>Solve it step by step</strong> when you are stuck and want to see the whole method.</li>
          <li><strong>Check my working</strong> after homework: it stops at your first mistake and lets you finish the rest yourself.</li>
          <li><strong>Practice problems</strong> before a test: five of the same kind, easy to hard, with answers checked when you send yours.</li>
          <li><strong>Explain the idea</strong> when a whole topic feels confusing, not just one question.</li>
        </ul>
        <h2>Use it to learn, not just to copy</h2>
        <ul>
          <li>Try the problem yourself first, then use &quot;Check my working&quot;.</li>
          <li>AI can still slip on arithmetic. The check at the end puts the answer back into the problem, so read it.</li>
          <li>For a long word problem, type it exactly as it is in your book.</li>
        </ul>
        <h2>Send this to a friend with exams coming</h2>
        <p>
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
        </p>
        <section className="signup">
          <h2>Get one AI study trick a week</h2>
          <p>Free, and you can leave any time.</p>
          <SignupForm source="math-steps" />
        </section>
        <h2>Want more?</h2>
        <ul>
          <li><Link href="/learn/ai-study-plan-prompts-for-exams">AI study plan prompts for any exam</Link>: a daily plan from your exam date and target score.</li>
          <li><Link href="/collections/chatgpt-prompts-for-students">ChatGPT prompts for students</Link>.</li>
          <li><Link href="/claude-prompts">100 Claude prompts for 2027</Link>.</li>
        </ul>
      </div>
    </div>
  );
}
