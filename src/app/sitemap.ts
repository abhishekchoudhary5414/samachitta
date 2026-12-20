import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { PUBLIC_ROUTES, SITE_URL } from "@/lib/seo/config";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = PUBLIC_ROUTES.map((route) => ({
    url: route === "/" ? SITE_URL : `${SITE_URL}${route}`,
    changeFrequency: "weekly",
    priority: route === "/" ? 1 : 0.7,
  }));

  try {
    const [blogs, courses, categories, coaches] = await Promise.all([
      prisma.blog.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true, publishedAt: true } }),
      prisma.course.findMany({ where: { isPublished: true, isArchived: false, noIndex: false }, select: { slug: true, updatedAt: true } }),
      prisma.courseCategory.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
      prisma.lifeCoach.findMany({ where: { status: "ACTIVE" }, select: { id: true, updatedAt: true } }),
    ]);
    return [
      ...staticEntries,
      ...categories.map((category) => ({ url: `${SITE_URL}/courses/${category.slug}`, lastModified: category.updatedAt, changeFrequency: "weekly" as const, priority: 0.7 })),
      ...courses.map((course) => ({ url: `${SITE_URL}/courses/${course.slug}`, lastModified: course.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
      ...blogs.map((blog) => ({ url: `${SITE_URL}/blog/${blog.slug}`, lastModified: blog.updatedAt, changeFrequency: "monthly" as const, priority: 0.7 })),
      ...coaches.map((coach) => ({ url: `${SITE_URL}/coaches/${encodeURIComponent(coach.id)}`, lastModified: coach.updatedAt, changeFrequency: "monthly" as const, priority: 0.5 })),
    ];
  } catch {
    return staticEntries;
  }
}
