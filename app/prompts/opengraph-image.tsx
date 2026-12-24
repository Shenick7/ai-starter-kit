import { ImageResponse } from "next/og";
import { BrandCard } from "@/lib/og-brand";
import { getLiveCategoryCount } from "@/lib/prompt-store";
import { categoryFigure, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";

export const alt = "AI Starter Kit: one of the world's largest free AI prompt libraries, by our count";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 86400;

export default async function OG() {
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const cats = categoryFigure(counts, liveCategories);
  return new ImageResponse(<BrandCard sub={`By our count: ${counts.total} prompts in ${cats.value} categories`} />, size);
}
