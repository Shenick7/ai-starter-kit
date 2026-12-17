import Link from "next/link";
import type { Metadata } from "next";
import PromptCard from "@/components/PromptCard";
import { SignupForm } from "@/components/Forms";
import JsonLd from "@/components/JsonLd";
import { guideBySlug } from "@/lib/all-guides";
import { CLAUDE_SKILLS, SKILL_COUNT, SKILL_PACKS, skillPrompt, skillsInPack } from "@/lib/claude-skills";
import { hubItemListJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/util";

const BUSINESS_GUIDES = [
  "best-ai-tools-for-small-business-in-india",
  "best-ai-tools-for-whatsapp-business-in-india",
  "chatgpt-prompts-for-retail-shop",
  "chatgpt-prompts-in-tamil-for-shop-owners",
  "chatgpt-prompts-for-bakery-business",
  "chatgpt-vs-gemini-which-is-best-for-beginners-in-india",
].flatMap((slug) => {
  const guide = guideBySlug(slug);
  return guide ? [guide] : [];
});

// Free Claude skills for shops: downloadable SKILL.md folders, grouped in
// packs, each with a plain prompt version for any chat AI. Static page.
const URL = `${SITE_URL}/claude-skills`;
const TITLE = `${SKILL_COUNT} Free Claude Skills for Shops and Small Businesses`;
const DESCRIPTION = `${SKILL_COUNT} free Claude skills for Indian shops, travel agents and small businesses: WhatsApp orders, Google review replies, festival posts, quotations and more. Download the zip and add it to Claude, or copy the prompt into ChatGPT. No signup.`;
const SHARE_TEXT = `${SKILL_COUNT} free Claude skills for shops: WhatsApp replies, review replies, festival posts, quotations. Add them to Claude or copy into ChatGPT: ${URL}`;
const dl = (file: string) => `/claude-skills/download/${file}`;

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | AI Starter Kit` },
  description: DESCRIPTION,
  alternates: { canonical: "/claude-skills" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function ClaudeSkillsPage() {
  return (
    <div>
      <JsonLd data={hubItemListJsonLd({
        url: URL,
        name: TITLE,
        description: DESCRIPTION,
        crumbs: [{ name: "Home", url: SITE_URL }, { name: "Claude skills", url: URL }],
        items: CLAUDE_SKILLS.map((s) => ({ name: s.title, url: `${URL}#${s.id}` })),
      })} />
      <p className="crumbs"><Link href="/">Home</Link> / Claude skills</p>
      <div className="prose">
        <h1>{`${SKILL_COUNT} free Claude skills for your shop 🧰`}</h1>
        <p>
          A skill teaches Claude one job, the way you would teach a new staff member: what to ask you first, the steps, and the rules. Add a skill once, and Claude does that job properly every time you ask. <strong>Free. No signup.</strong>
        </p>
        <p>
          Every skill also comes as a ready prompt, so it works in ChatGPT, Gemini or any chat AI too.
        </p>
        <p><a className="btn" href={dl("all.zip")} download>{`Download all ${SKILL_COUNT} skills (zip)`}</a></p>
        <nav className="chips" aria-label="Jump to a pack">
          {SKILL_PACKS.map((p) => (
            <a key={p.id} className="chip-btn" href={`#${p.id}`}>{`${p.emoji} ${p.name} (${skillsInPack(p.id).length})`}</a>
          ))}
          <a className="chip-btn" href="#how">How to add a skill</a>
        </nav>
      </div>

      <section className="prose" aria-labelledby="three-steps" style={{ maxWidth: "none" }}>
        <h2 id="three-steps">Three messages and it&apos;s done</h2>
        <ol className="big-steps">
          <li>
            <span className="num" aria-hidden="true">1</span>
            <h3>Add the skill</h3>
            <p>Download the zip and add it to Claude, or copy its prompt into ChatGPT or Gemini. Free, and nothing to buy.</p>
          </li>
          <li>
            <span className="num" aria-hidden="true">2</span>
            <h3>Tell it about your shop</h3>
            <p>What you sell, your town, your colours and your real prices. &quot;A swipe post for my sweet shop&quot; is enough to begin.</p>
          </li>
          <li>
            <span className="num" aria-hidden="true">3</span>
            <h3>Fix it by chatting</h3>
            <p>&quot;Bigger price.&quot; &quot;Write it in Tamil.&quot; &quot;Less text on slide three.&quot; Every change is one short message.</p>
          </li>
        </ol>
        <p className="big-claim">You don&apos;t need to be a designer. You need to know your customers, and <span className="ink-mark">you already do</span>.</p>
        <p>The AI handles the layout, the wording and the checking. You bring what it can&apos;t: knowing what looks right for your shop and what your customers will notice.</p>
      </section>

      {SKILL_PACKS.map((pack) => (
        <section key={pack.id} id={pack.id}>
          <h2 className="sec">{`${pack.emoji} ${pack.name}`}</h2>
          <p className="muted" style={{ marginTop: -6 }}>
            {pack.blurb} <a href={dl(`pack-${pack.id}.zip`)} download>Download this pack</a>
          </p>
          <div className="grid" style={{ alignItems: "start" }}>
            {skillsInPack(pack.id).map((s) => (
              <article key={s.id} className="card" id={s.id}>
                <code style={{ fontSize: 13 }}>{`/${s.id}`}</code>
                <h3>{s.title}</h3>
                <p>{s.oneLine}</p>
                <p style={{ fontSize: 13.5 }}><strong>It asks you for:</strong> {s.ask.map((a) => a.charAt(0).toLowerCase() + a.slice(1)).join(", ")}.</p>
                {s.example && (
                  <details className="example">
                    <summary>See an example answer</summary>
                    <div className="example-answer">
                      <p className="example-label">You give it</p>
                      <p className="example-text" style={{ fontSize: 14 }}>{s.example.input}</p>
                      <p className="example-label" style={{ marginTop: 10 }}>It writes (made-up sample shop)</p>
                      <p className="example-text" style={{ fontSize: 14 }}>{s.example.answer}</p>
                    </div>
                  </details>
                )}
                <p><a className="btn ghost" href={dl(`${s.id}.zip`)} download style={{ padding: "8px 12px", fontSize: 14 }}>Download skill</a></p>
                <details className="example">
                  <summary>Use it in ChatGPT or Gemini instead</summary>
                  <PromptCard prompt={{ id: `claude-skill-${s.id}`, title: s.title, category: "claude-skills", text: skillPrompt(s) }} />
                </details>
              </article>
            ))}
          </div>
        </section>
      ))}

      <div className="prose">
        <h2 id="how">How to add a skill to Claude</h2>
        <p>Skills work on Claude&apos;s free and paid plans. These steps follow Claude&apos;s own help page on skills as of December 2026; the menu names may change.</p>
        <ol>
          <li>In Claude, open <strong>Settings</strong> and make sure file creation is turned on (it is called &quot;Code execution and file creation&quot; or &quot;Create and edit files&quot;).</li>
          <li>Download one skill&apos;s zip from this page. Don&apos;t unzip it.</li>
          <li>Open <strong>Plugins</strong> in Claude&apos;s sidebar, choose <strong>Add</strong>, then <strong>Upload plugin</strong>, and pick the zip. If your sidebar shows <strong>Customize</strong> instead, go to Customize, Skills, the + button, and upload it there.</li>
          <li>Now just ask, for example: &quot;Reply to this WhatsApp order&quot;, and paste the message. Claude uses the skill on its own.</li>
        </ol>
        <p>
          Using Claude Code on a computer? Unzip a pack or the full download into the <code>.claude/skills</code> folder of your project, and each skill works as a slash command, such as <code>/google-review-reply</code>.
        </p>
        <h2>What every skill promises</h2>
        <ul>
          <li>It asks for prices, dates and offers instead of making them up.</li>
          <li>It writes short, plain messages a customer reads in seconds.</li>
          <li>It writes in English, Tamil, Hindi, Tanglish or Hinglish when you ask.</li>
          <li>Examples use made-up shops. Read every answer before you send it under your name.</li>
        </ul>
        <h2>Send this to a friend with a shop</h2>
        <p>
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
        </p>
        <section className="signup">
          <h2>Get new skills as we add them</h2>
          <p>One AI trick a week for your business. Free, and you can leave any time.</p>
          <SignupForm source="claude-skills" />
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
          <li><Link href="/start">50 free ChatGPT prompts for your shop</Link>: WhatsApp replies, reviews, offers and listings.</li>
          <li><Link href="/review-reply">Google review reply maker</Link>: paste a review and get a polite owner reply.</li>
          <li><Link href="/festival-posts">Festival post maker</Link>: a ready post for Pongal, New Year or any offer.</li>
          <li><Link href="/reel-hooks">Reel hooks for shops</Link>: opening lines that make people watch your Reels.</li>
          <li><Link href="/shop-tools">Free shop calculators</Link>: GST, margin, discount, EMI and a quote maker.</li>
        </ul>
        <p className="muted" style={{ fontSize: 13 }}>{`${CLAUDE_SKILLS.length} skills in ${SKILL_PACKS.length} packs. Claude is a product of Anthropic; this page is not made or endorsed by Anthropic.`}</p>
      </div>
    </div>
  );
}
