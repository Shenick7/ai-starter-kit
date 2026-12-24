export const PUBLIC_ORIGIN = "https://aikitstart.com";
export const COLLECTION_NAME = "Free AI Prompt Library";
export const BRAND_LINE = "aikitstart.com — One of the World's Largest Free AI Prompt Libraries";
export const LICENSE_ID = "CC-BY-4.0" as const;
export const LICENSE_NAME = "Creative Commons Attribution 4.0 International";
export const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
export const PROMPTS_REPO_URL = "https://github.com/Shenick7/aikitstart-prompts";
export const HUGGINGFACE_DATASET_URL = "https://huggingface.co/datasets/Shenick7/aikitstart-prompts-starter";
export const KAGGLE_DATASET_URL = "https://www.kaggle.com/datasets/shenickjain/aikitstart-prompts-starter";
export const ATTRIBUTION = "AI Starter Kit (aikitstart.com)";

export const PDF_CACHE_CONTROL = "public, s-maxage=86400, stale-while-revalidate=604800";
export const JSON_CACHE_CONTROL = "public, s-maxage=86400, stale-while-revalidate=604800";
export const SEARCH_CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=3600";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isPublicSlug(slug: string): boolean {
  return SLUG.test(slug) && slug.length <= 80;
}

export function licenseMeta() {
  return {
    license: LICENSE_ID,
    licenseName: LICENSE_NAME,
    licenseUrl: LICENSE_URL,
    attribution: `${ATTRIBUTION} — ${COLLECTION_NAME}`,
    attributionUrl: PUBLIC_ORIGIN,
    source: PUBLIC_ORIGIN,
  };
}

export function categoryPageUrl(slug: string): string {
  return `${PUBLIC_ORIGIN}/prompts/${slug}`;
}

export function categoriesFeedUrl(page = 1, limit = 50): string {
  const url = new URL(`${PUBLIC_ORIGIN}/api/open/categories`);
  if (page > 1) url.searchParams.set("page", String(page));
  if (limit !== 50) url.searchParams.set("limit", String(limit));
  return url.toString();
}

export function promptsFeedUrl(slug: string): string {
  return `${PUBLIC_ORIGIN}/api/open/prompts/${slug}`;
}

export function pdfFileUrl(slug: string): string {
  return `${PUBLIC_ORIGIN}/api/prompts/${slug}/pdf`;
}

export function searchFeedUrl(query: string): string {
  const url = new URL(`${PUBLIC_ORIGIN}/api/open/search`);
  url.searchParams.set("q", query);
  return url.toString();
}

export function attributionLine(): string {
  return `${ATTRIBUTION} — ${COLLECTION_NAME}. ${PUBLIC_ORIGIN}. Licensed under ${LICENSE_ID} (${LICENSE_URL}).`;
}
