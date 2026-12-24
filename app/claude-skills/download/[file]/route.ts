import { CLAUDE_SKILLS, SKILL_PACKS, skillById, skillMarkdown, skillsInPack, type ClaudeSkill } from "@/lib/claude-skills";
import { makeZip } from "@/lib/zip";
import { SITE_URL } from "@/lib/util";

// Zip downloads: one skill (<id>.zip), one pack (pack-<id>.zip) or all
// skills (all.zip). Each skill is a folder named after it, holding SKILL.md.
export const dynamic = "force-static";

export function generateStaticParams() {
  return [
    ...CLAUDE_SKILLS.map((s) => ({ file: `${s.id}.zip` })),
    ...SKILL_PACKS.map((p) => ({ file: `pack-${p.id}.zip` })),
    { file: "all.zip" },
  ];
}

function pick(file: string): ClaudeSkill[] | null {
  if (!file.endsWith(".zip")) return null;
  const name = file.slice(0, -4);
  if (name === "all") return CLAUDE_SKILLS;
  if (name.startsWith("pack-")) {
    const list = skillsInPack(name.slice(5));
    return list.length ? list : null;
  }
  const one = skillById(name);
  return one ? [one] : null;
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const skills = pick(file);
  if (!skills) return new Response("Not found", { status: 404 });
  const zip = makeZip(skills.map((s) => ({ path: `${s.id}/SKILL.md`, text: skillMarkdown(s, SITE_URL) })));
  return new Response(zip as BodyInit, {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${file}"`,
      "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
