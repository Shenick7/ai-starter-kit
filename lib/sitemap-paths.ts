// Fixed URLs for sitemap file 0. No lastmod here: a hard-coded date would
// claim a page changed when it did not. /search is noindex, so it is absent.
export const STATIC_SITEMAP_PATHS = [
  "",
  "/learn",
  "/submit",
  "/sponsor",
  "/contact",
  "/about",
  "/privacy",
  "/terms",
  "/tools",
  "/compare",
  "/prompts",
  "/prompts/popular",
  "/prompts/generator",
  "/prompts/how-many-ai-prompts",
  "/collections",
  "/world-record",
  "/about/shenick-jain",
  "/press",
  "/largest-ai-prompt-library",
  "/world-record/methodology",
] as const;
