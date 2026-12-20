import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PAGE_SEO } from "@/lib/seo/config";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";

export const dynamic = "force-dynamic";

const duplicates = (values: string[]) => {
  const counts = new Map<string, number>();
  for (const value of values) {
    const normalized = value.trim().toLocaleLowerCase();
    if (normalized) counts.set(normalized, (counts.get(normalized) || 0) + 1);
  }
  return [...counts.values()].filter((count) => count > 1).reduce((total, count) => total + count, 0);
};

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [courses, categories, blogs, coaches] = await Promise.all([
    prisma.course.findMany({ select: { title: true, slug: true, subtitle: true, description: true, metaTitle: true, metaDescription: true, canonicalUrl: true, ogImage: true, imageUrl: true, noIndex: true, isPublished: true, isArchived: true } }),
    prisma.courseCategory.findMany({ select: { name: true, slug: true, shortDescription: true, description: true, seoTitle: true, seoDescription: true, isPublished: true } }),
    prisma.blog.findMany({ select: { title: true, slug: true, excerpt: true, metaTitle: true, metaDescription: true, canonicalUrl: true, featuredImage: true, status: true } }),
    prisma.lifeCoach.count({ where: { status: "ACTIVE" } }),
  ]);
  const publicCourses = courses.filter((course) => course.isPublished && !course.isArchived && !course.noIndex);
  const publicCategories = categories.filter((category) => category.isPublished);
  const publicBlogs = blogs.filter((blog) => blog.status === "PUBLISHED");
  const titles = [
    ...Object.values(PAGE_SEO).map((page) => page.title),
    ...publicCourses.map((course) => course.metaTitle || course.title),
    ...publicCategories.map((category) => category.seoTitle || category.name),
    ...publicBlogs.map((blog) => blog.metaTitle || blog.title),
  ];
  const descriptions = [
    ...Object.values(PAGE_SEO).map((page) => page.description),
    ...publicCourses.map((course) => course.metaDescription || course.subtitle || course.description.slice(0, 155)),
    ...publicCategories.map((category) => category.seoDescription || category.shortDescription || category.description || ""),
    ...publicBlogs.map((blog) => blog.metaDescription || blog.excerpt),
  ];
  const publicPages = Object.keys(PAGE_SEO).length + publicCourses.length + publicCategories.length + publicBlogs.length + coaches;
  const metadataMissing = [
    ...publicCourses.filter((course) => !course.title || !(course.metaDescription || course.subtitle || course.description)),
    ...publicCategories.filter((category) => !category.name || !(category.seoDescription || category.shortDescription || category.description)),
    ...publicBlogs.filter((blog) => !blog.title || !(blog.metaDescription || blog.excerpt)),
  ].length;

  return NextResponse.json({
    metrics: {
      totalPublicPages: publicPages,
      indexablePages: publicPages,
      pagesWithMissingMetadata: metadataMissing,
      duplicateMetaTitles: duplicates(titles),
      duplicateMetaDescriptions: duplicates(descriptions),
      missingCanonicalUrls: 0,
      missingOgImages: 0,
      structuredDataRecords: 2 + publicCourses.length + publicBlogs.length + coaches,
    },
    items: {
      courses: courses.map(({ title, slug, metaTitle, metaDescription, canonicalUrl, noIndex, isPublished, isArchived, imageUrl, ogImage }) => ({ title, slug, metaTitle, metaDescription, canonicalUrl, noIndex, isPublished, isArchived, hasOgImage: Boolean(ogImage || imageUrl) })),
      blogs: blogs.map(({ title, slug, metaTitle, metaDescription, canonicalUrl, featuredImage, status }) => ({ title, slug, metaTitle, metaDescription, canonicalUrl, hasOgImage: Boolean(featuredImage), status })),
    },
  });
}

export async function POST() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  revalidatePublicSeo();
  return NextResponse.json({ ok: true, revalidatedAt: new Date().toISOString() });
}
