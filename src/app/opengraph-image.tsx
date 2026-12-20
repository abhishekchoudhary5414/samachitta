import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "SamaChitta — Online Meditation & Manifestation Courses";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #F7FAF3 0%, #FFFFFF 60%, #E1E9DC 100%)",
          color: "#243B2D",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            fontSize: "28px",
            fontWeight: 700,
            color: "#355E3B",
          }}
        >
          <img
            src="https://www.samachitta.com/logo/logo.png"
            width="56"
            height="56"
            style={{ width: 56, height: 56, objectFit: "contain", borderRadius: 12 }}
          />
          <span>SamaChitta</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "920px" }}>
          <div style={{ fontSize: "64px", fontWeight: 700, lineHeight: 1.12, color: "#243B2D" }}>
            Manage Stress with Calm, Practical Tools
          </div>
          <div style={{ fontSize: "30px", lineHeight: 1.4, color: "#344638" }}>
            Mindfulness, breathing and simple daily routines for steadier thoughts and lasting calm.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", padding: "18px 36px", backgroundColor: "#648B57", color: "#FFFFFF", borderRadius: "9999px", fontSize: "28px", fontWeight: 700 }}>
            Learn Simple Ways to Manage Stress →
          </div>
          <div style={{ fontSize: "22px", color: "#788675", fontWeight: 600 }}>www.samachitta.com</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
