import Link from "next/link";
import type { Metadata } from "next";
import { SITE_URL, SITE_NAME } from "@/lib/util";

export const metadata: Metadata = {
  title: "Refund policy",
  description: "Refund policy for AI Starter Kit. The prompt library is free. Past prompt-pack sales are final.",
  alternates: { canonical: "/refund-policy" },
  openGraph: { url: `${SITE_URL}/refund-policy`, type: "website", siteName: SITE_NAME, images: "/opengraph-image" },
};

export default function RefundPolicy() {
  return (
    <article className="prose">
      <p className="crumbs"><Link href="/">Home</Link> / Refund policy</p>
      <h1>Refund policy</h1>
      <p className="muted">Last updated: 11 December 2026.</p>

      <h2>The library is free</h2>
      <p>
        The prompt library is free to read and copy on this site. We no longer sell prompt packs.
        You do not need to pay or sign in.
      </p>

      <h2>Past prompt packs</h2>
      <p>
        <b>Past pack sales are final. We do not give refunds on prompt packs.</b> A prompt
        pack was a digital file (PDF) shared on WhatsApp after payment, and once you have the
        file we cannot take it back. The same prompts are now free to read on the site.
      </p>
      <p>
        If you paid and did not receive your pack file on WhatsApp, message us with your
        payment screenshot and we will send it. If we sent the wrong file, message us and we
        will send the correct one.
      </p>

      <h2>If something goes wrong</h2>
      <p>
        WhatsApp us on{" "}
        <a href="https://wa.me/919566977211" target="_blank" rel="noopener noreferrer">
          +91 95669 77211
        </a>{" "}
        with your payment screenshot and the name of the pack.
      </p>
      <p>
        Questions? Email{" "}
        <a href="mailto:jainshenick@gmail.com">jainshenick@gmail.com</a> or use the{" "}
        <Link href="/contact">contact page</Link>.
      </p>
    </article>
  );
}
