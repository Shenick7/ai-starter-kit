import { SITE_NAME } from "./util";

// A page that sets its own `openGraph` replaces the root layout's object
// (Next.js merges metadata one key deep), and it also drops the og:image
// that an opengraph-image file in a parent folder would give it. Pages
// without an opengraph-image file of their own spread this in so a shared
// link still shows the brand card, the site name and og:type.
export const SITE_OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "AI Starter Kit: one of the world's largest free AI prompt libraries, by our count",
} as const;

export function ogBase(image: { url: string; width?: number; height?: number; alt?: string } = SITE_OG_IMAGE) {
  return { type: "website" as const, siteName: SITE_NAME, images: [image] };
}
