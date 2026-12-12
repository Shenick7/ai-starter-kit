import { ImageResponse } from "next/og";
import { BrandCard } from "@/lib/og-brand";

export const alt = "AI Starter Kit: one of the world's largest free AI prompt libraries, by our count";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function OG() {
  return new ImageResponse(<BrandCard sub="By our count: 10 million+ prompts, free to copy into ChatGPT, Claude, Gemini or Grok" />, size);
}
