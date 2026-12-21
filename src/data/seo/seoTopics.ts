import { seoAudiences } from "./seoAudiences";
import { seoBenefits } from "./seoBenefits";
import { seoIntents } from "./seoIntents";
import { seoQuestions } from "./seoQuestions";
import type { SeoCategorySlug, SeoPageRecord } from "./seoConfig";

export type SeoLandingType = "intent" | "benefit" | "audience" | "learn";
export type SeoLanding = SeoPageRecord & { type: SeoLandingType };

export const seoLandings: SeoLanding[] = [
  ...seoIntents.map((record) => ({ ...record, type: "intent" as const })),
  ...seoBenefits.map((record) => ({ ...record, type: "benefit" as const })),
  ...seoAudiences.map((record) => ({ ...record, type: "audience" as const })),
  ...seoQuestions.map((record) => ({ ...record, type: "learn" as const })),
];

export function findSeoLanding(type: SeoLandingType, category: string, slug: string): SeoLanding | null {
  return seoLandings.find((page) => page.type === type && page.category === category && page.slug === slug) ?? null;
}

export function getSeoLandingByPath(category: string, slug: string): SeoLanding | null {
  return seoLandings.find((page) => page.category === category && page.slug === slug) ?? null;
}

export type SeoCourseEvidence = { level: string; deliveryType: string; description?: string };

export function hasSeoLandingEvidence(page: SeoLanding, courses: SeoCourseEvidence[]): boolean {
  if (page.slug === "for-beginners" && page.type === "intent") return courses.some((course) => course.level === "BEGINNER");
  if (page.slug === "live-classes" && page.type === "intent") return courses.some((course) => course.deliveryType.toUpperCase().includes("LIVE"));
  return true;
}

export function getEligibleSeoLandingPages(
  type: SeoLandingType,
  category: SeoCategorySlug,
  courses: SeoCourseEvidence[],
): SeoLanding[] {
  return seoLandings.filter((page) =>
    page.type === type && page.category === category && hasSeoLandingEvidence(page, courses),
  );
}
