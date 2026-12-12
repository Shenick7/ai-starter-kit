"use client";
import { useCallback, useEffect, useState } from "react";
import { BLANKS_EVENT, BLANKS_KEY, parseBlankValues, setBlankValue } from "@/lib/blanks";

function read(): Record<string, string> {
  try {
    return parseBlankValues(window.localStorage.getItem(BLANKS_KEY));
  } catch {
    return {};
  }
}

function write(values: Record<string, string>) {
  try {
    if (Object.keys(values).length) window.localStorage.setItem(BLANKS_KEY, JSON.stringify(values));
    else window.localStorage.removeItem(BLANKS_KEY);
  } catch {
    // Private mode or storage full: the details still work on this card.
  }
  window.dispatchEvent(new Event(BLANKS_EVENT));
}

// The visitor's remembered details, shared by every prompt card on the page
// and kept in step across tabs. Empty on the server and first render.
export function useBlankValues() {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const load = () => setValues(read());
    load();
    const onStorage = (e: StorageEvent) => { if (e.key === BLANKS_KEY) load(); };
    window.addEventListener(BLANKS_EVENT, load);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(BLANKS_EVENT, load);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const set = useCallback((label: string, value: string) => {
    const next = setBlankValue(read(), label, value);
    setValues(next);
    write(next);
  }, []);
  const clear = useCallback(() => write({}), []);
  return { values, set, clear };
}
