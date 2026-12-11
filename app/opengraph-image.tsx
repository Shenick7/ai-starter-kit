import { ImageResponse } from "next/og";
export const alt = "One of the World's Largest Free AI Prompt Libraries";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#fbfaf7", color: "#0B1F44" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>AI Starter <span style={{ background: "#fde68a", padding: "0 12px", borderRadius: 10, marginLeft: 8 }}>Kit</span></div>
        <div style={{ display: "flex", fontSize: 52, fontWeight: 800, lineHeight: 1.08, marginTop: 24, letterSpacing: -1, maxWidth: 1040 }}>One of the World&apos;s Largest Free AI Prompt Libraries</div>
        <div style={{ display: "flex", fontSize: 30, color: "#5b6170", marginTop: 18 }}>10 million+ prompts, free to copy</div>
        <div style={{ display: "flex", gap: 16, marginTop: 40, fontSize: 30 }}>
          {["✍️ Write", "📊 Slides", "🎬 Video", "📚 Study", "🎨 Images"].map((t) => <div key={t} style={{ background: "#fff", border: "2px solid #e7e4dc", borderRadius: 16, padding: "10px 20px" }}>{t}</div>)}
        </div>
      </div>
    ),
    size
  );
}
