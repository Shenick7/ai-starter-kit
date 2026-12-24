import CategoryPrompts, { categoryMetadata } from "@/components/CategoryPrompts";

export const revalidate = 86400;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  return categoryMetadata(category, 1);
}

export default async function PromptCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  return <CategoryPrompts category={category} page={1} />;
}
