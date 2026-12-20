import { ImageResponse } from "next/og";

export const runtime = "edge";
export const revalidate = 3600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "Manage Stress with Calm, Practical Tools").slice(0, 110);
  const subtitle = (searchParams.get("subtitle") || "Find steadier thoughts, deeper breathing and simple mindfulness practices for everyday life").slice(0, 180);

  try {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", background: "linear-gradient(135deg, #F7FAF3 0%, #FFFFFF 58%, #E1E9DC 100%)", color: "#243B2D", fontFamily: "sans-serif", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", right: -80, top: -150, width: 540, height: 540, borderRadius: 270, border: "2px solid #D6C77A", opacity: 0.42, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 390, height: 390, borderRadius: 195, border: "2px solid #648B57", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: 240, height: 240, borderRadius: 120, background: "rgba(100,139,87,.08)", border: "1px solid #D6C77A" }} />
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 700, color: "#355E3B" }}>
            <img
              src="https://www.samachitta.com/logo/logo.png"
              width="56"
              height="56"
              style={{ width: 56, height: 56, objectFit: "contain", borderRadius: 12 }}
            />
            <div style={{ display: "flex", alignItems: "center" }}>SamaChitta</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 920, position: "relative" }}>
            <div style={{ fontSize: title.length > 58 ? 48 : 62, fontWeight: 700, lineHeight: 1.12, color: "#243B2D" }}>{title}</div>
            <div style={{ fontSize: 28, lineHeight: 1.4, color: "#344638" }}>{subtitle}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", fontSize: 22, color: "#788675", fontWeight: 600 }}>Practical mindfulness, breathing and calm routines for everyday stress</div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
            <div style={{ display: "flex", alignItems: "center", padding: "16px 30px", borderRadius: 999, background: "#648B57", color: "#FFFFFF", fontSize: 24, fontWeight: 700 }}>
              Learn Simple Ways to Manage Stress →
            </div>
            <div style={{ fontSize: 21, color: "#788675", fontWeight: 600 }}>www.samachitta.com</div>
          </div>
        </div>
      ),
      { width: 1200, height: 630 },
    );
  } catch {
    return new Response("Open Graph image unavailable", { status: 500 });
  }
}
