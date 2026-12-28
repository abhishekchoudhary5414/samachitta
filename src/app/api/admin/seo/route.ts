import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PAGE_SEO, PUBLIC_ROUTES, SITE_NAME, SITE_URL } from "@/lib/seo/config";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";
import { getCityLandingLocationCount } from "@/lib/city-landing";
import { getSitemapDescriptors } from "@/lib/dynamic-sitemaps";
import { SEO_CATEGORY_SLUGS } from "@/data/seo/seoConfig";
import { getSeoLandingPath, getSeoSitemapPages } from "@/lib/seo/generateSeoContent";
import { duplicateMetadataPageCount, findDuplicateMetadata } from "@/lib/seo/duplicateMetadata";
import { ogImageUrl } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [courses, categories, blogs, coaches, resources, cityCategories] = await Promise.all([
    prisma.course.findMany({ select: { title: true, slug: true, subtitle: true, description: true, metaTitle: true, metaDescription: true, canonicalUrl: true, ogImage: true, imageUrl: true, categoryId: true, level: true, deliveryType: true, noIndex: true, isPublished: true, isArchived: true, updatedAt: true } }),
    prisma.courseCategory.findMany({ select: { id: true, name: true, slug: true, shortDescription: true, description: true, seoTitle: true, seoDescription: true, isPublished: true, updatedAt: true } }),
    prisma.blog.findMany({ select: { title: true, slug: true, excerpt: true, metaTitle: true, metaDescription: true, canonicalUrl: true, featuredImage: true, status: true, updatedAt: true } }),
    prisma.lifeCoach.findMany({ where: { status: "ACTIVE" }, select: { id: true, user: { select: { name: true } }, updatedAt: true } }),
    prisma.freeResource.findMany({ select: { id: true, title: true, slug: true, shortDescription: true, metaTitle: true, metaDescription: true, ogTitle: true, ogDescription: true, canonicalUrl: true, thumbnailUrl: true, isIndexable: true, status: true, updatedAt: true } }),
    prisma.courseCategory.findMany({
      where: { isPublished: true },
      select: { name: true, slug: true },
    }),
  ]);

  const publicCourses = courses.filter((course) => course.isPublished && !course.isArchived && !course.noIndex);
  const publicCategories = categories.filter((category) => category.isPublished);
  const publicBlogs = blogs.filter((blog) => blog.status === "PUBLISHED");
  const publicResources = resources.filter((resource) => resource.status === "PUBLISHED" && resource.isIndexable);

  const staticPages: AnalyzedPage[] = PUBLIC_ROUTES.map((path) => {
    const page = PAGE_SEO[path];
    const url = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
    return { title: page?.title || "SamaChitta", path, url, type: "Static", metaTitle: page?.title || "", metaDescription: page?.description || "", canonicalUrl: url, hasOgImage: true, indexable: true, status: "Published", updatedAt: null as string | null };
  });

  const categoryPages = publicCategories.map((category) => {
    const title = category.seoTitle || category.name;
    const url = `${SITE_URL}/courses/${encodeURIComponent(category.slug)}`;
    return { title, path: `/courses/${category.slug}`, url, type: "Course category", metaTitle: title, metaDescription: category.seoDescription || category.shortDescription || category.description || "", canonicalUrl: url, hasOgImage: true, indexable: true, status: "Published", updatedAt: category.updatedAt.toISOString() };
  });

  const coursePages = publicCourses.map((course) => {
    const title = course.metaTitle || course.title;
    const description = course.metaDescription || course.subtitle || course.description.slice(0, 155);
    const url = course.canonicalUrl || `${SITE_URL}/courses/${encodeURIComponent(course.slug)}`;
    const image = ogImageUrl(title, description, course.ogImage || course.imageUrl);
    return { title, path: `/courses/${course.slug}`, url, type: "Course", metaTitle: title, metaDescription: description, canonicalUrl: url, hasOgImage: Boolean(image), indexable: true, status: "Published", updatedAt: course.updatedAt.toISOString() };
  });

  const blogPages = publicBlogs.map((blog) => {
    const title = blog.metaTitle || blog.title;
    const description = blog.metaDescription || blog.excerpt;
    const url = blog.canonicalUrl || `${SITE_URL}/blog/${encodeURIComponent(blog.slug)}`;
    const image = ogImageUrl(title, description, blog.featuredImage);
    return { title, path: `/blog/${blog.slug}`, url, type: "Blog", metaTitle: title, metaDescription: description, canonicalUrl: url, hasOgImage: Boolean(image), indexable: true, status: "Published", updatedAt: blog.updatedAt.toISOString() };
  });

  const coachPages = coaches.map((coach) => {
    const title = `${coach.user.name} | SamaChitta Life Coach`;
    const url = `${SITE_URL}/coaches/${encodeURIComponent(coach.id)}`;
    return { title, path: `/coaches/${coach.id}`, url, type: "Coach profile", metaTitle: title, metaDescription: "SamaChitta public life coach profile", canonicalUrl: url, hasOgImage: true, indexable: true, status: "Published", updatedAt: coach.updatedAt.toISOString() };
  });

  const resourcePages = publicResources.map((resource) => {
    const title = resource.metaTitle || resource.title;
    const description = resource.metaDescription || resource.shortDescription;
    const url = resource.canonicalUrl || `${SITE_URL}/free-resources/${encodeURIComponent(resource.slug)}`;
    const image = ogImageUrl(resource.ogTitle || title, resource.ogDescription || description, resource.thumbnailUrl);
    return { title, path: `/free-resources/${resource.slug}`, url, type: "Free resource", metaTitle: title, metaDescription: description, canonicalUrl: url, hasOgImage: Boolean(image), indexable: true, status: "Published", updatedAt: resource.updatedAt.toISOString() };
  });

  const cityPageCount = getCityLandingLocationCount() * cityCategories.length;
  const seoLandingPages: AnalyzedPage[] = publicCategories
    .filter((category) => SEO_CATEGORY_SLUGS.some((slug) => slug === category.slug) && publicCourses.some((course) => course.categoryId === category.id))
    .flatMap((category) => {
      const evidence = publicCourses
        .filter((course) => course.categoryId === category.id)
        .map((course) => ({ level: course.level, deliveryType: course.deliveryType, description: course.description }));
      const categorySlug = category.slug as (typeof SEO_CATEGORY_SLUGS)[number];
      return (["intent", "benefit", "audience", "learn"] as const).flatMap((landingType) =>
        getSeoSitemapPages(landingType, categorySlug, evidence).map((page) => {
          const path = getSeoLandingPath(page);
          return {
            title: page.title,
            path,
            url: `${SITE_URL}${path}`,
            type: landingType === "intent" ? "Search intent" : `${landingType[0].toUpperCase()}${landingType.slice(1)} landing`,
            metaTitle: `${page.title} | ${SITE_NAME}`,
            metaDescription: page.summary.slice(0, 160),
            canonicalUrl: `${SITE_URL}${path}`,
            hasOgImage: true,
            indexable: true,
            status: "Published",
            updatedAt: category.updatedAt.toISOString(),
          };
        }),
      );
    });
  const generatedSearchIntentPages = seoLandingPages.filter((page) => page.type === "Search intent").length;
  const generatedSeoLandingPages = seoLandingPages.length;
  const sitemapFileCount = (await getSitemapDescriptors()).length;
  const sitemapUrlCount = PUBLIC_ROUTES.length + publicCategories.length +
    publicCourses.filter((course) => !publicCategories.some((category) => category.slug === course.slug)).length +
    publicBlogs.length + coaches.length + publicResources.length + cityPageCount + generatedSeoLandingPages;

  const pageMap = new Map<string, AnalyzedPage>();
  for (const page of [...staticPages, ...categoryPages, ...coursePages, ...blogPages, ...coachPages, ...resourcePages, ...seoLandingPages]) {
    pageMap.set(page.url, page);
  }
  const pages = [...pageMap.values()].sort((a, b) => a.url.localeCompare(b.url));
  const duplicateMetaTitleDetails = findDuplicateMetadata(pages.map((page) => ({
    value: page.metaTitle,
    url: page.url,
    title: page.title,
    type: page.type,
  })));
  const duplicateMetaDescriptionDetails = findDuplicateMetadata(pages.map((page) => ({
    value: page.metaDescription,
    url: page.url,
    title: page.title,
    type: page.type,
  })));
  const metadataMissing = [
    ...publicCourses.filter((course) => !course.title || !(course.metaDescription || course.subtitle || course.description)),
    ...publicCategories.filter((category) => !category.name || !(category.seoDescription || category.shortDescription || category.description)),
    ...publicBlogs.filter((blog) => !blog.title || !(blog.metaDescription || blog.excerpt)),
    ...publicResources.filter((resource) => !resource.title || !(resource.metaDescription || resource.shortDescription)),
  ].length;

  return NextResponse.json({
    metrics: {
      totalPublicPages: pages.length + cityPageCount,
      indexablePages: pages.filter((page) => page.indexable).length + cityPageCount,
      noindexPages: courses.filter((course) => course.isPublished && !course.isArchived && course.noIndex).length,
      staticPages: staticPages.length,
      dynamicPages: pages.length - staticPages.length + cityPageCount,
      coursePages: categoryPages.length + coursePages.length + cityPageCount,
      blogPages: blogPages.length,
      freeResourcePages: resourcePages.length,
      coachPages: coachPages.length,
      cityPages: cityPageCount,
      searchIntentPages: generatedSearchIntentPages,
      sitemapUrlCount,
      sitemapFileCount,
      pagesWithMissingMetadata: metadataMissing,
      duplicateMetaTitles: duplicateMetadataPageCount(duplicateMetaTitleDetails),
      duplicateMetaDescriptions: duplicateMetadataPageCount(duplicateMetaDescriptionDetails),
      missingCanonicalUrls: pages.filter((page) => !page.canonicalUrl).length,
      missingOgImages: pages.filter((page) => !page.hasOgImage).length,
      structuredDataRecords: 2 + publicCourses.length + publicBlogs.length + publicResources.length + coachPages.length,
    },
    items: {
      pages,
      intentPages: seoLandingPages.filter((page) => page.type === "Search intent"),
      cityCategories,
      courses: courses.map(({ title, slug, metaTitle, metaDescription, canonicalUrl, noIndex, isPublished, isArchived, imageUrl, ogImage }) => ({ title, slug, metaTitle, metaDescription, canonicalUrl, noIndex, isPublished, isArchived, hasOgImage: Boolean(ogImage || imageUrl) })),
      blogs: blogs.map(({ title, slug, metaTitle, metaDescription, canonicalUrl, featuredImage, status }) => ({ title, slug, metaTitle, metaDescription, canonicalUrl, hasOgImage: Boolean(featuredImage), status })),
    },
    issues: {
      duplicateMetaTitleDetails,
      duplicateMetaDescriptionDetails,
    },
  });
}

export async function POST() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await revalidatePublicSeo();
  return NextResponse.json({ ok: true, revalidatedAt: new Date().toISOString() });
}

type AnalyzedPage = {
  title: string;
  path: string;
  url: string;
  type: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  hasOgImage: boolean;
  indexable: boolean;
  status: string;
  updatedAt: string | null;
};
