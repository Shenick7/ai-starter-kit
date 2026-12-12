import { ImageResponse } from "next/og";

export const alt = "Free Google review reply maker for shops";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 72, background: "#fbfaf7", color: "#0B1F44" }}>
        <div style={{ display: "flex", fontSize: 34, fontWeight: 800 }}>AI Starter <span style={{ background: "#a78bfa", padding: "0 12px", borderRadius: 10, marginLeft: 8 }}>Kit</span></div>
        <div style={{ display: "flex", fontSize: 64, fontWeight: 800, lineHeight: 1.05, marginTop: 22, letterSpacing: -1 }}>Reply to a Google review in a minute</div>
        <div style={{ display: "flex", fontSize: 30, color: "#5b6170", marginTop: 14 }}>Paste the review, pick the stars, get 2 polite replies. Free, no sign-up.</div>
        <div style={{ display: "flex", gap: 14, marginTop: 34 }}>
          {["★★★★★ Thank them", "★★ Calm and helpful", "Any language"].map((t) => (
            <div key={t} style={{ display: "flex", fontSize: 30, fontWeight: 700, background: "#fff", border: "3px solid #0B1F44", borderRadius: 16, padding: "12px 22px" }}>{t}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
