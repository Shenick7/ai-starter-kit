// Reads the prompt catalog without going through the Next.js bundle.
// lib/prompts.ts is edited by the category uploader. This file only parses
// that text and imports every file in lib/prompts-data/, so a new batch is
// picked up without editing this script.

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Prompt, PromptCategory } from "../lib/prompt-types";

const ROOT = process.cwd();

function unescapeString(value: string): string {
  return value.replace(/\\"/g, "\"").replace(/\\\\/g, "\\");
}

export function readRegisteredCategories(): { freePerCategory: number; categories: PromptCategory[] } {
  const src = readFileSync(path.join(ROOT, "lib/prompts.ts"), "utf8");
  const start = src.indexOf("export const PROMPT_CATEGORIES");
  const end = src.indexOf("export function getPromptCategory");
  if (start < 0 || end < start) throw new Error("lib/prompts.ts has no PROMPT_CATEGORIES block");
  const block = src.slice(start, end);
  const rows = [...block.matchAll(/\{ slug: "([^"]+)", label: "((?:\\.|[^"\\])*)", emoji: "((?:\\.|[^"\\])*)", blurb: "((?:\\.|[^"\\])*)"(?:, caption: "((?:\\.|[^"\\])*)")? \}/g)];
  const slugs = [...block.matchAll(/slug: "([^"]+)"/g)];
  if (!rows.length || rows.length !== slugs.length) {
    throw new Error(`Could not parse every category in lib/prompts.ts (${rows.length} parsed, ${slugs.length} slugs).`);
  }
  const free = src.match(/FREE_PROMPTS_PER_CATEGORY = (\d+)/);
  return {
    freePerCategory: free ? Number(free[1]) : 25,
    categories: rows.map((row) => ({
      slug: row[1],
      label: unescapeString(row[2]),
      emoji: unescapeString(row[3]),
      blurb: unescapeString(row[4]),
      ...(row[5] ? { caption: unescapeString(row[5]) } : {}),
    })),
  };
}

export function sortKeyOf(id: string): number {
  const n = Number(id.split("-").pop());
  return Number.isFinite(n) ? n : 0;
}

// Every prompts-data file, including ones not wired into PROMPT_CATEGORIES yet.
export async function loadAllSourcePrompts(): Promise<Prompt[]> {
  const dir = path.join(ROOT, "lib/prompts-data");
  const files = readdirSync(dir).filter((name) => name.endsWith(".ts")).sort();
  const prompts: Prompt[] = [];
  for (const file of files) {
    const mod = await import(path.join(dir, file));
    for (const value of Object.values(mod)) {
      if (Array.isArray(value)) prompts.push(...(value as Prompt[]));
    }
  }
  return prompts;
}
