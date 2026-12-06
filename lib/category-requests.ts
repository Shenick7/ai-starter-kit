// Category requests ("You ask for it, you get it", Issue #15): validation
// and slug helpers for visitor-requested categories. Pure — no imports,
// so it can be unit-tested without the DB.
export const MAX_TOPIC_LENGTH = 120;
export const MIN_TOPIC_LENGTH = 3;

export function validateTopic(topic: string): { ok: true } | { ok: false; reason: string } {
  const t = topic.trim();
  if (!t) return { ok: false, reason: "Tell us the topic you want." };
  if (t.length < MIN_TOPIC_LENGTH) return { ok: false, reason: "That topic is too short — please use at least 3 characters." };
  // URL-like: contains ://, starts with www., or parses as an http(s) URL.
  // (A bare domain like "example.com" is not an http URL, so it is allowed.)
  if (t.includes("://") || /^www\./i.test(t)) return { ok: false, reason: "Please enter a topic, not a web address." };
  if (!/\p{L}/u.test(t)) return { ok: false, reason: "Please enter a topic with some words in it." };
  return { ok: true };
}

export function slugifyTopic(topic: string): string {
  return topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
