import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PromptGroupPage from "@/components/PromptGroupPage";
import { groupDescription, groupTitle } from "@/lib/seo-counts";
import { GROUP_PAGE_SIZE, listGroupCategories, readGroup } from "@/lib/seo-queries";
import { groupPageStatus } from "@/lib/seo-http";
import { SITE_URL } from "@/lib/util";
import { isDbUnavailable } from "@/lib/db-unavailable";
import DatabaseUnavailable from "@/components/DatabaseUnavailable";

export const revalidate = 86400;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

async function load(slug: string) {
  const group = await readGroup(slug);
  const pageCount = group ? Math.ceil(group.categories / GROUP_PAGE_SIZE) : 0;
  if (!group || groupPageStatus(true, 1, pageCount) === 404) return null;
  const categories = await listGroupCategories(slug, 1);
  if (!categories || categories.length === 0) return null;
  return { group, categories };
}

export async function generateMetadata({ params }: { params: Promise<{ group: string }> }): Promise<Metadata> {
  const { group: slug } = await params;
  const loaded = await load(slug);
  if (!loaded) notFound();
  const title = groupTitle(loaded.group.name, loaded.group.categories, 1);
  const description = groupDescription(loaded.group.name, loaded.group.blurb, loaded.group.categories);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/prompts/groups/${loaded.group.slug}` },
    openGraph: { title: `${loaded.group.name} AI Prompts`, description, url: `${SITE_URL}/prompts/groups/${loaded.group.slug}`, images: [{ url: "/prompts/opengraph-image", width: 1200, height: 630 }] },
  };
}

export default async function GroupPage({ params }: { params: Promise<{ group: string }> }) {
  const { group: slug } = await params;
  let loaded;
  try {
    loaded = await load(slug);
  } catch (e) {
    if (isDbUnavailable(e)) return <DatabaseUnavailable />;
    throw e;
  }
  if (!loaded) notFound();
  return <PromptGroupPage group={loaded.group} page={1} categories={loaded.categories} />;
}
