import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export const PUBLIC_COURSES_TAG = "public-courses";

export const getPublicCourseCategories = unstable_cache(
  async () =>
    prisma.courseCategory.findMany({
      where: { isPublished: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        description: true,
        imageUrl: true,
        isFeatured: true,
      },
    }),
  ["public-course-categories-v1"],
  { revalidate: 900, tags: [PUBLIC_COURSES_TAG, "homepage-course-categories"] },
);

export const getPublicCourses = unstable_cache(
  async () =>
    prisma.course.findMany({
      where: { isPublished: true, isArchived: false, noIndex: false },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        slug: true,
        subtitle: true,
        description: true,
        learningObjectives: true,
        priceUsd: true,
        discountPriceUsd: true,
        level: true,
        durationLabel: true,
        imageUrl: true,
        sessionCount: true,
        benefits: true,
        whoShouldEnroll: true,
        requirements: true,
        faqs: true,
        categoryId: true,
        createdAt: true,
        updatedAt: true,
        isPublished: true,
        category: { select: { slug: true } },
      },
    }),
  ["public-courses-v1"],
  { revalidate: 300, tags: [PUBLIC_COURSES_TAG] },
);
