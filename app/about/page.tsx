import Link from "next/link";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/util";
import { ogBase } from "@/lib/og-defaults";

export const metadata: Metadata = {
  title: "About",
  description: "One of the world's largest free AI prompt libraries, by our count, with free tools for shops and a beginner's guide to AI tools. Run by Shenick Jain from Ambur, Tamil Nadu.",
  alternates: { canonical: "/about" },
  openGraph: { ...ogBase(), url: "https://aikitstart.com/about" },
};

export default function About() {
  return (
    <article className="prose">
      <p className="crumbs"><Link href="/">Home</Link> / About</p>
      <h1>About AI Starter Kit</h1>
      <p className="muted">One of the world&apos;s largest free AI prompt libraries, by our count, with free tools for shops and a guide to AI tools for complete beginners.</p>
      <p>
        <Link href="/largest-ai-prompt-library">See the live counts →</Link>
      </p>

      <h2>Who runs it</h2>
      <p>
        AI Starter Kit is run by Shenick Jain from Ambur, Tamil Nadu, India. Shenick also runs{" "}
        <a href="https://sjtravel.in" target="_blank" rel="noopener me">SJ Tours and Travels</a> and the family two-wheeler parts shop, Arihant Auto Parts. He built this
        site because he kept getting the same question from friends, family and customers:
        &ldquo;Which AI tool should I use — and where do I start?&rdquo;
      </p>
      <p>
        <Link href="/about/shenick-jain">More about Shenick Jain →</Link>
      </p>

      <h2>Why it exists</h2>
      <p>
        Most AI help online is written for people who already know the field. This site is for
        everyone else: shop owners, students, teachers, travellers and families. It has three parts:
      </p>
      <ul>
        <li><b><Link href="/prompts">The prompt library</Link>:</b> free, ready-to-copy prompts sorted into categories, from business and exams to festivals and travel. Open any prompt in ChatGPT, Claude, Gemini or Grok with one click.</li>
        <li><b><Link href="/free-tools">Free tools for shops</Link>:</b> a festival post maker, a Google review reply maker, Reel hooks, shop calculators and free Claude skills.</li>
        <li><b><Link href="/tools">AI tools for beginners</Link>:</b> for each task, such as writing an email, making slides or editing a video, the easiest tool to start with, how to start in 5 minutes, and whether the free plan is enough.</li>
      </ul>
      <p>No jargon, no coding, and no sign-up needed to read.</p>

      <h2>How the prompts are made</h2>
      <p>
        The prompts are written with the help of AI. About 190 categories were planned and
        written with extra care; the rest are generated in bulk. Every prompt is checked
        automatically for duplicates, and the numbers are counted live (see{" "}
        <Link href="/largest-ai-prompt-library/methodology">how we count</Link>). Prompts are not
        each reviewed by a person, so if one reads badly, please{" "}
        <Link href="/contact">tell us</Link> and we will fix it.
      </p>

      <h2>How tools are chosen</h2>
      <p>
        We list tools that a complete beginner can start using in a few minutes, on a phone or
        a basic laptop. For every tool we check its own pricing page before we write about it,
        and we say plainly whether it has a free plan, what that plan covers and where it stops.
      </p>
      <p>
        Our free-plan verdicts are editorial — they are never sold. A company can pay to be
        featured on the site (see the <Link href="/sponsor">Advertise</Link> page), but a featured
        listing is always clearly labelled, and no payment can change a free-plan verdict or
        buy a recommendation. Regular listings are free.
      </p>
      <p>
        Some &ldquo;Open&rdquo; buttons are affiliate links: if you sign up or pay through one,
        we may earn a commission at no extra cost to you. Every affiliate link is labelled
        on the tool&rsquo;s page, and it never affects the free-plan verdict or the order
        tools are shown in. Most tools here have no affiliate link at all.
      </p>

      <h2>What this site is not</h2>
      <p>
        AI Starter Kit is not an AI tool itself, and it does not sell AI tools. When you click
        through to a tool, you leave this site and use that tool&rsquo;s own website, under its
        own terms and privacy policy. We are not responsible for what those tools do, what they
        charge, or what they do with your data — always check their pricing page before you pay.
      </p>

      <h2>Contact</h2>
      <p>
        Questions, corrections or a tool to suggest? Use the <Link href="/contact">contact page</Link> or
        the <Link href="/submit">submit a tool</Link> form. If you spot a price or a free-plan detail
        that has changed, please tell us — keeping that information honest is the whole point of
        this site.
      </p>
    </article>
  );
}
