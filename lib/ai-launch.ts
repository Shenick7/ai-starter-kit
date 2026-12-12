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

// encodeURIComponent throws URIError on a lone surrogate, which crashed a
// whole prompt page once. Replace lone halves with U+FFFD, and never cut
// a clipped prompt in the middle of an emoji.
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

export function wellFormed(text: string): string {
  return text.replace(LONE_SURROGATE, "\uFFFD");
}

function cutAt(text: string, end: number): string {
  const code = text.charCodeAt(end - 1);
  return code >= 0xd800 && code <= 0xdbff ? text.slice(0, end - 1) : text.slice(0, end);
}

export function queryLaunchUrl(base: string, text: string, max = LAUNCH_URL_MAX): string {
  const body = text.length > 0 ? wellFormed(text) : " ";
  if (base.length >= max) return base;
  const full = base + encodeURIComponent(body);
  if (full.length <= max) return full;
  let lo = 0;
  let hi = body.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = base + encodeURIComponent(cutAt(body, mid));
    if (candidate.length <= max) lo = mid;
    else hi = mid - 1;
  }
  const clipped = cutAt(body, lo).trimEnd();
  return base + encodeURIComponent(clipped.length > 0 ? clipped : String.fromCodePoint(body.codePointAt(0) ?? 32));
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
