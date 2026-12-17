import Link from "next/link";
import type { Metadata } from "next";
import PromptCard from "@/components/PromptCard";
import { SignupForm } from "@/components/Forms";
import JsonLd from "@/components/JsonLd";
import { guideBySlug } from "@/lib/all-guides";
import { CLAUDE_PROMPT_COUNT, CLAUDE_PROMPTS_2027, PROMPT_SECTIONS, promptId, promptsInSection } from "@/lib/claude-prompts-2027";
import { hubItemListJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";

const BUSINESS_GUIDES = [
  "best-ai-tools-for-small-business-in-india",
  "best-ai-tools-for-whatsapp-business-in-india",
  "chatgpt-prompts-for-retail-shop",
  "chatgpt-prompts-in-tamil-for-shop-owners",
  "how-to-make-a-resume-with-ai-in-india",
  "chatgpt-vs-gemini-which-is-best-for-beginners-in-india",
].flatMap((slug) => {
  const guide = guideBySlug(slug);
  return guide ? [guide] : [];
});

// 100 Claude prompts for 2027, grouped by job. Static page, our own wording.
const URL = `${SITE_URL}/claude-prompts`;
const TITLE = `${CLAUDE_PROMPT_COUNT} Claude Prompts for 2027: Business, Jobs and Travel`;
const DESCRIPTION = `${CLAUDE_PROMPT_COUNT} free Claude prompts for 2027, for shop owners, freelancers, job seekers and travel agents: customer replies, posts, Reels, pricing, staff, CVs and trip plans. Fill in the blanks and copy. No signup.`;
const SHARE_TEXT = `${CLAUDE_PROMPT_COUNT} free Claude prompts for 2027: customers, posts, Reels, pricing, CVs and trip plans. Fill the blanks and copy: ${URL}`;

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | AI Starter Kit` },
  description: DESCRIPTION,
  alternates: { canonical: "/claude-prompts" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function ClaudePromptsPage() {
  return (
    <div>
      <JsonLd data={hubItemListJsonLd({
        url: URL,
        name: TITLE,
        description: DESCRIPTION,
        crumbs: [{ name: "Home", url: SITE_URL }, { name: "Claude prompts", url: URL }],
        items: CLAUDE_PROMPTS_2027.map((x) => ({ name: x.title, url: `${URL}#${x.section}` })),
      })} />
      <p className="crumbs"><Link href="/">Home</Link> / Claude prompts</p>
      <div className="prose">
        <h1>{`${CLAUDE_PROMPT_COUNT} Claude prompts for 2027 🚀`}</h1>
        <p>
          Ready prompts for the work you do every week: replying to customers, posting, pricing, hiring, job hunting and planning trips. Type your details into the blanks, then copy or open the prompt in Claude. <strong>Free. No signup.</strong>
        </p>
        <p>They work just as well in ChatGPT, Gemini or any chat AI.</p>
        <nav className="chips" aria-label="Jump to a section">
          {PROMPT_SECTIONS.map((s) => (
            <a key={s.id} className="chip-btn" href={`#${s.id}`}>{`${s.emoji} ${s.name} (${promptsInSection(s.id).length})`}</a>
          ))}
        </nav>
      </div>

      {PROMPT_SECTIONS.map((section) => (
        <section key={section.id} id={section.id}>
          <h2 className="sec">{`${section.emoji} ${section.name}`}</h2>
          <p className="muted" style={{ marginTop: -6 }}>{section.blurb}</p>
          <div className="grid" style={{ alignItems: "start" }}>
            {promptsInSection(section.id).map((x) => (
              <PromptCard key={promptId(x)} prompt={{ id: `claude-2027-${promptId(x)}`, title: x.title, category: "claude-prompts", text: x.text }} />
            ))}
          </div>
        </section>
      ))}

      <div className="prose">
        <h2>Tips to get better answers</h2>
        <ul>
          <li>Fill every blank. The more real detail you give, the more useful the answer.</li>
          <li>Ask for changes in the same chat: &quot;shorter&quot;, &quot;in Tamil&quot;, &quot;more friendly&quot;.</li>
          <li>Check prices, dates and facts before you send anything under your name.</li>
        </ul>
        <h2>Send this to a friend</h2>
        <p>
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
        </p>
        <section className="signup">
          <h2>Get new prompts every week</h2>
          <p>One AI trick a week for your work. Free, and you can leave any time.</p>
          <SignupForm source="claude-prompts" />
        </section>
        <h2>Guides for Indian small businesses</h2>
        <ul>
          {BUSINESS_GUIDES.map((g) => (
            <li key={g.slug}><Link href={`/learn/${g.slug}`}>{g.title}</Link></li>
          ))}
        </ul>
        <p><Link href="/learn">All Learn guides</Link></p>
        <h2>Want more?</h2>
        <ul>
          <li><Link href="/claude-skills">Free Claude skills for shops</Link>: add a job to Claude once and reuse it.</li>
          <li><Link href="/start">50 free ChatGPT prompts for your shop</Link>: WhatsApp replies, reviews, offers and listings.</li>
          <li><Link href="/reel-hooks">Reel hooks for shops</Link>: opening lines that make people watch.</li>
          <li><Link href="/shop-tools">Free shop calculators</Link>: GST, margin, discount and EMI.</li>
        </ul>
        <p className="muted" style={{ fontSize: 13 }}>Claude is a product of Anthropic; this page is not made or endorsed by Anthropic.</p>
      </div>
    </div>
  );
}
