import { buildLlmsFull } from "@/lib/seo/llms";
import { SITE_URL } from "@/lib/seo/config";

export const revalidate = 1800;

export async function GET() {
  try {
    return new Response(await buildLlmsFull(), {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" },
    });
  } catch {
    return new Response(`# SamaChitta — Public information\n\n${SITE_URL}/about\n${SITE_URL}/courses\n${SITE_URL}/blog\n${SITE_URL}/contact\n`, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=300" },
    });
  }
}
