import { prisma } from "@/lib/prisma";
import { findSeoLanding, getEligibleSeoLandingPages, type SeoLanding, type SeoLandingType } from "@/data/seo/seoTopics";
import type { SeoCategorySlug } from "@/data/seo/seoConfig";
import type { SeoCourseSummary } from "./generateStructuredData";

export type SeoLandingData = {
  page: SeoLanding;
  canonicalPath: string;
  categoryName: string;
  courses: SeoCourseSummary[];
  lastModified: Date;
};

export function getSeoLandingPath(page: SeoLanding): string {
  if (page.type === "intent") return `/courses/${page.category}/${page.slug}`;
  if (page.type === "learn") return `/learn/${page.slug}`;
  return `/learn/${page.category}/${page.slug}`;
}

export async function getSeoLandingData(
  type: SeoLandingType,
  categorySlug: string,
  slug: string,
): Promise<SeoLandingData | null> {
  const page = findSeoLanding(type, categorySlug, slug);
  if (!page) return null;

  const category = await prisma.courseCategory.findFirst({
    where: { slug: categorySlug, isPublished: true },
    select: { id: true, name: true, updatedAt: true },
  });
  if (!category) return null;

  const courses = await prisma.course.findMany({
    where: { categoryId: category.id, isPublished: true, isArchived: false, noIndex: false },
    select: {
      title: true,
      slug: true,
      subtitle: true,
      description: true,
      level: true,
      durationLabel: true,
      sessionCount: true,
      deliveryType: true,
      priceUsd: true,
      discountPriceUsd: true,
      updatedAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  if (!courses.length || !getEligibleSeoLandingPages(page.type, page.category, courses).some((item) => item.slug === page.slug)) return null;

  const pageLastModified = courses.reduce((latest, course) => course.updatedAt > latest ? course.updatedAt : latest, category.updatedAt);
  return {
    page,
    canonicalPath: getSeoLandingPath(page),
    categoryName: category.name,
    courses: courses.slice(0, 12).map((course) => {
      const hasDiscount = course.discountPriceUsd !== null && course.discountPriceUsd < course.priceUsd;
      const cents = hasDiscount ? course.discountPriceUsd! : course.priceUsd;
      return {
        title: course.title,
        slug: course.slug,
        description: course.subtitle || course.description.slice(0, 220),
        level: course.level.toLowerCase(),
        duration: course.durationLabel,
        sessionCount: course.sessionCount,
        deliveryType: course.deliveryType,
        price: cents / 100,
        ...(hasDiscount ? { originalPrice: course.priceUsd / 100 } : {}),
        currency: "USD",
      };
    }),
    lastModified: pageLastModified,
  };
}

export function getSeoSitemapPages(
  type: SeoLandingType,
  category: SeoCategorySlug,
  courses?: Array<{ level: string; deliveryType: string; description?: string }>,
): SeoLanding[] {
  return getEligibleSeoLandingPages(type, category, courses ?? []);
}
