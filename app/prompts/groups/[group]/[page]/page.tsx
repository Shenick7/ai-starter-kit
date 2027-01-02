import { notFound, redirect } from "next/navigation";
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

function pageNumber(raw: string): number | null {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) ? n : null;
}

async function load(slug: string, page: number) {
  const group = await readGroup(slug);
  const pageCount = group ? Math.ceil(group.categories / GROUP_PAGE_SIZE) : 0;
  if (!group || groupPageStatus(true, page, pageCount) === 404) return null;
  const categories = await listGroupCategories(slug, page);
  if (!categories || categories.length === 0) return null;
  return { group, categories };
}

export async function generateMetadata({ params }: { params: Promise<{ group: string; page: string }> }): Promise<Metadata> {
  const { group: slug, page: raw } = await params;
  const page = pageNumber(raw);
  if (page == null) notFound();
  if (page === 1) return { alternates: { canonical: `/prompts/groups/${slug}` } };
  const loaded = await load(slug, page);
  if (!loaded) notFound();
  const title = groupTitle(loaded.group.name, loaded.group.categories, page);
  const description = groupDescription(loaded.group.name, loaded.group.blurb, loaded.group.categories);
  const path = `/prompts/groups/${loaded.group.slug}/${page}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { title: `${loaded.group.name} AI Prompts — Page ${page}`, description, url: `${SITE_URL}${path}`, images: [{ url: "/prompts/opengraph-image", width: 1200, height: 630 }] },
  };
}

export default async function GroupPageN({ params }: { params: Promise<{ group: string; page: string }> }) {
  const { group: slug, page: raw } = await params;
  const page = pageNumber(raw);
  if (page == null) notFound();
  if (page === 1) redirect(`/prompts/groups/${slug}`);
  let loaded;
  try {
    loaded = await load(slug, page);
  } catch (e) {
    if (isDbUnavailable(e)) return <DatabaseUnavailable />;
    throw e;
  }
  if (!loaded) notFound();
  return <PromptGroupPage group={loaded.group} page={page} categories={loaded.categories} />;
}
