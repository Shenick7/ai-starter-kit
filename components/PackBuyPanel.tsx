import dynamic from "next/dynamic";
import Link from "next/link";

// Buy panel for one category's 1,000-prompt pack (₹999).
// The three preview prompts are read from the database (passed in as the
// previewSamples prop) — lib/pack-previews.ts is no longer read here and
// stops growing. This file has no "use client", so the preview text does
// not grow the JavaScript sent to the browser. The copy button is a
// separate client chunk, loaded below the fold.

const CopyUpiButton = dynamic(() => import("./CopyUpiButton"));

const UPI_ID = "9566977211@upi";
const UPI_LINK = "upi://pay?pa=9566977211@upi&pn=Shenick%20Jain&am=999&cu=INR";
const WHATSAPP_NUMBER = "919566977211";

// Buyer reviews. The "What buyers say" section stays hidden until at least
// one review is added here.
// TODO (Shenick): add your first buyer review to show the section.
const PACK_REVIEWS: { name: string; text: string }[] = [];

export default function PackBuyPanel({
  label,
  slug,
  previewTitles,
  previewSamples = [],
}: {
  label: string;
  slug: string;
  previewTitles: string[];
  previewSamples?: { title: string; text: string }[];
}) {
  const samples = previewSamples;
  const waText = encodeURIComponent(
    `Hi Shenick, I paid ₹999 for the ${label} prompt pack (1,000 prompts). My payment reference (UTR): [paste it here]. I am attaching the payment screenshot.`
  );

  return (
    <section className="card featured" style={{ marginTop: 28 }}>
      <h2 style={{ marginTop: 0 }}>Get all 1,000 {label} prompts — ₹999</h2>
      <p>
        The 25 prompts above are free. The full pack has 1,000 {label.toLowerCase()} prompts —
        every one written for beginners, ready to copy into any AI tool.
      </p>
      {previewTitles.length > 0 && (
        <div>
          <p className="muted" style={{ fontSize: 14, marginBottom: 6 }}>
            A peek inside the pack (locked — full text comes with the pack):
          </p>
          <ul style={{ listStyle: "none", padding: 0, margin: "0 0 12px" }}>
            {previewTitles.map((t) => (
              <li key={t} className="muted" style={{ padding: "4px 0" }}>
                🔒 {t}
              </li>
            ))}
            <li className="muted" style={{ padding: "4px 0" }}>🔒 …and 995 more</li>
          </ul>
        </div>
      )}
      <h3 style={{ marginBottom: 6 }}>Free preview</h3>
      <p className="muted" style={{ fontSize: 14, marginTop: 0 }}>
        Three full prompts from this pack — try them free before you buy.
      </p>
      {samples.map((s) => (
        <article key={s.title} className="card">
          <h3>{s.title}</h3>
          <p className="prompt">{s.text}</p>
        </article>
      ))}
      <div className="box">
        <h3 style={{ marginTop: 0 }}>What you get</h3>
        <ul style={{ marginBottom: 0 }}>
          <li>1,000 prompts — one-time payment, no subscription.</li>
          <li>Format: PDF — one file with all the prompts.</li>
          <li>Delivery: on WhatsApp within 1 hour after payment is checked.</li>
          <li>Works in ChatGPT, Claude, Gemini and other AI tools.</li>
          <li>The 25 free prompts are included in the pack file too — 1,025 prompts in total.</li>
        </ul>
      </div>
      <h3 style={{ marginBottom: 6 }}>How to buy</h3>
      <ol style={{ marginTop: 0 }}>
        <li>
          <b>Pay ₹999 via UPI</b> — tap the button below (opens your UPI app), scan the QR code,
          or copy the UPI ID <code>{UPI_ID}</code>{" "}
          <CopyUpiButton upiId={UPI_ID} />
        </li>
        <li>
          <b>Send your payment screenshot on WhatsApp</b> — tap the WhatsApp button and attach
          the screenshot of your payment there.
        </li>
        <li>
          <b>Shenick shares the full pack file with you on WhatsApp</b> (1,000 paid
          prompts + the 25 free prompts) after checking your payment.
        </li>
      </ol>
      <p style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <a className="btn" href={UPI_LINK}>
          Pay ₹999 via UPI
        </a>
        <a
          className="btn ghost"
          href={`https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          I&apos;ve paid — send screenshot on WhatsApp
        </a>
      </p>
      <p style={{ margin: "4px 0 0" }}>
        <img
          src="/upi-qr-999.svg"
          alt="QR code to pay ₹999 via UPI for the prompt pack"
          width={180}
          height={180}
          loading="lazy"
          decoding="async"
        />
      </p>
      <p className="muted" style={{ fontSize: 14, marginBottom: 0 }}>
        Pay only ₹999 for this pack. One-time payment, no subscription. Refunds: see our{" "}
        <Link href="/refund-policy">Refund policy</Link>.
      </p>
      <section className="faq" aria-label="Common questions">
        <h2>Common questions</h2>
        <details>
          <summary>How do I pay?</summary>
          <p>Pay ₹999 with UPI — tap “Pay ₹999 via UPI” above, scan the QR code, or copy the UPI ID into your UPI app. We don’t take card payments on this site.</p>
        </details>
        <details>
          <summary>When do I get it?</summary>
          <p>After we check your payment, Shenick shares the pack file with you on WhatsApp — within 1 hour.</p>
        </details>
        <details>
          <summary>What format?</summary>
          <p>PDF. You get one PDF file with all the prompts — the 1,000 paid prompts plus the 25 free prompts.</p>
        </details>
        <details>
          <summary>Can I get a refund?</summary>
          <p>No. All sales are final — prompt packs are digital files. If you paid and did not get your pack within 1 hour, message us on WhatsApp and we will send it. See our <Link href="/refund-policy">Refund policy</Link>.</p>
        </details>
        <details>
          <summary>Can I use these for my business?</summary>
          <p>Yes. You can use the prompts for your own personal and business work. You can’t resell the pack, share the pack file, or publish the prompts as your own. See the <Link href="/terms">Terms</Link> for the full licence.</p>
        </details>
      </section>
      {PACK_REVIEWS.length > 0 && (
        <section aria-label="What buyers say">
          <h2>What buyers say</h2>
          {PACK_REVIEWS.map((r) => (
            <blockquote key={r.name}>
              <p>{r.text}</p>
              <p className="muted">— {r.name}</p>
            </blockquote>
          ))}
        </section>
      )}
    </section>
  );
}
