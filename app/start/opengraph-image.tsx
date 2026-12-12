import { ImageResponse } from "next/og";
import { START_PROMPT_COUNT, START_SECTIONS } from "@/lib/start-here";

export const alt = `${START_PROMPT_COUNT} free ChatGPT prompts for small business owners`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 72, background: "#fbfaf7", color: "#0B1F44" }}>
        <div style={{ display: "flex", fontSize: 34, fontWeight: 800 }}>AI Starter <span style={{ background: "#fde68a", padding: "0 12px", borderRadius: 10, marginLeft: 8 }}>Kit</span></div>
        <div style={{ display: "flex", fontSize: 62, fontWeight: 800, lineHeight: 1.05, marginTop: 22, letterSpacing: -1, maxWidth: 1050 }}>{`${START_PROMPT_COUNT} free ChatGPT prompts for your shop`}</div>
        <div style={{ display: "flex", fontSize: 30, color: "#5b6170", marginTop: 14 }}>Free to copy. No signup. One tap opens ChatGPT.</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 34, maxWidth: 1060 }}>
          {START_SECTIONS.map((s) => (
            <div key={s.id} style={{ display: "flex", fontSize: 28, fontWeight: 700, background: "#fff", border: "3px solid #0B1F44", borderRadius: 16, padding: "10px 20px" }}>{s.heading}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
