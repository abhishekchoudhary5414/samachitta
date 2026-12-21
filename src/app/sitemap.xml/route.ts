import { escapeXml, getSitemapDescriptors } from "@/lib/dynamic-sitemaps";
import { SITE_URL } from "@/lib/seo/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const descriptors = await getSitemapDescriptors();
  const entries = descriptors.map((descriptor) =>
    `<sitemap><loc>${escapeXml(new URL(descriptor.path, SITE_URL).toString())}</loc></sitemap>`,
  ).join("");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</sitemapindex>`,
    { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
