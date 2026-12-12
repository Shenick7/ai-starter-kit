"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Hit = { slug: string; name: string; emoji: string; groupName: string };

// The input is the only client state. Matches come from the server, a dozen at a time.
export default function CategorySearch({ query, placeholder = "Search categories, e.g. Art or Diwali", label = "Search categories" }: { query: string; placeholder?: string; label?: string }) {
  const [q, setQ] = useState(query);
  const [hits, setHits] = useState<Hit[] | null>(null);

  useEffect(() => {
    const next = q.trim();
    // On a results page the box starts filled in; only suggest categories once the visitor types.
    if (next.length < 2 || next === query.trim()) {
      setHits(null);
      return;
    }
    const handle = window.setTimeout(async () => {
      const res = await fetch(`/api/prompts/categories?q=${encodeURIComponent(next)}`);
      if (!res.ok) return;
      const data = await res.json() as { categories?: Hit[] };
      setHits(data.categories || []);
    }, 150);
    return () => window.clearTimeout(handle);
  }, [q, query]);

  return (
    <div className="typewrap">
      <form className="search" action="/prompts/search" method="get" role="search">
        <input
          name="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          aria-label={label}
          aria-autocomplete="list"
          aria-controls="category-hits"
          enterKeyHint="search"
          maxLength={80}
        />
      </form>
      {hits && (
        <ul id="category-hits" className="typeahead" role="listbox">
          {hits.length === 0 ? <li className="muted">No category with that name.</li> : hits.map((hit) => (
            <li key={hit.slug}>
              <Link href={`/prompts/${hit.slug}`}>{hit.emoji} {hit.name} <span className="muted">{hit.groupName}</span></Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
