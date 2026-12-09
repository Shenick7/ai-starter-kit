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
        Attempting the world record for the largest AI prompt library, not yet certified: {total} prompts. See the live numbers →
      </Link>
    </div>
  );
}
