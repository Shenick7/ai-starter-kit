// One-click "open this prompt in an AI chat" URLs.
// ChatGPT, Claude and Grok accept the prompt in ?q=. Gemini does not
// reliably prefill, so the card copies the text and opens the app.
// The full URL stays under LAUNCH_URL_MAX so a long prompt cannot
// produce a link browsers will refuse to open.

export const LAUNCH_URL_MAX = 2000;

export const CHATGPT_QUERY_BASE = "https://chatgpt.com/?q=";
export const CLAUDE_QUERY_BASE = "https://claude.ai/new?q=";
export const GROK_QUERY_BASE = "https://grok.com/?q=";
export const GEMINI_APP_URL = "https://gemini.google.com/app";

export function queryLaunchUrl(base: string, text: string, max = LAUNCH_URL_MAX): string {
  const body = text.length > 0 ? text : " ";
  if (base.length >= max) return base;
  const full = base + encodeURIComponent(body);
  if (full.length <= max) return full;
  let lo = 0;
  let hi = body.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = base + encodeURIComponent(body.slice(0, mid));
    if (candidate.length <= max) lo = mid;
    else hi = mid - 1;
  }
  const clipped = body.slice(0, lo).trimEnd();
  return base + encodeURIComponent(clipped.length > 0 ? clipped : body.slice(0, 1));
}

export function chatGptUrl(text: string): string {
  return queryLaunchUrl(CHATGPT_QUERY_BASE, text);
}

export function claudeUrl(text: string): string {
  return queryLaunchUrl(CLAUDE_QUERY_BASE, text);
}

export function grokUrl(text: string): string {
  return queryLaunchUrl(GROK_QUERY_BASE, text);
}
