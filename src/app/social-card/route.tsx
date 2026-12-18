import { ImageResponse } from "next/og";

export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 76, color: "#fff7ed", background: "linear-gradient(145deg, #201a17 0%, #362319 72%, #74381f 100%)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, fontSize: 37, fontWeight: 700 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 70, height: 70, borderRadius: 20, background: "#c35632", color: "#fff7ed", fontSize: 35 }}>W</div>
          WarmMap Cards
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", fontSize: 75, fontWeight: 700, lineHeight: 1.05, letterSpacing: -4 }}>Digital business cards</div>
          <div style={{ display: "flex", fontSize: 32, color: "#fed7aa" }}>QR contact sharing, event contacts, and private notes</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
