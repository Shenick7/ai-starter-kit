import type { Metadata } from "next";
import PromptGenerator from "@/components/PromptGenerator";
import { SITE_URL } from "@/lib/util";
import { generatorDescription, generatorTitle } from "@/lib/seo-counts";

const title = "Free AI Prompt Generator";
const description = generatorDescription();

export const metadata: Metadata = {
  title: { absolute: generatorTitle() },
  description,
  alternates: { canonical: "/prompts/generator" },
  openGraph: {
    url: `${SITE_URL}/prompts/generator`,
    title,
    description,
    images: [{ url: "/prompts/opengraph-image", width: 1200, height: 630, alt: title }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/prompts/opengraph-image"] },
};

export default function PromptGeneratorPage() {
  return <PromptGenerator />;
}
