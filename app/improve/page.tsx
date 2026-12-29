import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import PromptImprover from "@/components/PromptImprover";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";
import { ogBase } from "@/lib/og-defaults";

const URL = "https://aikitstart.com/improve";
const TITLE = "Instant Prompt Upgrader";
const DESCRIPTION =
  "Paste a rough prompt, pick a goal, tone and AI, and get a stronger structured prompt with a 0–100 score. Free, no login, runs in your browser.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | AI Starter Kit` },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { ...ogBase(), title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function ImprovePage() {
  return (
    <div>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: SITE_URL }, { name: "Prompt upgrader", url: URL }])} />
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/free-tools">Free tools</Link> / Prompt upgrader</p>
      <div className="prose">
        <h1>Instant Prompt Upgrader</h1>
        <p className="muted" style={{ fontSize: 19 }}>
          Paste a rough prompt. We score it, add the missing role, context, guardrails, format and checks, and give you a sharper version to copy into ChatGPT, Claude, Perplexity, Grok or Gemini.
        </p>
      </div>
      <Suspense fallback={<p className="muted">Loading the upgrader…</p>}>
        <PromptImprover />
      </Suspense>
    </div>
  );
}
