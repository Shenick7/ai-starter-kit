import { redirect } from "next/navigation";
import type { Metadata } from "next";

// One search for the whole site lives at /prompts/search: prompts, guides,
// categories and AI tools. Old /search links land there with their query.
export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: true },
  alternates: { canonical: "/prompts/search" },
};
export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q || "").trim().slice(0, 80);
  redirect(q ? `/prompts/search?q=${encodeURIComponent(q)}` : "/prompts/search");
}
