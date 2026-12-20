import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { PUBLIC_ROUTES, SITE_URL } from "@/lib/seo/config";

export const dynamic = "force-dynamic";
export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = PUBLIC_ROUTES.map((route) => ({
    url: route === "/" ? SITE_URL : `${SITE_URL}${route}`,
    changeFrequency: "weekly",
    priority: route === "/" ? 1 : 0.7,
  }));

  try {
    const [blogs, courses, categories, coaches, resources] = await Promise.all([
      prisma.blog.findMany({
        where: { status: "PUBLISHED" },
        select: { slug: true, updatedAt: true, canonicalUrl: true },
      }).catch(() => []),
      prisma.course.findMany({
        where: { isPublished: true, isArchived: false, noIndex: false },
        select: { slug: true, updatedAt: true, canonicalUrl: true },
      }).catch(() => []),
      prisma.courseCategory.findMany({
        where: { isPublished: true },
        select: { slug: true, updatedAt: true },
      }).catch(() => []),
      prisma.lifeCoach.findMany({
        where: { status: "ACTIVE" },
        select: { id: true, updatedAt: true },
      }).catch(() => []),
      prisma.freeResource.findMany({
        where: { status: "PUBLISHED", isIndexable: true, category: { isActive: true } },
        select: { slug: true, updatedAt: true, canonicalUrl: true },
      }).catch(() => []),
    ]);

    const dynamicEntries: MetadataRoute.Sitemap = [
      ...categories.map((category) => ({
        url: `${SITE_URL}/courses/${encodeURIComponent(category.slug)}`,
        lastModified: category.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...courses.map((course) => {
        const canonical = course.canonicalUrl?.trim();
        return {
          url: canonical || `${SITE_URL}/courses/${encodeURIComponent(course.slug)}`,
          lastModified: course.updatedAt,
          changeFrequency: "weekly" as const,
          priority: 0.8,
        };
      }),
      ...blogs.map((blog) => {
        const canonical = blog.canonicalUrl?.trim();
        return {
          url: canonical || `${SITE_URL}/blog/${encodeURIComponent(blog.slug)}`,
          lastModified: blog.updatedAt,
          changeFrequency: "monthly" as const,
          priority: 0.7,
        };
      }),
      ...coaches.map((coach) => ({
        url: `${SITE_URL}/coaches/${encodeURIComponent(coach.id)}`,
        lastModified: coach.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.5,
      })),
      ...resources.map((resource) => {
        const canonical = resource.canonicalUrl?.trim();
        return {
          url: canonical || `${SITE_URL}/free-resources/${encodeURIComponent(resource.slug)}`,
          lastModified: resource.updatedAt,
          changeFrequency: "monthly" as const,
          priority: 0.7,
        };
      }),
    ];

    return [...staticEntries, ...dynamicEntries];
  } catch {
    return staticEntries;
  }
}
