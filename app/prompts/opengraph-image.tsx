import { ImageResponse } from "next/og";
import { getLiveCategoryCount } from "@/lib/prompt-store";
import { categoryFigure, seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";

export const alt = "AI prompt library";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

export default async function OG() {
  const [stats, liveCategories] = await Promise.all([getSeoStats(), getLiveCategoryCount()]);
  const counts = seoCounts(stats);
  const cats = categoryFigure(counts, liveCategories);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#fbfaf7", color: "#0B1F44" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>AI Starter <span style={{ background: "#fde68a", padding: "0 12px", borderRadius: 10, marginLeft: 8 }}>Kit</span></div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.05, marginTop: 30, letterSpacing: -2 }}>{`${counts.total} AI prompts`}</div>
        <div style={{ display: "flex", fontSize: cats.completeNote ? 30 : 34, color: "#5b6170", marginTop: 26 }}>{`${cats.value} categories${cats.completeNote} · ${counts.free} free to copy`}</div>
        <div style={{ fontSize: 30, marginTop: 40 }}>AI Starter Kit</div>
      </div>
    ),
    size,
  );
}
