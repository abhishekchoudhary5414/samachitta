import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Samachitta — Online Meditation & Manifestation Courses";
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
          <div
            style={{
              width: "18px",
              height: "18px",
              borderRadius: "50%",
              backgroundColor: "#648B57",
            }}
          />
          <span>Samachitta</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "920px" }}>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 700,
              lineHeight: 1.12,
              color: "#243B2D",
            }}
          >
            Online Meditation &amp; Manifestation Courses
          </div>
          <div
            style={{
              fontSize: "30px",
              lineHeight: 1.4,
              color: "#344638",
            }}
          >
            Guided practices, 1-on-1 coaching, and mental wellness tools for daily calm and clarity.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "18px 36px",
              backgroundColor: "#648B57",
              color: "#FFFFFF",
              borderRadius: "9999px",
              fontSize: "28px",
              fontWeight: 700,
            }}
          >
            Start Your Practice Today →
          </div>
          <div
            style={{
              fontSize: "22px",
              color: "#788675",
              fontWeight: 600,
            }}
          >
            Self-Paced &amp; Live Sessions
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
