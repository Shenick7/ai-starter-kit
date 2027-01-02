import Link from "next/link";
import Script from "next/script";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/util";
import { ogBase } from "@/lib/og-defaults";

// AI Tool Finder quiz (2 Jan 2027). The quiz itself is plain client-side JS in
// /public/tool-finder.js, reading tool data from /public/tool-finder-data.json.
const URL = `${SITE_URL}/tool-finder`;
const TITLE = "AI Tool Finder: Find the Best Free AI Tool for You";
const DESCRIPTION =
  "Answer 4 quick questions and get the best free AI tool for you, plus 2 alternatives. See why each fits, what is free, and a starter prompt. Free, no sign-up.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/tool-finder" },
  openGraph: { ...ogBase(), title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function ToolFinderPage() {
  return (
    <div className="tf-wrap">
      <style>{`
.tf-wrap{max-width:720px}
.tf-progress{margin:12px 0 6px;font-size:14px}
.tf-bar{height:8px;background:var(--line);border-radius:99px;overflow:hidden;margin-bottom:16px}
.tf-bar span{display:block;height:100%;background:var(--hard)}
.tf-q{margin:8px 0 14px;font-size:26px}
.tf-q:focus{outline:none}
.tf-options{display:grid;grid-template-columns:1fr;gap:12px}
.tf-option{display:block;width:100%;text-align:left;min-height:56px;padding:14px 16px;font-size:18px;font-weight:600;color:var(--ink);background:#fff;border:2px solid var(--hard);border-radius:var(--radius);cursor:pointer;line-height:1.3}
.tf-option:hover,.tf-option:focus-visible,.tf-option.tf-selected{background:#eef2ff}
.tf-nav{margin-top:14px}
.tf-back,.tf-copy{background:#fff;color:var(--ink);border:2px solid var(--line);border-radius:var(--radius);padding:10px 14px;font-size:15px;font-weight:600;cursor:pointer}
.tf-answers{list-style:none;padding:0;margin:0 0 8px;display:flex;flex-wrap:wrap;gap:8px}
.tf-answers li{border:1px solid var(--line);border-radius:99px;padding:4px 12px;font-size:14px;background:#f8fafc}
.tf-results{display:grid;gap:16px;margin-top:12px}
.tf-card{padding:16px}
.tf-best{border:2px solid var(--hard)}
.tf-card h3{margin:4px 0 8px;font-size:24px}
.tf-rank{margin:0;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--hard)}
.tf-prompt{background:#f8fafc;border:1px solid var(--line);border-radius:var(--radius);padding:10px 12px;margin:10px 0}
.tf-prompt p{margin:4px 0}
.tf-src{font-size:13px}
.tf-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.tf-status{min-height:1.4em}
.tf-shareurl{word-break:break-all}
@media (min-width:640px){.tf-options{grid-template-columns:1fr 1fr}}
`}</style>
      <p className="crumbs"><Link href="/">Home</Link> / Tool finder</p>
      <div className="prose">
        <h1>AI Tool Finder</h1>
        <p className="muted" style={{ fontSize: 19 }}>
          Answer 4 quick questions and get the best free AI tool for you, plus 2 alternatives. Free, no sign-up, works on your phone.
        </p>
      </div>
      <div id="tf-app" aria-live="polite">
        <noscript>
          <p>This quiz needs JavaScript. You can still browse <Link href="/tools">AI tools</Link> and <Link href="/free-tools">free tools</Link>.</p>
        </noscript>
        <p className="muted">Loading the quiz…</p>
      </div>
      <Script src="/tool-finder.js" strategy="afterInteractive" />
    </div>
  );
}
