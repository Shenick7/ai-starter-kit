"use client";

import { useEffect } from "react";

const ABOUT_HASHES = new Set(["request-category", "nl"]);

// Opens the About tab when a deep link targets the newsletter or category request.
export default function HomeTabHash() {
  useEffect(() => {
    const open = () => {
      const hash = location.hash.replace(/^#/, "");
      if (!ABOUT_HASHES.has(hash)) return;
      const input = document.getElementById("hs-about");
      if (input instanceof HTMLInputElement) input.checked = true;
      document.getElementById(hash)?.scrollIntoView();
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}
