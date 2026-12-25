import { permanentRedirect } from "next/navigation";
import type { Metadata } from "next";

// One search for the whole site lives at /prompts/search: prompts, guides,
// categories and AI tools. Old /search links land there with their query.
// next.config also issues this as a 308 so the hop does not need a render.
export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: true },
  alternates: { canonical: "/prompts/search" },
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q || "").trim().slice(0, 80);
  permanentRedirect(q ? `/prompts/search?q=${encodeURIComponent(q)}` : "/prompts/search");
}
