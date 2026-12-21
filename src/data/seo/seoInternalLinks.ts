import { seoLandings } from "./seoTopics";

export type InternalSeoLink = { href: string; label: string; reason: string };

export function getRelatedSeoLinks(category: string, currentSlug?: string, limit = 5): InternalSeoLink[] {
  return seoLandings
    .filter((page) => page.category === category && page.slug !== currentSlug)
    .slice(0, limit)
    .map((page) => ({
      href: page.type === "learn"
        ? `/learn/${page.slug}`
        : page.type === "intent"
          ? `/courses/${category}/${page.slug}`
          : `/learn/${category}/${page.slug}`,
      label: page.title,
      reason: page.type,
    }));
}
