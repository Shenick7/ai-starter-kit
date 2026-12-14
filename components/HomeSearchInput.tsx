"use client";

import { useEffect, useState } from "react";

const WIDE = "Search prompts, e.g. “email to my boss” or “Diwali poster”";
const NARROW = "Search prompts…";
const NARROW_QUERY = "(max-width: 700px)";

// The long example fits on a desktop field and is cut off on a phone.
// Start from the short text so a phone never paints the clipped line,
// then swap in the example once we know the viewport is wide.
export default function HomeSearchInput() {
  const [placeholder, setPlaceholder] = useState(NARROW);

  useEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY);
    const apply = () => setPlaceholder(mq.matches ? NARROW : WIDE);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  return <input name="q" placeholder={placeholder} aria-label="Search prompts" maxLength={80} />;
}
