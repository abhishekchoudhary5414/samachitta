import type { Metadata } from "next";
import type { SeoLanding } from "@/data/seo/seoTopics";
import { SITE_NAME } from "@/lib/seo/config";
import { generateCanonical } from "./generateCanonical";

export function generateSeoLandingMetadata(page: SeoLanding, canonicalPath: string): Metadata {
  const canonical = generateCanonical(canonicalPath);
  const title = `${page.title} | ${SITE_NAME}`;
  const description = page.summary.slice(0, 160);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
    openGraph: {
      type: page.type === "learn" ? "article" : "website",
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      images: [{ url: "/images/og-image.png", width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/images/og-image.png"] },
  };
}
