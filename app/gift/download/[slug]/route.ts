import { GIFT_KITS, getGiftKit, giftKitFile } from "@/lib/gift-kits";
import { SITE_URL } from "@/lib/util";

// Plain-text download of one gift prompt, so it can be saved on a phone and
// shared on WhatsApp as a file.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return GIFT_KITS.map((k) => ({ slug: k.slug }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const kit = getGiftKit(slug);
  if (!kit) return new Response("Not found", { status: 404 });
  return new Response(giftKitFile(kit, SITE_URL), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="aikitstart-${kit.slug}.txt"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
