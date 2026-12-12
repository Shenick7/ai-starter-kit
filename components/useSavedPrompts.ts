"use client";
import { useCallback, useEffect, useState } from "react";
import type { Prompt } from "@/lib/prompt-types";
import { SAVED_EVENT, SAVED_KEY, readSaved, toggleSaved, writeSaved, type SavedPrompt } from "@/lib/saved-prompts";

// The visitor's saved prompts, kept in step across cards and tabs.
// Starts empty on the server and on first render, then loads from the browser.
export function useSavedPrompts() {
  const [saved, setSaved] = useState<SavedPrompt[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const load = () => setSaved(readSaved());
    load();
    setLoaded(true);
    const onStorage = (e: StorageEvent) => { if (e.key === SAVED_KEY) load(); };
    window.addEventListener(SAVED_EVENT, load);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SAVED_EVENT, load);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const toggle = useCallback((p: Pick<Prompt, "title" | "text" | "category" | "useCase">) => {
    writeSaved(toggleSaved(readSaved(), p));
  }, []);
  return { saved, loaded, toggle };
}
