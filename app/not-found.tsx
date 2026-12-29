import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  // Next.js already adds <meta name="robots" content="noindex"> to 404s;
  // a second robots tag here printed two conflicting robots metas.
};

const LINKS: [string, string][] = [
  ["/prompts", "The prompt library"],
  ["/start", "50 prompts for your business"],
  ["/free-tools", "Free tools for your shop"],
  ["/collections", "Collections"],
  ["/collections/chatgpt-prompts-for-students", "Prompts for students"],
  ["/collections/ai-prompts-for-business", "Prompts for business"],
  ["/collections/ai-prompts-for-coding", "Prompts for coding"],
  ["/collections/free-ai-prompts", "Free AI prompts"],
];

export default function NotFound() {
  return (
    <div className="prose">
      <h1>Page not found</h1>
      <p>We couldn&apos;t find that page. Search for what you need:</p>
      <form className="search" action="/prompts/search" role="search">
        <input name="q" placeholder="Search prompts, e.g. “Diwali poster”" aria-label="Search prompts" maxLength={80} />
        <button className="btn">Search</button>
      </form>
      <p>Or try one of these:</p>
      <ul>
        {LINKS.map(([href, label]) => (
          <li key={href}><Link href={href}>{label}</Link></li>
        ))}
      </ul>
      <p><Link href="/">Go to the home page →</Link></p>
    </div>
  );
}
