// Curated collections. categorySlugs are seeds that must exist as complete
// categories at render time; a collection with fewer than 6 survivors is
// not published. Copy is editorial. Live counts are added by the page.

export type CollectionDef = {
  slug: string;
  h1: string;
  titlePhrase: string;
  descPhrase: string;
  footerLabel?: string;
  intro: string[];
  /** Static seeds. Ignored when generated is set. */
  categorySlugs: string[];
  /** Built from live groups at render time. */
  generated?: "top-groups";
};

export const MIN_COLLECTION_CATEGORIES = 6;

export const POPULAR_COLLECTION_SLUGS = [
  "chatgpt-prompts-for-students",
  "ai-prompts-for-business",
  "ai-prompts-for-marketing",
  "ai-prompts-for-coding",
  "ai-prompts-for-resume-and-jobs",
  "ai-prompts-for-writing",
  "ai-prompts-for-beginners",
  "free-ai-prompts",
] as const;

export const FOOTER_COLLECTION_SLUGS = [
  "chatgpt-prompts-for-students",
  "ai-prompts-for-business",
  "ai-prompts-for-marketing",
  "ai-prompts-for-coding",
  "ai-prompts-for-resume-and-jobs",
  "ai-prompts-for-writing",
] as const;

export const COLLECTIONS: CollectionDef[] = [
  {
    slug: "chatgpt-prompts-for-students",
    h1: "ChatGPT prompts for students",
    titlePhrase: "ChatGPT Prompts for Students",
    descPhrase: "Prompts for study, revision, essays and homework.",
    footerLabel: "Students",
    intro: [
      "Prompts for students that you can paste into ChatGPT, Claude or Gemini: summarise a chapter, build flashcards, plan revision, practise maths, tidy an essay. Every category below has free prompts with [bracketed] slots for your own subject, class and exam date. Pick a category, copy a prompt, and edit the brackets.",
      "The prompts are plain text, so the same wording works in any AI chat. They are a starting point for practice, not a finished assignment. Read the answer, check it, and change anything that does not match your course.",
    ],
    categorySlugs: ["ai-flashcards", "ai-homework-help", "ai-maths-solver", "ai-tutor", "ai-quiz-maker", "ai-summariser", "essays", "exams", "exam-day-tips", "homework-help", "learning", "maths", "note-taking", "revision-techniques", "college-admission", "study-abroad"],
  },
  {
    slug: "ai-prompts-for-teachers",
    h1: "AI prompts for teachers",
    titlePhrase: "AI Prompts for Teachers",
    descPhrase: "Prompts for lessons, quizzes and classroom planning.",
    intro: [
      "Prompts for teachers to plan a lesson, draft a quiz, or explain a topic in simpler words. Paste one into ChatGPT, Claude or Gemini and fill the [bracketed] slots with your subject, class and time available.",
      "Use the result as a draft. You still choose what to teach and what to hand out. Each category page has free prompts you can copy, plus a longer pack if you want more on that topic.",
    ],
    categorySlugs: ["teaching", "quiz", "teacher-student", "ai-quiz-maker", "art-teacher", "music-teacher", "dance-teacher", "dsssb-teacher", "esl-teaching", "government-teacher", "kvs-teacher", "language-teaching", "nvs-teacher", "teacher-career", "teaching-kids-to-cook"],
  },
  {
    slug: "ai-prompts-for-business",
    h1: "AI prompts for business",
    titlePhrase: "AI Prompts for Business",
    descPhrase: "Prompts for plans, names, invoices and everyday work.",
    footerLabel: "Business",
    intro: [
      "Prompts for a small business: a one-page plan, a name, a customer email, meeting notes, an invoice checklist. Copy one into ChatGPT, Claude or Gemini and replace the [bracketed] parts with your own product, city and customer.",
      "The prompts ask the AI to draft. They do not file a form, give legal advice, or promise a sale. Read anything you send to a customer before you send it.",
    ],
    categorySlugs: ["business", "business-plan", "business-ideas-small-town", "business-idea-validation", "business-name-ideas", "business-management", "business-model-canvas", "business-funding", "business-registration", "business-website", "ai-customer-support", "ai-invoice-tool", "ai-meeting-notes", "ai-email-writer", "email-writing", "productivity"],
  },
  {
    slug: "ai-prompts-for-marketing",
    h1: "AI prompts for marketing",
    titlePhrase: "AI Prompts for Marketing",
    descPhrase: "Prompts for ads, posts, email and simple SEO.",
    footerLabel: "Marketing",
    intro: [
      "Prompts for marketing drafts: an ad, a social post, a short email, a page title. Paste one into ChatGPT, Claude or Gemini and fill the [bracketed] slots with your product, audience and offer.",
      "Treat the answer as a first draft. Check the facts, the price and the claim before you publish. Nothing here promises rankings or sales.",
    ],
    categorySlugs: ["marketing", "marketing-management", "marketing-executive", "ai-ads-copy", "ai-social-posts", "email-marketer", "content-writer", "digital-marketing-agency", "branding-small-business", "brand-manager", "seo", "social-media", "social-media-manager", "instagram", "linkedin-profile", "influencer"],
  },
  {
    slug: "ai-prompts-for-social-media",
    h1: "AI prompts for social media",
    titlePhrase: "AI Prompts for Social Media",
    descPhrase: "Prompts for captions, posts and profile text.",
    intro: [
      "Prompts for social posts and captions. Copy one into ChatGPT, Claude or Gemini, then replace the [bracketed] parts with your topic, audience and the link you want to share.",
      "The drafts are text, not images. Read them before you post, and change the tone so it sounds like you. Each category below has free prompts you can copy.",
    ],
    categorySlugs: ["social-media", "social-media-manager", "social-media-agency", "ai-social-posts", "instagram", "instagram-business-app", "instagram-shop-business", "facebook", "facebook-shop-business", "linkedin-profile", "influencer", "blogging"],
  },
  {
    slug: "ai-prompts-for-coding",
    h1: "AI prompts for coding",
    titlePhrase: "AI Prompts for Coding",
    descPhrase: "Prompts for learning code, debugging and reviews.",
    footerLabel: "Coding",
    intro: [
      "Prompts for coding: explain an error, review a function, practise a language, or sketch a small script. Paste one into ChatGPT, Claude or Gemini and put your language, the error text, or the goal in the [bracketed] slots.",
      "Run the code yourself. The prompts ask for an explanation or a draft, and they can be wrong. They are for learning and for a first pass, not a substitute for tests.",
    ],
    categorySlugs: ["coding", "python", "python-language", "python-developer", "javascript-language", "java-language", "java-developer", "html-language", "css-language", "react-js", "react-developer", "sql-language", "sql-developer", "git-version-control", "github-basics", "debugging-code", "algorithms-basics", "api-basics", "github-copilot-ai"],
  },
  {
    slug: "ai-prompts-for-resume-and-jobs",
    h1: "AI prompts for resumes, cover letters and job search",
    titlePhrase: "AI Prompts for Resumes",
    descPhrase: "Prompts for resumes, cover letters and interviews.",
    footerLabel: "Resumes",
    intro: [
      "Prompts to draft a resume bullet, a cover letter, or interview practice. Copy one into ChatGPT, Claude or Gemini and replace the [bracketed] parts with your role, city and a real project you did.",
      "Keep the facts yours. Delete any line you cannot defend in an interview. The prompts help with wording; they do not invent your experience.",
    ],
    categorySlugs: ["ai-resume-builder", "resume-writing", "ai-cover-letter", "cover-letter-writing", "ai-interview-prep", "interview-preparation", "job-search", "career", "career-change", "linkedin-profile", "bank-interview"],
  },
  {
    slug: "ai-prompts-for-writing",
    h1: "AI prompts for writing",
    titlePhrase: "AI Prompts for Writing",
    descPhrase: "Prompts for essays, emails, stories and posts.",
    footerLabel: "Writing",
    intro: [
      "Prompts for writing: an email, an essay outline, a story beat, a blog post. Paste one into ChatGPT, Claude or Gemini and fill the [bracketed] slots with your topic, reader and length.",
      "Edit the draft so it says what you mean. The prompts are instructions, not a finished piece, and they do not check facts for you.",
    ],
    categorySlugs: ["writing", "writing-practice", "essays", "blogging", "email-writing", "ai-email-writer", "storytelling", "storyboarding", "poetry-books", "shayari", "content-writer"],
  },
  {
    slug: "ai-image-prompts",
    h1: "AI image and photo prompts",
    titlePhrase: "AI Image Prompts",
    descPhrase: "Prompts for logos, photo edits and simple artwork.",
    intro: [
      "Prompts for describing a logo, a photo edit, or a simple picture. Copy one into an AI chat and replace the [bracketed] parts with your subject, colours and the words you want in the image.",
      "These are text instructions for image tools and for photo tasks. They are everyday briefs, not a gallery of trending photo styles. Check the picture before you print or post it.",
    ],
    categorySlugs: ["ai-logo-maker", "ai-photo-restore", "ai-photo-upscale", "ai-background-remover", "photo-editing", "photography", "product-photography-business", "poster-designs", "portrait-drawing", "art-direction"],
  },
  {
    slug: "ai-prompts-for-beginners",
    h1: "AI prompts for beginners",
    titlePhrase: "AI Prompts for Beginners",
    descPhrase: "Simple prompts for a first try with AI chat.",
    intro: [
      "Short prompts for a first session with ChatGPT, Claude or Gemini. Copy one, paste it, and replace the [bracketed] parts with something from your own day: a task, a subject, or a question.",
      "If the answer is off, ask a follow-up in plain words: shorter, simpler, or with an example. The prompts are a way to start, not a course.",
    ],
    categorySlugs: ["ai-basics", "ai-tools", "ai-tutor", "ai-summariser", "ai-translator", "chatgpt", "productivity", "learning"],
  },
  {
    slug: "free-ai-prompts",
    h1: "Free AI prompts",
    titlePhrase: "Free AI Prompts",
    descPhrase: "Free prompts you can copy, with 25 in every category.",
    intro: [
      "A sample of categories from across the library. Every category on this site has 25 free prompts you can copy with no sign-up. Paste one into ChatGPT, Claude or Gemini and edit the [bracketed] parts.",
      "The list below is a way in, not the whole library. Open a category for the free set, or browse a group if you want a topic that is not on this page.",
    ],
    categorySlugs: [],
    generated: "top-groups",
  },
  {
    slug: "chatgpt-claude-gemini-prompts",
    h1: "ChatGPT, Claude and Gemini prompts",
    titlePhrase: "ChatGPT, Claude & Gemini",
    descPhrase: "Plain-text prompts that work in any of the three.",
    intro: [
      "These prompts are not written for one model. They are plain text with [bracketed] slots, so you can paste the same prompt into ChatGPT, Claude, Gemini or another AI chat and fill in your own details.",
      "There is no separate Claude-only or Gemini-only set here. Pick a category below, copy a free prompt, and use it in whichever tool you already have open.",
    ],
    categorySlugs: ["chatgpt", "ai-basics", "ai-tools", "ai-tutor", "productivity", "writing", "email-writing", "coding"],
  },
];

const BY_SLUG = new Map(COLLECTIONS.map((c) => [c.slug, c]));

export function collectionBySlug(slug: string): CollectionDef | undefined {
  return BY_SLUG.get(slug);
}

/** Static reverse lookup. The generated free collection is not included. */
export function collectionsForCategory(categorySlug: string): CollectionDef[] {
  return COLLECTIONS.filter((c) => !c.generated && c.categorySlugs.includes(categorySlug)).slice(0, 2);
}
