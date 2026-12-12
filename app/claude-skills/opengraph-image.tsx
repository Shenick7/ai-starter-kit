import { ImageResponse } from "next/og";
import { SKILL_COUNT, SKILL_PACKS } from "@/lib/claude-skills";

export const alt = `${SKILL_COUNT} free Claude skills for shops and small businesses`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 72, background: "#fbfaf7", color: "#0B1F44" }}>
        <div style={{ display: "flex", fontSize: 34, fontWeight: 800 }}>AI Starter <span style={{ background: "#a78bfa", padding: "0 12px", borderRadius: 10, marginLeft: 8 }}>Kit</span></div>
        <div style={{ display: "flex", fontSize: 62, fontWeight: 800, lineHeight: 1.05, marginTop: 22, letterSpacing: -1 }}>{`${SKILL_COUNT} free Claude skills for your shop`}</div>
        <div style={{ display: "flex", fontSize: 30, color: "#5b6170", marginTop: 14 }}>WhatsApp replies, review replies, festival posts, quotations. No sign-up.</div>
        <div style={{ display: "flex", gap: 14, marginTop: 34, flexWrap: "wrap" }}>
          {SKILL_PACKS.slice(0, 6).map((g) => (
            <div key={g.id} style={{ display: "flex", fontSize: 26, fontWeight: 700, background: "#fff", border: "3px solid #0B1F44", borderRadius: 16, padding: "10px 18px" }}>{g.name}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
