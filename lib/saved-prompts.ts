// "Saved prompts": a visitor can star prompts and find them again at
// /prompts/saved. The list lives only in the visitor's own browser
// (localStorage); nothing is sent to the server and no account is needed.
import type { Prompt } from "./prompt-types";

export const SAVED_KEY = "saved-prompts";
export const SAVED_EVENT = "saved-prompts-change";
export const SAVED_LIMIT = 200;

export type SavedPrompt = Pick<Prompt, "title" | "text" | "category"> & { useCase?: string; savedAt: number };

export function parseSaved(raw: string | null | undefined): SavedPrompt[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter((p) => p && typeof p.title === "string" && typeof p.text === "string" && p.text.length > 0)
      .map((p) => ({
        title: String(p.title).slice(0, 300),
        text: String(p.text).slice(0, 20000),
        category: typeof p.category === "string" ? p.category : "",
        ...(typeof p.useCase === "string" && p.useCase ? { useCase: p.useCase } : {}),
        savedAt: Number.isFinite(p.savedAt) ? Number(p.savedAt) : 0,
      }))
      .slice(0, SAVED_LIMIT);
  } catch {
    return [];
  }
}

export function isSaved(list: SavedPrompt[], text: string): boolean {
  return list.some((p) => p.text === text);
}

// Adds the prompt to the top of the list, or removes it if it is already there.
export function toggleSaved(list: SavedPrompt[], prompt: Pick<Prompt, "title" | "text" | "category" | "useCase">, now = Date.now()): SavedPrompt[] {
  if (isSaved(list, prompt.text)) return list.filter((p) => p.text !== prompt.text);
  const item: SavedPrompt = {
    title: prompt.title,
    text: prompt.text,
    category: prompt.category,
    ...(prompt.useCase ? { useCase: prompt.useCase } : {}),
    savedAt: now,
  };
  return [item, ...list].slice(0, SAVED_LIMIT);
}

export function readSaved(): SavedPrompt[] {
  try {
    return parseSaved(window.localStorage.getItem(SAVED_KEY));
  } catch {
    return [];
  }
}

export function writeSaved(list: SavedPrompt[]): void {
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(SAVED_EVENT));
  } catch {
    // Storage full or blocked (private mode): saving simply doesn't stick.
  }
}
