"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Homepage-only badge, rendered right after the site-wide sponsor bar so it
// never replaces or covers the paid sponsor slot.
export default function HomeTopBadge({ total }: { total: string }) {
  const pathname = usePathname();
  if (pathname !== "/") return null;
  return (
    <div className="topbadge">
      <Link href="/largest-ai-prompt-library">
        <span aria-hidden="true">🏆 </span>World&apos;s largest AI prompt library: {total} prompts. See the live numbers →
      </Link>
    </div>
  );
}
