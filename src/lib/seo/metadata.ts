import type { Metadata } from "next";
import { PAGE_SEO, SITE_NAME, SITE_URL } from "./config";

export function ogImageUrl(title: string, subtitle?: string, image?: string | null): string {
  if (image) return image;
  const params = new URLSearchParams({ title, ...(subtitle ? { subtitle } : {}) });
  return `${SITE_URL}/api/og?${params.toString()}`;
}

export function pageMetadata(path: string, overrides: Partial<{ title: string; description: string; image: string; noIndex: boolean }> = {}): Metadata {
  const defaults = PAGE_SEO[path] ?? { title: SITE_NAME, description: "Online meditation and wellness education from SamaChitta." };
  const title = overrides.title ?? defaults.title;
  const description = overrides.description ?? defaults.description;
  const canonical = path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
  const image = overrides.image
    ? ogImageUrl(title, description, overrides.image)
    : `${SITE_URL}/images/og-image.png`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: overrides.noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { type: "website", url: canonical, siteName: SITE_NAME, locale: "en_US", title, description, images: [{ url: image, width: 1200, height: 630, alt: `${title} | ${SITE_NAME}` }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}