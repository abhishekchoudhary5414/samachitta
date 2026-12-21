import { escapeXml, getSitemapEntries } from "@/lib/dynamic-sitemaps";

export const dynamic = "force-dynamic";

function xmlResponse(body: string, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ segments: string[] }> },
) {
  const { segments } = await context.params;
  let group: string;
  let category: string | undefined;
  let pageToken: string;

  if (segments.length === 2) {
    [group, pageToken] = segments;
  } else if (segments.length === 3 && ["cities", "intent", "topics", "learn"].includes(segments[0])) {
    group = segments[0];
    [, category, pageToken] = segments;
  } else {
    return xmlResponse("Not found", 404);
  }

  const pageMatch = /^(\d+)\.xml$/.exec(pageToken);
  if (!pageMatch) return xmlResponse("Not found", 404);
  const pageNumber = Number(pageMatch[1]);
  const entries = await getSitemapEntries(group, pageNumber, category);
  if (!entries?.length) return xmlResponse("Not found", 404);

  const xmlEntries = entries.map(({ url, lastModified }) =>
    `<url><loc>${escapeXml(url)}</loc>${lastModified ? `<lastmod>${lastModified.toISOString()}</lastmod>` : ""}</url>`,
  ).join("");

  return xmlResponse(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${xmlEntries}</urlset>`,
  );
}
