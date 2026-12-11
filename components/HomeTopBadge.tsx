import Link from "next/link";
import { LARGEST_PATH } from "@/lib/seo-counts";

// Site-wide claim bar, rendered under the sponsor bar so it never replaces
// or covers the paid sponsor slot.
export default function HomeTopBadge({ total }: { total: string }) {
  return (
    <div className="topbadge">
      <Link href={LARGEST_PATH}>
        World&apos;s Largest AI Prompt Collection — largest in the world and India: {total} prompts. See the live numbers →
      </Link>
    </div>
  );
}
