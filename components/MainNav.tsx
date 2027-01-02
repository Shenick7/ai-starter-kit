"use client";
import { useState } from "react";
import Link from "next/link";

// Compact mobile navigation: on small screens the links collapse behind a
// single Menu button so the header stays one row and the hero stays visible.
export default function MainNav() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="menuBtn"
        type="button"
        aria-expanded={open}
        aria-controls="main-nav"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "✕ Close" : "☰ Menu"}
      </button>
      <nav id="main-nav" className={`main${open ? " open" : ""}`} aria-label="Main" onClick={() => setOpen(false)}>
        <Link href="/start">Start here</Link>
        <Link href="/prompts">Prompts</Link>
        <Link href="/prompts/search">Search</Link>
        <Link href="/improve">Improve prompt</Link>
        <Link href="/free-tools">Free tools</Link>
        <Link href="/claude-skills">Claude skills</Link>
        <Link href="/tools">AI tools</Link>
        <Link href="/learn">Learn</Link>
        <Link href="/prompts/saved">Saved</Link>
        <Link href="/tool-finder">Tool finder</Link>
      </nav>
    </>
  );
}
