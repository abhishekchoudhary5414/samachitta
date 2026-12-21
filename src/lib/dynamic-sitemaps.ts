import { cityLandingPath, getCityLandingLocationCount, getCityLandingLocationsPage } from "@/lib/city-landing";
import { prisma } from "@/lib/prisma";
import { PUBLIC_ROUTES, SITE_URL } from "@/lib/seo/config";
import { SEO_CATEGORY_SLUGS } from "@/data/seo/seoConfig";
import { getSeoLandingPath, getSeoSitemapPages } from "@/lib/seo/generateSeoContent";
import { normalizeSitemapUrl } from "@/lib/seo/normalizeSitemapUrl";

export const SITEMAP_BATCH_SIZE = 10_000;

export type SitemapEntry = { url: string; lastModified?: Date };
export type SitemapDescriptor = { path: string };

type SitemapGroup = "main" | "courses" | "blog" | "coaches" | "resources" | "intent" | "topics" | "learn";

const absolutePath = (path: string) => new URL(path, SITE_URL).toString();
const canonicalOr = (canonical: string | null, fallback: string) => normalizeSitemapUrl(canonical, fallback, SITE_URL);
const pagesForCount = (count: number) => Math.ceil(count / SITEMAP_BATCH_SIZE);

async function getCourseCategoryRecords() {
  return prisma.courseCategory.findMany({
    where: { isPublished: true },
    select: { slug: true, updatedAt: true },
    orderBy: { slug: "asc" },
  });
}

async function getCourseWhere(categorySlugs: string[]) {
  return {
    isPublished: true,
    isArchived: false,
    noIndex: false,
    ...(categorySlugs.length ? { slug: { notIn: categorySlugs } } : {}),
  };
}

async function getActiveCityCategories() {
  return prisma.courseCategory.findMany({
    where: { isPublished: true },
    select: { slug: true },
    orderBy: { slug: "asc" },
  });
}

export async function getSitemapDescriptors(): Promise<SitemapDescriptor[]> {
  const [categories, blogsCount, coachesCount, resourcesCount, cityCategories] = await Promise.all([
    getCourseCategoryRecords(),
    prisma.blog.count({ where: { status: "PUBLISHED" } }),
    prisma.lifeCoach.count({ where: { status: "ACTIVE" } }),
    prisma.freeResource.count({ where: { status: "PUBLISHED", isIndexable: true, category: { isActive: true } } }),
    getActiveCityCategories(),
  ]);
  const courseCount = await prisma.course.count({ where: await getCourseWhere(categories.map((category) => category.slug)) });
  const descriptors: SitemapDescriptor[] = [{ path: "/sitemaps/main/1.xml" }];

  const groups: Array<[SitemapGroup, number]> = [
    ["courses", categories.length + courseCount],
    ["blog", blogsCount],
    ["coaches", coachesCount],
    ["resources", resourcesCount],
  ];
  for (const [group, count] of groups) {
    for (let page = 1; page <= pagesForCount(count); page += 1) {
      descriptors.push({ path: `/sitemaps/${group}/${page}.xml` });
    }
  }

  const cityCount = getCityLandingLocationCount();
  for (const category of cityCategories) {
    for (let page = 1; page <= pagesForCount(cityCount); page += 1) {
      descriptors.push({ path: `/sitemaps/cities/${category.slug}/${page}.xml` });
    }
  }

  const seoCategories = await prisma.courseCategory.findMany({
    where: {
      isPublished: true,
      slug: { in: [...SEO_CATEGORY_SLUGS] },
      courses: { some: { isPublished: true, isArchived: false, noIndex: false } },
    },
    select: { slug: true },
    orderBy: { slug: "asc" },
  });
  const seoTypes = ["intent", "topics", "learn"] as const;
  for (const category of seoCategories) {
    const courseEvidence = await prisma.course.findMany({
      where: { category: { slug: category.slug }, isPublished: true, isArchived: false, noIndex: false },
      select: { level: true, deliveryType: true, description: true },
      orderBy: { updatedAt: "desc" },
      take: 100,
    });
    for (const group of seoTypes) {
      const type = group === "intent" ? "intent" : group === "learn" ? "learn" : null;
      const pages = type
        ? getSeoSitemapPages(type, category.slug as (typeof SEO_CATEGORY_SLUGS)[number], courseEvidence)
        : [
            ...getSeoSitemapPages("benefit", category.slug as (typeof SEO_CATEGORY_SLUGS)[number], courseEvidence),
            ...getSeoSitemapPages("audience", category.slug as (typeof SEO_CATEGORY_SLUGS)[number], courseEvidence),
          ];
      for (let page = 1; page <= pagesForCount(pages.length); page += 1) {
        descriptors.push({ path: `/sitemaps/${group}/${category.slug}/${page}.xml` });
      }
    }
  }

  return descriptors;
}

export async function getSitemapEntries(group: string, pageNumber: number, cityCategory?: string): Promise<SitemapEntry[] | null> {
  if (!Number.isInteger(pageNumber) || pageNumber < 1) return null;
  const offset = (pageNumber - 1) * SITEMAP_BATCH_SIZE;

  if (group === "main") {
    if (pageNumber !== 1) return null;
    return PUBLIC_ROUTES.map((path) => ({ url: path === "/" ? SITE_URL : absolutePath(path) }));
  }

  if (group === "cities") {
    if (!cityCategory) return null;
    const category = await prisma.courseCategory.findFirst({
      where: { slug: cityCategory, isPublished: true },
      select: { slug: true, updatedAt: true },
    });
    if (!category) return null;

    const locations = getCityLandingLocationsPage(offset, SITEMAP_BATCH_SIZE);
    if (!locations.length) return null;
    const [{ _max: latestCourse }, { _max: latestPublishedCourse }] = await Promise.all([
      prisma.course.aggregate({
        where: { category: { slug: category.slug }, isPublished: true, isArchived: false },
        _max: { updatedAt: true },
      }),
      prisma.course.aggregate({
        where: { category: { slug: category.slug }, isPublished: true, isArchived: false, noIndex: false },
        _max: { updatedAt: true },
      }),
    ]);
    const lastModified = [category.updatedAt, latestCourse.updatedAt, latestPublishedCourse.updatedAt]
      .filter((date): date is Date => date instanceof Date)
      .sort((a, b) => b.getTime() - a.getTime())[0];

    return locations.map((location) => ({
      url: absolutePath(cityLandingPath(category.slug, location)),
      ...(lastModified ? { lastModified } : {}),
    }));
  }

  if (group === "intent" || group === "topics" || group === "learn") {
    if (!cityCategory || !SEO_CATEGORY_SLUGS.some((slug) => slug === cityCategory)) return null;
    const category = await prisma.courseCategory.findFirst({
      where: {
        slug: cityCategory,
        isPublished: true,
        courses: { some: { isPublished: true, isArchived: false, noIndex: false } },
      },
      select: { slug: true, updatedAt: true },
    });
    if (!category) return null;
    const courseEvidence = await prisma.course.findMany({
      where: { category: { slug: category.slug }, isPublished: true, isArchived: false, noIndex: false },
      select: { level: true, deliveryType: true, description: true },
      orderBy: { updatedAt: "desc" },
      take: 100,
    });
    const pages = group === "intent"
      ? getSeoSitemapPages("intent", cityCategory as (typeof SEO_CATEGORY_SLUGS)[number], courseEvidence)
      : group === "learn"
        ? getSeoSitemapPages("learn", cityCategory as (typeof SEO_CATEGORY_SLUGS)[number], courseEvidence)
        : [
            ...getSeoSitemapPages("benefit", cityCategory as (typeof SEO_CATEGORY_SLUGS)[number], courseEvidence),
            ...getSeoSitemapPages("audience", cityCategory as (typeof SEO_CATEGORY_SLUGS)[number], courseEvidence),
          ];
    const selected = pages.slice(offset, offset + SITEMAP_BATCH_SIZE);
    if (!selected.length) return null;
    const { _max: latestCourse } = await prisma.course.aggregate({
      where: { category: { slug: category.slug }, isPublished: true, isArchived: false, noIndex: false },
      _max: { updatedAt: true },
    });
    const lastModified = latestCourse.updatedAt && latestCourse.updatedAt > category.updatedAt
      ? latestCourse.updatedAt
      : category.updatedAt;
    return selected.map((page) => ({
      url: absolutePath(getSeoLandingPath(page)),
      lastModified,
    }));
  }

  if (group === "courses") {
    const categories = await getCourseCategoryRecords();
    const categorySlugs = categories.map((category) => category.slug);
    const courseWhere = await getCourseWhere(categorySlugs);
    const courseCount = await prisma.course.count({ where: courseWhere });
    const total = categories.length + courseCount;
    if (offset >= total) return null;

    const entries: SitemapEntry[] = [];
    let remaining = SITEMAP_BATCH_SIZE;
    if (offset < categories.length) {
      const categoryRows = await prisma.courseCategory.findMany({
        where: { isPublished: true },
        select: { slug: true, updatedAt: true },
        orderBy: { slug: "asc" },
        skip: offset,
        take: remaining,
      });
      entries.push(...categoryRows.map((category) => ({
        url: absolutePath(`/courses/${encodeURIComponent(category.slug)}`),
        lastModified: category.updatedAt,
      })));
      remaining -= categoryRows.length;
    }

    const courseOffset = Math.max(0, offset - categories.length);
    if (remaining > 0 && courseOffset < courseCount) {
      const courseRows = await prisma.course.findMany({
        where: courseWhere,
        select: { slug: true, canonicalUrl: true, updatedAt: true },
        orderBy: { slug: "asc" },
        skip: courseOffset,
        take: remaining,
      });
      entries.push(...courseRows.map((course) => ({
        url: canonicalOr(course.canonicalUrl, absolutePath(`/courses/${encodeURIComponent(course.slug)}`)),
        lastModified: course.updatedAt,
      })));
    }
    return deduplicate(entries);
  }

  if (group === "blog") {
    const rows = await prisma.blog.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, canonicalUrl: true, updatedAt: true },
      orderBy: { slug: "asc" },
      skip: offset,
      take: SITEMAP_BATCH_SIZE,
    });
    return rows.length ? deduplicate(rows.map((blog) => ({
      url: canonicalOr(blog.canonicalUrl, absolutePath(`/blog/${encodeURIComponent(blog.slug)}`)),
      lastModified: blog.updatedAt,
    }))) : null;
  }

  if (group === "coaches") {
    const rows = await prisma.lifeCoach.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, updatedAt: true },
      orderBy: { id: "asc" },
      skip: offset,
      take: SITEMAP_BATCH_SIZE,
    });
    return rows.length ? rows.map((coach) => ({
      url: absolutePath(`/coaches/${encodeURIComponent(coach.id)}`),
      lastModified: coach.updatedAt,
    })) : null;
  }

  if (group === "resources") {
    const rows = await prisma.freeResource.findMany({
      where: { status: "PUBLISHED", isIndexable: true, category: { isActive: true } },
      select: { slug: true, canonicalUrl: true, updatedAt: true },
      orderBy: { slug: "asc" },
      skip: offset,
      take: SITEMAP_BATCH_SIZE,
    });
    return rows.length ? deduplicate(rows.map((resource) => ({
      url: canonicalOr(resource.canonicalUrl, absolutePath(`/free-resources/${encodeURIComponent(resource.slug)}`)),
      lastModified: resource.updatedAt,
    }))) : null;
  }

  return null;
}

function deduplicate(entries: SitemapEntry[]): SitemapEntry[] {
  const seen = new Set<string>();
  return entries.filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}

export function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
