import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

const LINKS: [string, string][] = [
  ["/prompts", "Prompts"],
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
      <p>That page is not on this site. Try one of these:</p>
      <ul>
        {LINKS.map(([href, label]) => (
          <li key={href}><Link href={href}>{label}</Link></li>
        ))}
      </ul>
      <p>Or go <Link href="/">home</Link>.</p>
    </div>
  );
}
