export interface InstagramMetadata {
  thumbnailUrl: string;
  title?: string;
  description?: string;
  source: "automatic" | "generated";
}

function extractMeta(html: string, propertyNames: string[]): string | null {
  for (const propertyName of propertyNames) {
    const escaped = propertyName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const patterns = [
      new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
      new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, "i"),
    ];

    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match?.[1]) return match[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
    }
  }
  return null;
}

export async function fetchInstagramMetadata(
  postUrl: string,
  fallbackTitle = "SamaChitta"
): Promise<InstagramMetadata> {
  const token =
    process.env.INSTAGRAM_ACCESS_TOKEN?.trim() ||
    process.env.FACEBOOK_APP_TOKEN?.trim();

  if (token) {
    try {
      const oembed = await fetch(
        `https://graph.facebook.com/v18.0/instagram_oembed?url=${encodeURIComponent(postUrl)}&access_token=${encodeURIComponent(token)}&fields=thumbnail_url,title`,
        { cache: "no-store" }
      );
      if (oembed.ok) {
        const data = (await oembed.json()) as { thumbnail_url?: string; title?: string };
        if (data.thumbnail_url) {
          return { thumbnailUrl: data.thumbnail_url, title: data.title, source: "automatic" };
        }
      }
    } catch {
      // Continue to public HTML metadata fallback.
    }
  }

  try {
    const parsed = new URL(postUrl);
    const candidates = [parsed.toString(), `${parsed.origin}${parsed.pathname}embed/captioned/`];

    for (const candidate of candidates) {
      const response = await fetch(candidate, {
        cache: "no-store",
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; SamaChittaBot/1.0; +https://www.samachitta.com)",
          Accept: "text/html,application/xhtml+xml",
        },
      });

      if (!response.ok) continue;
      const html = await response.text();
      const thumbnailUrl =
        extractMeta(html, ["og:image", "twitter:image", "twitter:image:src"]) ||
        null;

      if (thumbnailUrl) {
        return {
          thumbnailUrl,
          title: extractMeta(html, ["og:title", "twitter:title"])
            || undefined,
          description: extractMeta(html, ["og:description", "twitter:description"])
            || undefined,
          source: "automatic",
        };
      }
    }
  } catch {
    // Continue to branded fallback.
  }

  const type = postUrl.includes("/reel/") ? "reel" : "image";
  return {
    thumbnailUrl: `/api/social-media/thumbnail?title=${encodeURIComponent(fallbackTitle)}&type=${type}`,
    source: "generated",
  };
}
