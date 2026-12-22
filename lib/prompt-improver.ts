// Instant Prompt Upgrader: a deterministic, client-side rewrite of a rough
// prompt. Nothing is sent to a server. The same inputs always produce the
// same score, upgraded text, and launch URLs.

import { CLAUDE_QUERY_BASE, CHATGPT_QUERY_BASE, GEMINI_APP_URL, GROK_QUERY_BASE, queryLaunchUrl } from "./ai-launch";

export const PROMPT_GOALS = ["work", "coding", "study", "content", "travel", "business"] as const;
export const PROMPT_TONES = ["direct", "friendly", "executive", "step-by-step"] as const;
export const TARGET_AIS = ["chatgpt", "claude", "perplexity", "grok", "gemini"] as const;

export type PromptGoal = (typeof PROMPT_GOALS)[number];
export type PromptTone = (typeof PROMPT_TONES)[number];
export type TargetAi = (typeof TARGET_AIS)[number];

export type PromptImproverInput = {
  rawPrompt: string;
  goal: PromptGoal;
  tone: PromptTone;
  targetAi: TargetAi;
};

export type CriterionId = "role" | "context" | "constraints" | "format" | "verification";

export type CriterionCheck = {
  id: string;
  label: string;
  passed: boolean;
};

export type CriterionScore = {
  id: CriterionId;
  label: string;
  badge: string;
  score: number;
  max: 20;
  passed: boolean;
  checks: CriterionCheck[];
};

export type PromptScore = {
  total: number;
  criteria: CriterionScore[];
};

export type LaunchTarget = {
  id: TargetAi;
  label: string;
  url: string;
  requiresManualPaste: boolean;
};

export type PromptExample = {
  id: string;
  label: string;
  rawPrompt: string;
  goal: PromptGoal;
  tone: PromptTone;
  targetAi: TargetAi;
};

export type PromptImproverResult = {
  input: PromptImproverInput;
  before: PromptScore;
  after: PromptScore;
  upgradedPrompt: string;
  added: string[];
  launch: Record<TargetAi, LaunchTarget>;
  selectedLaunch: LaunchTarget;
  shareQuery: string;
};

export const RAW_PROMPT_MAX = 4000;
export const PERPLEXITY_QUERY_BASE = "https://www.perplexity.ai/search?q=";

export const EXAMPLE_PROMPTS: readonly PromptExample[] = [
  {
    id: "leave-email",
    label: "Write a leave email to my manager",
    rawPrompt: "Write a leave email to my manager",
    goal: "work",
    tone: "friendly",
    targetAi: "chatgpt",
  },
  {
    id: "slow-next-api",
    label: "Debug a slow Next.js API route",
    rawPrompt: "Debug a slow Next.js API route",
    goal: "coding",
    tone: "step-by-step",
    targetAi: "claude",
  },
  {
    id: "dubai-trip",
    label: "Plan a 5-day pure-veg Dubai family trip",
    rawPrompt: "Plan a 5-day pure-veg Dubai family trip",
    goal: "travel",
    tone: "direct",
    targetAi: "perplexity",
  },
  {
    id: "linkedin-post",
    label: "Turn my rough notes into a LinkedIn post",
    rawPrompt: "Turn my rough notes into a LinkedIn post",
    goal: "content",
    tone: "executive",
    targetAi: "grok",
  },
];

const GOAL_META: Record<
  PromptGoal,
  { role: string; specialty: string; audience: string; placeholders: string[]; format: string; extraGuard: string }
> = {
  work: {
    role: "senior workplace communication specialist",
    specialty: "experienced at emails, updates and manager conversations",
    audience: "my manager or a workplace colleague",
    placeholders: ["[manager name]", "[dates or deadline]", "[reason for the request]"],
    format: "a ready-to-send email with a subject line, then a short body",
    extraGuard: "Keep the request polite, specific and easy to approve. Do not invent company policy.",
  },
  coding: {
    role: "senior software engineer",
    specialty: "experienced at debugging production web apps",
    audience: "a developer who needs a fix they can apply today",
    placeholders: ["[framework and version]", "[error message or symptom]", "[relevant code or route]"],
    format: "a diagnosis, then numbered fix steps, then a short verification checklist",
    extraGuard: "Do not invent APIs, file paths or library versions. If a detail is missing, ask for it.",
  },
  study: {
    role: "patient tutor",
    specialty: "experienced at explaining ideas in plain language",
    audience: "a student who wants to understand, not just copy an answer",
    placeholders: ["[subject and level]", "[what I already know]", "[exam or deadline]"],
    format: "a short explanation, then worked steps, then 3 practice questions with answers hidden until asked",
    extraGuard: "Do not skip steps. If the question is incomplete, ask one clarifying question first.",
  },
  content: {
    role: "sharp editor and copywriter",
    specialty: "experienced at turning rough notes into publishable posts",
    audience: "readers on the platform I name, written in my voice",
    placeholders: ["[platform]", "[audience]", "[the one point I want remembered]"],
    format: "a headline or hook, then the post, then 3 alternate openings",
    extraGuard: "Do not invent stats, quotes or personal stories I did not provide.",
  },
  travel: {
    role: "practical family travel planner",
    specialty: "experienced at realistic itineraries with food and budget limits",
    audience: "a family that needs a plan they can actually follow",
    placeholders: ["[travel dates]", "[budget]", "[who is travelling]"],
    format: "a day-by-day plan with morning / afternoon / evening, meals, and a backup option",
    extraGuard: "Flag anything that depends on current prices, visas or opening hours, and say what to double-check.",
  },
  business: {
    role: "small-business advisor",
    specialty: "experienced at practical offers, replies and operating decisions",
    audience: "a busy owner who needs a usable next step, not theory",
    placeholders: ["[business type]", "[customer or situation]", "[what success looks like]"],
    format: "a short recommendation, then the ready-to-use text, then 3 risks to watch",
    extraGuard: "Do not invent prices, laws or customer facts. Mark any assumption clearly.",
  },
};

const TONE_META: Record<PromptTone, { instruction: string; length: string }> = {
  direct: {
    instruction: "Tone: direct. Use short sentences, no filler, and no pep talk.",
    length: "Keep the answer tight: only what I need to act.",
  },
  friendly: {
    instruction: "Tone: friendly and warm, still clear and professional.",
    length: "Keep it readable in under two minutes.",
  },
  executive: {
    instruction: "Tone: executive. Lead with the decision or the ask, then the few facts that support it.",
    length: "Keep it brief enough for a busy reader to scan.",
  },
  "step-by-step": {
    instruction: "Tone: step-by-step. Number every action in the order I should do it.",
    length: "One step per line. Do not bundle two actions into one step.",
  },
};

const AI_META: Record<TargetAi, { label: string; instruction: string }> = {
  chatgpt: {
    label: "ChatGPT",
    instruction: "Write for ChatGPT: be concrete, use headings, and put the usable draft first.",
  },
  claude: {
    label: "Claude",
    instruction: "Write for Claude: use clear sections, state assumptions, and keep the reasoning easy to follow.",
  },
  perplexity: {
    label: "Perplexity",
    instruction: "Write for Perplexity: cite sources for any fact that can change, and separate sourced facts from advice.",
  },
  grok: {
    label: "Grok",
    instruction: "Write for Grok: stay direct, skip throat-clearing, and call out uncertainty in one line.",
  },
  gemini: {
    label: "Gemini",
    instruction: "Write for Gemini: use a clear outline, short paragraphs, and a final checklist I can tick.",
  },
};

const CRITERIA: { id: CriterionId; label: string; badge: string; checks: { id: string; label: string; re: RegExp }[] }[] = [
  {
    id: "role",
    label: "Role / Persona",
    badge: "+ Role",
    checks: [
      { id: "persona", label: "Names a role or persona", re: /\b(you are|act as|as an?|role:|persona)\b/i },
      { id: "expertise", label: "States expertise", re: /\b(expert|specialist|engineer|teacher|tutor|planner|advisor|editor|writer|coach|analyst|copywriter)\b/i },
      { id: "job", label: "Gives the model a job to do", re: /\b(write|debug|plan|explain|draft|create|turn|help|review|summaris|summariz|rewrite)\b/i },
      { id: "specialty", label: "Specifies a specialty or seniority", re: /\b(senior|experienced|patient|practical|workplace|family|small[- ]business|sharp)\b/i },
    ],
  },
  {
    id: "context",
    label: "Context / Audience",
    badge: "+ Context",
    checks: [
      { id: "audience", label: "Names the audience", re: /\b(audience|for my|manager|student|family|readers|customer|colleague|developer|owner)\b/i },
      { id: "background", label: "Gives background or situation", re: /\b(background|situation|context|because|currently|rough notes|slow|leave)\b/i },
      { id: "goal", label: "States the goal", re: /\b(goal|so that|i want|i need|purpose|outcome)\b/i },
      { id: "details", label: "Includes concrete details or fill-in slots", re: /\[[^\]]+\]|\b(\d+\s*-?\s*day|next\.js|dubai|linkedin|email|api)\b/i },
    ],
  },
  {
    id: "constraints",
    label: "Constraints / Guardrails",
    badge: "+ Guardrails",
    checks: [
      { id: "must-dont", label: "Has must / do-not rules", re: /\b(must|do not|don't|never|avoid|only)\b/i },
      { id: "scope", label: "Limits length or scope", re: /\b(keep|under|brief|tight|only what|scope|limit)\b/i },
      { id: "tone", label: "Specifies tone", re: /\b(tone|direct|friendly|executive|step-by-step|professional|warm)\b/i },
      { id: "invent", label: "Blocks invented facts", re: /\b(do not invent|don't invent|do not make up|never invent|mark any assumption)\b/i },
    ],
  },
  {
    id: "format",
    label: "Output Format",
    badge: "+ Output format",
    checks: [
      { id: "type", label: "Names the output type", re: /\b(email|list|table|checklist|itinerary|post|steps|draft|subject line|plan)\b/i },
      { id: "structure", label: "Asks for structure", re: /\b(bullet|numbered|heading|section|day-by-day|outline|hook)\b/i },
      { id: "length", label: "Specifies length or sections", re: /\b(short|brief|one step|two minutes|scan|sections?)\b/i },
      { id: "usable", label: "Asks for a usable first draft", re: /\b(ready-to-send|ready-to-use|usable|first draft|copy)\b/i },
    ],
  },
  {
    id: "verification",
    label: "Verification / Edge Cases",
    badge: "+ Verification",
    checks: [
      { id: "ask", label: "Asks if something is unclear", re: /\b(if anything is unclear|ask me|clarifying question|if a detail is missing)\b/i },
      { id: "assumptions", label: "Requires stated assumptions", re: /\b(assumption|assume|state your)\b/i },
      { id: "check", label: "Asks to check the answer", re: /\b(check|verify|double-check|checklist)\b/i },
      { id: "edges", label: "Covers edge cases or missing info", re: /\b(edge case|missing|backup|what to double-check|if .* missing)\b/i },
    ],
  },
];

export function isPromptGoal(value: string): value is PromptGoal {
  return (PROMPT_GOALS as readonly string[]).includes(value);
}
export function isPromptTone(value: string): value is PromptTone {
  return (PROMPT_TONES as readonly string[]).includes(value);
}
export function isTargetAi(value: string): value is TargetAi {
  return (TARGET_AIS as readonly string[]).includes(value);
}

export function normalizeInput(input: Partial<PromptImproverInput> | PromptImproverInput): PromptImproverInput {
  const raw = typeof input.rawPrompt === "string" ? input.rawPrompt : "";
  return {
    rawPrompt: raw.replace(/\r\n/g, "\n").trim().slice(0, RAW_PROMPT_MAX),
    goal: input.goal && isPromptGoal(input.goal) ? input.goal : "work",
    tone: input.tone && isPromptTone(input.tone) ? input.tone : "direct",
    targetAi: input.targetAi && isTargetAi(input.targetAi) ? input.targetAi : "chatgpt",
  };
}

export function scorePrompt(text: string): PromptScore {
  const source = text.trim();
  const criteria = CRITERIA.map((criterion) => {
    const checks = criterion.checks.map((check) => ({
      id: check.id,
      label: check.label,
      passed: source.length > 0 && check.re.test(source),
    }));
    const score = checks.filter((c) => c.passed).length * 5;
    return {
      id: criterion.id,
      label: criterion.label,
      badge: criterion.badge,
      score,
      max: 20 as const,
      passed: score === 20,
      checks,
    };
  });
  return { total: criteria.reduce((sum, c) => sum + c.score, 0), criteria };
}

function topicLine(raw: string): string {
  return raw || "[describe what you want the AI to do]";
}

function missingPlaceholders(raw: string, placeholders: string[]): string[] {
  const lower = raw.toLowerCase();
  return placeholders.filter((slot) => {
    const inner = slot.slice(1, -1).toLowerCase();
    return !lower.includes(inner) && !raw.includes(slot);
  });
}

export function buildUpgradedPrompt(input: PromptImproverInput): string {
  const { rawPrompt, goal, tone, targetAi } = normalizeInput(input);
  const g = GOAL_META[goal];
  const t = TONE_META[tone];
  const ai = AI_META[targetAi];
  const topic = topicLine(rawPrompt);
  const slots = missingPlaceholders(rawPrompt, g.placeholders);
  const slotLine = slots.length
    ? `Fill these only if I left them blank: ${slots.join(", ")}.`
    : "Use the details I already gave. Do not add extra placeholders.";

  return [
    `You are a ${g.role}, ${g.specialty}.`,
    "",
    "Task:",
    topic,
    "",
    "Context:",
    `- Goal: help me finish this ${goal} task with a usable result.`,
    `- Audience: ${g.audience}.`,
    `- Background: keep my original request exactly as the topic. Do not change the subject.`,
    `- ${slotLine}`,
    "",
    "Constraints:",
    `- ${t.instruction}`,
    `- ${t.length}`,
    `- ${g.extraGuard}`,
    "- Do not invent facts, names, numbers or quotes I did not provide.",
    "- Stay on this topic only.",
    "",
    "Output format:",
    `- Deliver ${g.format}.`,
    "- Use short headings or numbered steps so I can scan the answer.",
    "- Put the ready-to-use draft first, then any notes.",
    `- ${ai.instruction}`,
    "",
    "Verification:",
    "- If anything is unclear or a detail is missing, ask me one clarifying question before the final draft.",
    "- State your assumptions in one short list.",
    "- Check the answer against my original request and fix any mismatch.",
    "- Name one edge case or backup option if the first plan cannot be used.",
  ].join("\n");
}

export function launchTargets(prompt: string): Record<TargetAi, LaunchTarget> {
  return {
    chatgpt: { id: "chatgpt", label: "ChatGPT", url: queryLaunchUrl(CHATGPT_QUERY_BASE, prompt), requiresManualPaste: false },
    claude: { id: "claude", label: "Claude", url: queryLaunchUrl(CLAUDE_QUERY_BASE, prompt), requiresManualPaste: false },
    perplexity: { id: "perplexity", label: "Perplexity", url: queryLaunchUrl(PERPLEXITY_QUERY_BASE, prompt), requiresManualPaste: false },
    grok: { id: "grok", label: "Grok", url: queryLaunchUrl(GROK_QUERY_BASE, prompt), requiresManualPaste: false },
    gemini: { id: "gemini", label: "Gemini", url: GEMINI_APP_URL, requiresManualPaste: true },
  };
}

export function buildShareQuery(input: PromptImproverInput): string {
  const n = normalizeInput(input);
  const params = new URLSearchParams();
  if (n.rawPrompt) params.set("q", n.rawPrompt);
  params.set("goal", n.goal);
  params.set("tone", n.tone);
  params.set("ai", n.targetAi);
  return params.toString();
}

export function parseShareParams(search: string | URLSearchParams): PromptImproverInput {
  const params = typeof search === "string" ? new URLSearchParams(search.startsWith("?") ? search.slice(1) : search) : search;
  return normalizeInput({
    rawPrompt: params.get("q") ?? "",
    goal: (params.get("goal") ?? "work") as PromptGoal,
    tone: (params.get("tone") ?? "direct") as PromptTone,
    targetAi: (params.get("ai") ?? "chatgpt") as TargetAi,
  });
}

export function shareHref(pathname: string, input: PromptImproverInput): string {
  const query = buildShareQuery(input);
  return query ? `${pathname}?${query}` : pathname;
}

export function improvePrompt(raw: Partial<PromptImproverInput> | PromptImproverInput): PromptImproverResult {
  const input = normalizeInput(raw);
  const upgradedPrompt = buildUpgradedPrompt(input);
  const before = scorePrompt(input.rawPrompt);
  const after = scorePrompt(upgradedPrompt);
  const added = after.criteria.filter((c) => c.score > (before.criteria.find((b) => b.id === c.id)?.score ?? 0)).map((c) => c.badge);
  const launch = launchTargets(upgradedPrompt);
  return {
    input,
    before,
    after,
    upgradedPrompt,
    added,
    launch,
    selectedLaunch: launch[input.targetAi],
    shareQuery: buildShareQuery(input),
  };
}
