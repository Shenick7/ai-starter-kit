export type FinderToolId = "chatgpt" | "claude" | "gemini" | "grok";

export type FinderTool = {
  id: FinderToolId;
  label: string;
  tip: string;
  launchBaseUrl: string;
};

export type FinderCategoryLink = {
  slug: string;
  name: string;
  why: string;
};

export type FinderGoal = {
  id: string;
  label: string;
  emoji: string;
  summary: string;
  categories: readonly FinderCategoryLink[];
  guide: { slug: string; title: string };
  starterPromptTitle: string;
  starterPromptText: string;
};

export const FINDER_TOOLS: readonly FinderTool[] = [
  {
    id: "chatgpt",
    label: "ChatGPT",
    tip: "Great for fast first drafts, tables, and structured checklists.",
    launchBaseUrl: "https://chatgpt.com/?q=",
  },
  {
    id: "claude",
    label: "Claude",
    tip: "Strong at natural writing, nuance, and long-document editing.",
    launchBaseUrl: "https://claude.ai/new?q=",
  },
  {
    id: "gemini",
    label: "Gemini",
    tip: "Handy for quick research, Google Docs drafts, and Indian context.",
    launchBaseUrl: "https://gemini.google.com/app",
  },
  {
    id: "grok",
    label: "Grok",
    tip: "Useful for direct, punchy copy and current-topic brainstorming.",
    launchBaseUrl: "https://grok.com/?q=",
  },
];

export const FINDER_GOALS: readonly FinderGoal[] = [
  {
    id: "business",
    label: "Small Business & Marketing",
    emoji: "🏪",
    summary: "WhatsApp replies, local offers, SEO copy, and customer messages.",
    categories: [
      { slug: "business", name: "Business", why: "Customer replies, SOPs, and daily ops" },
      { slug: "marketing", name: "Marketing", why: "Offers, ad angles, and launch campaigns" },
      { slug: "seo", name: "SEO", why: "Long-tail page outlines and FAQ blocks" },
    ],
    guide: {
      slug: "best-ai-tools-for-small-business-in-india",
      title: "Best AI tools for a small business in India",
    },
    starterPromptTitle: "Weekly customer offer + WhatsApp follow-up",
    starterPromptText:
      "Act as a practical marketing assistant for my [business type] in [city]. Write 3 short WhatsApp messages announcing [offer or product] for [target customer]. Keep each message under 60 words, friendly, and end with one clear reply question.",
  },
  {
    id: "career",
    label: "Job Search & Career",
    emoji: "💼",
    summary: "Resume bullets, LinkedIn headlines, cover letters, and interview prep.",
    categories: [
      { slug: "job-search", name: "Job Search", why: "Outreach, role research, and interview prep" },
      { slug: "job-application", name: "Job Application", why: "Tailored cover letters and follow-ups" },
      { slug: "linkedin-profile", name: "LinkedIn Profile", why: "Headlines, About sections, and posts" },
    ],
    guide: {
      slug: "how-to-make-a-resume-with-ai-in-india",
      title: "How to make a resume with AI in India",
    },
    starterPromptTitle: "Tailor my resume to a job description",
    starterPromptText:
      "I am applying for a [job title] role with [years] years of experience in [skills]. Rewrite these 4 resume bullets so they match the key requirements below without inventing metrics. Role requirements: [paste job description]. My current bullets: [paste bullets].",
  },
  {
    id: "learning",
    label: "Students & Learning",
    emoji: "🎓",
    summary: "Exam prep, step-by-step explanations, study plans, and notes.",
    categories: [
      { slug: "learning", name: "Learning", why: "Active recall, flashcards, and study plans" },
      { slug: "teaching", name: "Teaching", why: "Lesson outlines, quizzes, and explanations" },
      { slug: "writing", name: "Writing", why: "Essays, summaries, and clear structure" },
    ],
    guide: {
      slug: "best-free-ai-tools-for-students-in-india",
      title: "Best free AI tools for students in India",
    },
    starterPromptTitle: "Explain a tough topic + 5-question quiz",
    starterPromptText:
      "Explain [topic] for a [grade or degree] student preparing for [exam name]. Use one everyday example, keep each paragraph under 3 lines, and end with 5 practice questions (hide the answers until I reply).",
  },
  {
    id: "creators",
    label: "Content & Social Media",
    emoji: "🎬",
    summary: "YouTube scripts, Reels hooks, storytelling, and creative briefs.",
    categories: [
      { slug: "youtube", name: "YouTube", why: "Video hooks, titles, and script outlines" },
      { slug: "storytelling", name: "Storytelling", why: "Narrative arcs and short-form scripts" },
      { slug: "writing", name: "Writing", why: "Newsletters, threads, and captions" },
    ],
    guide: {
      slug: "best-free-ai-tools-for-youtube-and-instagram-in-india",
      title: "Best free AI tools for YouTube and Instagram in India",
    },
    starterPromptTitle: "5 scroll-stopping hooks + 45-second script",
    starterPromptText:
      "Write 5 opening hooks (under 10 words each) and one 45-second spoken script about [topic] for [target audience] on [Instagram Reels or YouTube Shorts]. Keep the tone natural, avoid clichés, and end with a question that sparks comments.",
  },
  {
    id: "coding",
    label: "Coding & Tech",
    emoji: "💻",
    summary: "Debugging, SQL queries, architecture reviews, and app workflows.",
    categories: [
      { slug: "full-stack-developer", name: "Full-Stack Developer", why: "APIs, debugging, and code reviews" },
      { slug: "sql-developer", name: "SQL Developer", why: "Query optimization, joins, and schemas" },
      { slug: "react-native-dev", name: "React Native Dev", why: "Mobile UI, navigation, and performance" },
    ],
    guide: {
      slug: "how-to-write-a-good-prompt",
      title: "How to write a good prompt (the 4-part recipe)",
    },
    starterPromptTitle: "Debug with root-cause analysis",
    starterPromptText:
      "Review this [language or framework] issue. Expected behavior: [expected]. Actual behavior/error: [error]. Identify the most likely root cause, show the minimal fix, and give 2 edge-case tests to verify it. Code: [paste snippet].",
  },
  {
    id: "everyday",
    label: "Everyday India & Travel",
    emoji: "🚆",
    summary: "Train & Tatkal prep, trip itineraries, Aadhaar steps, and personal finance.",
    categories: [
      { slug: "tatkal-booking", name: "Tatkal Booking", why: "IRCTC checklists and backup route prep" },
      { slug: "travel", name: "Travel", why: "Day-by-day itineraries and budget checks" },
      { slug: "finance", name: "Finance", why: "Budgeting, SIP basics, and clear comparisons" },
    ],
    guide: {
      slug: "how-to-use-ai-to-plan-a-trip-in-india",
      title: "How to use AI to plan a trip in India",
    },
    starterPromptTitle: "Practical day-by-day India trip plan",
    starterPromptText:
      "Plan a [number]-day trip from [origin city] to [destination] for [travellers] with a total budget of [budget]. Include realistic train/flight timing, 2 hotel area suggestions, local food picks, and one backup plan for weather or delays.",
  },
];

export type WorkflowRecommendation = {
  goal: FinderGoal;
  tool: FinderTool;
  launchUrl: string;
};

export function getWorkflowRecommendation(
  goalId: string,
  toolId: FinderToolId,
): WorkflowRecommendation {
  const goal = FINDER_GOALS.find((g) => g.id === goalId) ?? FINDER_GOALS[0];
  const tool = FINDER_TOOLS.find((t) => t.id === toolId) ?? FINDER_TOOLS[0];
  const launchUrl = tool.launchBaseUrl.includes("?q=")
    ? `${tool.launchBaseUrl}${encodeURIComponent(goal.starterPromptText)}`
    : tool.launchBaseUrl;
  return { goal, tool, launchUrl };
}
