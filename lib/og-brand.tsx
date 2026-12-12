// Shared look for the site-wide share images (root and /prompts): navy
// background, white text and the purple "Kit" badge from the site logo.
export function BrandCard({ sub }: { sub: string }) {
  const chip = { display: "flex", fontSize: 26, fontWeight: 700, background: "rgba(255,255,255,0.12)", border: "2px solid rgba(255,255,255,0.55)", borderRadius: 999, padding: "8px 20px", color: "#ffffff" } as const;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 80px", background: "#034694", color: "#ffffff" }}>
      <div style={{ display: "flex", alignItems: "center", fontSize: 40, fontWeight: 800 }}>
        AI Starter <span style={{ background: "#a78bfa", color: "#0B1F44", padding: "0 14px", borderRadius: 10, marginLeft: 10 }}>Kit</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 62, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1, maxWidth: 1040 }}>One of the World&apos;s Largest Free AI Prompt Libraries</div>
        <div style={{ display: "flex", fontSize: 32, color: "#dbeafe", marginTop: 18 }}>{sub}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 14 }}>
          <div style={chip}>Free to copy</div>
          <div style={chip}>No sign-up</div>
          <div style={chip}>Free tools for shops</div>
        </div>
        <div style={{ display: "flex", fontSize: 28, fontWeight: 700, color: "#dbeafe" }}>aikitstart.com</div>
      </div>
    </div>
  );
}
