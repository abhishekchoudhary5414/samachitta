/**
 * Sitemap <loc> values must be absolute URLs on the site's origin.
 * Canonical fields in the database may contain root-relative paths.
 */
export function normalizeSitemapUrl(canonical: string | null, fallback: string, siteUrl: string): string {
  const siteOrigin = new URL(siteUrl).origin;
  if (!canonical?.trim()) return fallback;

  try {
    const raw = canonical.trim();
    const candidate = /^[a-z][a-z\d+.-]*:/i.test(raw) || raw.startsWith("//")
      ? new URL(raw, siteOrigin)
      : new URL(raw.startsWith("/") ? raw : `/${raw}`, siteOrigin);

    if (!(["http:", "https:"].includes(candidate.protocol)) || candidate.origin !== siteOrigin) {
      return fallback;
    }

    candidate.search = "";
    candidate.hash = "";
    return candidate.toString();
  } catch {
    return fallback;
  }
}