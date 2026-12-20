import { NextResponse } from "next/server";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawTitle = (searchParams.get("title") || "SamaChitta Mindfulness").slice(0, 90);
  const postType = searchParams.get("type") === "reel" ? "INSTAGRAM REEL" : "INSTAGRAM POST";
  const safeTitle = escapeXml(rawTitle);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#243b2d"/>
      <stop offset="100%" stop-color="#648b57"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#bg)"/>
  <circle cx="1050" cy="120" r="180" fill="rgba(247,250,243,0.06)"/>
  <circle cx="150" cy="560" r="220" fill="rgba(247,250,243,0.05)"/>
  <rect x="80" y="80" width="230" height="44" rx="22" fill="rgba(247,250,243,0.16)"/>
  <text x="195" y="108" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" fill="#f7faf3" text-anchor="middle" letter-spacing="1.5">${postType}</text>
  <text x="80" y="320" font-family="Georgia, serif" font-size="52" font-weight="700" fill="#f7faf3">${safeTitle}</text>
  <text x="80" y="595" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="600" fill="#d9e5d2">SamaChitta • Meditate. Manifest. Grow.</text>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
