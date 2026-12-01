"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// Search box only. Matches are rendered by the server from ?q=, one page at
// a time. This component never receives the prompt library.
export default function PromptsSearch({ freeCount, query }: { freeCount: number; query: string }) {
  const router = useRouter();
  const [q, setQ] = useState(query);

  useEffect(() => {
    const next = q.trim();
    if (next === query.trim() || next.length === 1) return;
    const handle = window.setTimeout(() => {
      router.replace(next.length >= 2 ? `/prompts?q=${encodeURIComponent(next)}` : "/prompts", { scroll: false });
    }, 250);
    return () => window.clearTimeout(handle);
  }, [q, query, router]);

  return (
    <form
      className="search"
      action="/prompts"
      method="get"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const next = q.trim();
        router.replace(next.length >= 2 ? `/prompts?q=${encodeURIComponent(next)}` : "/prompts");
      }}
    >
      <input
        name="q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={`Search ${freeCount} free prompts, e.g. “job email” or “Diwali poster”`}
        aria-label="Search prompts"
        enterKeyHint="search"
        maxLength={80}
      />
    </form>
  );
}
