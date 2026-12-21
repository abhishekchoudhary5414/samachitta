export const SEO_CATEGORY_SLUGS = ["meditation", "manifestation", "mindfulness"] as const;
export type SeoCategorySlug = (typeof SEO_CATEGORY_SLUGS)[number];

export type SeoPageRecord = {
  slug: string;
  category: SeoCategorySlug;
  title: string;
  summary: string;
  answer: string;
  audience?: string;
  steps?: string[];
  questions?: Array<{ question: string; answer: string }>;
};

export const SEO_BRAND_DESCRIPTION =
  "SamaChitta is an online wellness education platform offering meditation, manifestation and mindfulness courses and guided sessions. Its educational content is not medical or mental-health treatment.";

export const SEO_AUTHORSHIP_NOTE =
  "Course facts, prices and availability on this page are drawn from SamaChitta's published course records. Educational explanations are informational and do not replace professional healthcare.";
