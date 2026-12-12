import Link from "next/link";
import type { Metadata } from "next";
import SavedPrompts from "@/components/SavedPrompts";

export const metadata: Metadata = {
  title: "Your Saved Prompts",
  description: "Prompts you saved on AI Starter Kit. The list stays in your browser, with no sign-up.",
  alternates: { canonical: "/prompts/saved" },
  robots: { index: false, follow: true },
};

export default function SavedPromptsPage() {
  return (
    <>
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link> / Saved</p>
      <div className="prose">
        <h1>Your saved prompts</h1>
        <p className="muted">Saved in this browser only. Nothing is sent to us, and no account is needed.</p>
      </div>
      <SavedPrompts />
    </>
  );
}
