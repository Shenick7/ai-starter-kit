import { notFound, redirect } from "next/navigation";
import CategoryPrompts, { categoryMetadata, parsedCategoryPage } from "@/components/CategoryPrompts";

// Later pages of a category. Same one-hour cache as page 1, so a visit
// to page 2 does not make the category URL itself dynamic.
export const revalidate = 3600;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ category: string; page: string }> }) {
  const { category, page } = await params;
  const n = parsedCategoryPage(page);
  if (n == null || n < 2) notFound();
  return categoryMetadata(category, n);
}

export default async function PromptCategoryPaged({ params }: { params: Promise<{ category: string; page: string }> }) {
  const { category, page } = await params;
  const n = parsedCategoryPage(page);
  if (n == null) notFound();
  if (n === 1) redirect(`/prompts/${category}`);
  return <CategoryPrompts category={category} page={n} />;
}
