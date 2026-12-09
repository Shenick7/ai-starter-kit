import { ImageResponse } from "next/og";
import { seoCounts } from "@/lib/seo-counts";
import { getSeoStats } from "@/lib/seo-stats";

export const alt = "AI prompt library";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

export default async function OG() {
  const counts = seoCounts(await getSeoStats());
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#fbfaf7", color: "#16181d" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>AI Starter <span style={{ background: "#fde68a", padding: "0 12px", borderRadius: 10, marginLeft: 8 }}>Kit</span></div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.05, marginTop: 30, letterSpacing: -2 }}>{`${counts.total} AI prompts`}</div>
        <div style={{ display: "flex", fontSize: 34, color: "#5b6170", marginTop: 26 }}>{`${counts.cats} categories · ${counts.free} free to copy`}</div>
        <div style={{ fontSize: 30, marginTop: 40 }}>World's largest AI prompt library · AI Starter Kit</div>
      </div>
    ),
    size,
  );
}
