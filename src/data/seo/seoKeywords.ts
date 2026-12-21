import { seoLandings } from "./seoTopics";

export const seoKeywords = seoLandings.map((page) => ({
  category: page.category,
  slug: page.slug,
  title: page.title,
  summary: page.summary,
  intent: page.type,
}));
