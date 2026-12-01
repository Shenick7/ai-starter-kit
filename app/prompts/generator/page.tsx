import type { Metadata } from "next";
import PromptGenerator from "@/components/PromptGenerator";

export const metadata: Metadata = {
  title: "Make your own prompt",
  description: "Tell the AI who to be and what you want. We build a ready-to-copy prompt for you — free, no sign-up, and it works in any AI tool.",
  alternates: { canonical: "/prompts/generator" },
  openGraph: {
    title: "Make your own prompt",
    description: "A free prompt generator. No sign-up, and the prompt works in any AI tool.",
  },
};

export default function PromptGeneratorPage() {
  return <PromptGenerator />;
}
