import { ImageResponse } from "next/og";
import { HOOK_COUNT, HOOK_GROUPS } from "@/lib/reel-hooks";

export const alt = `${HOOK_COUNT} free Reel hooks for shops and small businesses`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 72, background: "#fbfaf7", color: "#0B1F44" }}>
        <div style={{ display: "flex", fontSize: 34, fontWeight: 800 }}>AI Starter <span style={{ background: "#a78bfa", padding: "0 12px", borderRadius: 10, marginLeft: 8 }}>Kit</span></div>
        <div style={{ display: "flex", fontSize: 62, fontWeight: 800, lineHeight: 1.05, marginTop: 22, letterSpacing: -1 }}>{`${HOOK_COUNT} Reel hooks for your shop`}</div>
        <div style={{ display: "flex", fontSize: 30, color: "#5b6170", marginTop: 14 }}>Opening lines that stop the scroll. Plus a free hook maker. No sign-up.</div>
        <div style={{ display: "flex", gap: 14, marginTop: 34, flexWrap: "wrap" }}>
          {HOOK_GROUPS.slice(0, 6).map((g) => (
            <div key={g.id} style={{ display: "flex", fontSize: 26, fontWeight: 700, background: "#fff", border: "3px solid #0B1F44", borderRadius: 16, padding: "10px 18px" }}>{g.name.split(" ")[0]}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
