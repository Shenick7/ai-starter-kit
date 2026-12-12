import Link from "next/link";
import type { Metadata } from "next";
import { SubmitPromptForm } from "@/components/Forms";
import { SITE_NAME, SITE_URL } from "@/lib/util";

export const metadata: Metadata = {
  title: "Submit a prompt",
  description: "Share an AI prompt you wrote. Every prompt is checked by a person, and published prompts carry your name under CC BY 4.0.",
  alternates: { canonical: "/submit-prompt" },
  openGraph: { url: `${SITE_URL}/submit-prompt`, type: "website", siteName: SITE_NAME, images: "/opengraph-image" },
};

export default function SubmitPrompt() {
  return (
    <div className="prose">
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link> / Submit a prompt</p>
      <h1>Submit a prompt</h1>
      <p className="muted" style={{ fontSize: 19 }}>Wrote a prompt that saves you time? Share it with everyone who uses AI Starter Kit.</p>
      <h2>How it works</h2>
      <ul>
        <li>A person checks every prompt before it goes live. We test that it works and isn't a copy of someone else's.</li>
        <li>Published prompts show the name you give us. Your email stays private and is only used to tell you when it's live.</li>
        <li>Like everything here, published prompts are free for anyone to use under <Link href="/open-source">CC BY 4.0</Link>, with credit to you.</li>
        <li>Please don't send prompts copied from paid packs, other websites or books, or anything unsafe or adult.</li>
      </ul>
      <SubmitPromptForm />
      <p className="muted">Want to suggest an AI tool instead? <Link href="/submit">Submit a tool →</Link></p>
    </div>
  );
}
