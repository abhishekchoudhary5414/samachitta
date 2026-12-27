import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { cookies } from "next/headers";
import {
  BookMarked, BookOpen, BookOpenCheck, ChevronLeft, ChevronRight, ClipboardList, FileText,
  Gift, LayoutGrid, Library, Play, Search, SearchX, Sparkles,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { RESOURCE_VISITOR_COOKIE, validateResourceVisitorId } from "@/lib/free-resource-visitor";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE_URL } from "@/lib/seo/config";
import { resourceThumbnailUrl } from "@/lib/free-resource-presentation";
import JsonLd from "@/components/seo/JsonLd";
import ResourceCard, { type ResourceCardData } from "@/components/free-resources/ResourceCard";
import ResourceStatsRefresh from "@/components/free-resources/ResourceStatsRefresh";
import { HeroScene, MeditationScene, SortSelect } from "./FreeResourcesClient";
import styles from "./free-resources.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata("/free-resources");

type SearchParams = Promise<{ q?: string; type?: string; category?: string; sort?: string; page?: string }>;

const PAGE_SIZE = 12;
const PUBLISHED = "PUBLISHED" as const;

const FILTERS = [
  { value: "", label: "All resources", Icon: LayoutGrid },
  { value: "PDF", label: "PDF guides", Icon: FileText },
  { value: "VIDEO", label: "Videos", Icon: Play },
  { value: "WORKBOOK", label: "Workbooks", Icon: BookMarked },
  { value: "WORKSHEET", label: "Worksheets", Icon: ClipboardList },
  { value: "EBOOK", label: "eBooks", Icon: BookOpen },
] as const;
type ResourceType = Exclude<(typeof FILTERS)[number]["value"], "">;

const ORDER_BY = {
  latest: [{ publishedAt: "desc" }, { createdAt: "desc" }],
  oldest: [{ publishedAt: "asc" }, { createdAt: "asc" }],
  popular: [{ viewCount: "desc" }, { publishedAt: "desc" }],
  downloads: [{ downloadCount: "desc" }, { publishedAt: "desc" }],
  likes: [{ likeCount: "desc" }, { publishedAt: "desc" }],
} satisfies Record<string, Prisma.FreeResourceOrderByWithRelationInput[]>;
type SortKey = keyof typeof ORDER_BY;

export default async function FreeResourcesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = (params.q || "").trim().slice(0, 100);
  const type = FILTERS.some((f) => f.value && f.value === params.type) ? (params.type as ResourceType) : undefined;
  const sort: SortKey = params.sort && params.sort in ORDER_BY ? (params.sort as SortKey) : "latest";
  const page = Math.max(1, Math.min(1000, Number(params.page) || 1));
  const categorySlug = (params.category || "").slice(0, 120);

  const where = {
    status: PUBLISHED,
    category: { isActive: true, ...(categorySlug ? { slug: categorySlug } : {}) },
    ...(type ? { resourceType: type } : {}),
    ...(query
      ? { OR: [{ title: { contains: query, mode: "insensitive" } }, { shortDescription: { contains: query, mode: "insensitive" } }] }
      : {}),
  } satisfies Prisma.FreeResourceWhereInput;

  const [categories, totalResources, matchingCount, resources, session, cookieStore] = await Promise.all([
    prisma.resourceCategory.findMany({ where: { isActive: true }, orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { name: true, slug: true } }),
    prisma.freeResource.count({ where: { status: PUBLISHED, category: { isActive: true } } }),
    prisma.freeResource.count({ where }),
    prisma.freeResource.findMany({
      where,
      include: { category: { select: { name: true, slug: true } } },
      orderBy: ORDER_BY[sort],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    getSession(),
    cookies(),
  ]);
  const visitorId = validateResourceVisitorId(cookieStore.get(RESOURCE_VISITOR_COOKIE)?.value);

  const likeRows = resources.length && session?.role === "CUSTOMER"
    ? await prisma.resourceLike.findMany({
        where: { studentId: session.userId, resourceId: { in: resources.map((r) => r.id) } },
        select: { resourceId: true },
      })
    : resources.length && visitorId
      ? await prisma.resourceLike.findMany({
          where: { anonymousVisitorId: visitorId, resourceId: { in: resources.map((r) => r.id) } },
          select: { resourceId: true },
        })
      : [];
  const liked = new Set(likeRows.map((row) => row.resourceId));

  const cards: ResourceCardData[] = resources.map((item) => ({
    id: item.id, title: item.title, slug: item.slug, shortDescription: item.shortDescription,
    resourceType: item.resourceType,
    thumbnailUrl: resourceThumbnailUrl(item.thumbnailUrl, item.thumbnailDriveId),
    imageAltText: item.imageAltText,
    hasFile: Boolean(item.fileDriveId), videoUrl: item.videoUrl, videoSource: item.videoSource,
    originalFileName: item.originalFileName,
    pageCount: item.pageCount, durationSeconds: item.durationSeconds, fileSize: item.fileSize?.toString() || null,
    viewCount: item.viewCount, downloadCount: item.downloadCount, likeCount: item.likeCount,
    publishedAt: item.publishedAt, isDownloadable: item.isDownloadable, liked: liked.has(item.id), category: item.category,
  }));

  const pages = Math.ceil(matchingCount / PAGE_SIZE);
  const activeType = type || "";
  const plural = (n: number) => (n === 1 ? "resource" : "resources");

  const baseParams: Record<string, string> = {};
  if (query) baseParams.q = query;
  if (type) baseParams.type = type;
  if (categorySlug) baseParams.category = categorySlug;

  const queryLink = (overrides: Record<string, string | undefined>) => {
    const next = new URLSearchParams({ ...baseParams, ...(sort !== "latest" ? { sort } : {}) });
    for (const [key, value] of Object.entries(overrides)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const qs = next.toString();
    return `/free-resources${qs ? `?${qs}` : ""}`;
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Free Resources for a Balanced Life",
    description: "Free meditation, mindfulness, manifestation, breathwork and self-development resources.",
    url: `${SITE_URL}/free-resources`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: matchingCount,
      itemListElement: cards.map((item, index) => ({
        "@type": "ListItem",
        position: (page - 1) * PAGE_SIZE + index + 1,
        url: `${SITE_URL}/free-resources/${encodeURIComponent(item.slug)}`,
        name: item.title,
      })),
    },
  };

  return (
    <div className={styles.page}>
      <JsonLd data={jsonLd} />

      <section className={styles.hero}>
        <HeroScene />
        <div className={styles.heroInner}>
          <span className={styles.eyebrow}><BookOpenCheck size={16} /> SamaChitta Free Library</span>
          <h1>Free Resources for a Balanced Life</h1>
          <p className={styles.heroLead}>Explore free meditation guides, mindfulness exercises, manifestation workbooks, and guided videos designed to support your personal wellness journey.</p>

          <form className={styles.search} action="/free-resources" method="get" role="search">
            <Search size={20} aria-hidden="true" />
            <label className={styles.srOnly} htmlFor="resource-search">Search free resources</label>
            <input id="resource-search" name="q" defaultValue={query} placeholder="What would you like to explore?" />
            {type && <input type="hidden" name="type" value={type} />}
            {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
            <button type="submit"><Search size={16} aria-hidden="true" /><span>Search</span></button>
          </form>

          <div className={styles.stats}>
            <span><Library size={16} aria-hidden="true" /> {totalResources} free {plural(totalResources)}</span>
            <span><Sparkles size={16} aria-hidden="true" /> {FILTERS.length - 1} formats</span>
            <span><Gift size={16} aria-hidden="true" /> 100% free</span>
          </div>
        </div>
      </section>

      <section className={styles.library} id="resource-library">
        <div className={styles.toolbar}>
          <nav className={styles.tabs} aria-label="Filter by resource type">
            {FILTERS.map(({ value, label, Icon }) => (
              <Link key={value} href={queryLink({ type: value || undefined, page: undefined })} aria-current={activeType === value ? "page" : undefined}>
                <Icon size={15} aria-hidden="true" /> {label}
              </Link>
            ))}
          </nav>
          <SortSelect sort={sort} params={baseParams} />
        </div>

        <nav className={styles.topics} aria-label="Filter by category">
          <span>Topics</span>
          <Link href={queryLink({ category: undefined, page: undefined })} aria-current={!categorySlug ? "page" : undefined}>All topics</Link>
          {categories.map((category) => (
            <Link key={category.slug} href={queryLink({ category: category.slug, page: undefined })} aria-current={categorySlug === category.slug ? "page" : undefined}>
              {category.name}
            </Link>
          ))}
        </nav>

        <div className={styles.resultsHead}>
          <span className={styles.eyebrow}>Explore and practice</span>
          <h2>Find your next step</h2>
          <p>{matchingCount} {plural(matchingCount)}{query ? ` matching “${query}”` : " to support your practice"}.</p>
        </div>

        {cards.length ? (
          <ResourceStatsRefresh ids={cards.map((resource) => resource.id)}>
            <div className={styles.grid}>
              {cards.map((resource) => <ResourceCard key={resource.id} resource={resource} />)}
            </div>
          </ResourceStatsRefresh>
        ) : (
          <div className={styles.empty}>
            <SearchX size={34} />
            <h2>No resources found</h2>
            <p>Try a different search or clear one of the filters.</p>
            <Link href="/free-resources">Show all resources</Link>
          </div>
        )}

        {pages > 1 && (
          <nav className={styles.pagination} aria-label="Resource pages">
            {page > 1 && <Link href={queryLink({ page: String(page - 1) })}><ChevronLeft size={16} /> Previous</Link>}
            <span>Page {page} of {pages}</span>
            {page < pages && <Link href={queryLink({ page: String(page + 1) })}>Next <ChevronRight size={16} /></Link>}
          </nav>
        )}
      </section>

      <MeditationScene />
    </div>
  );
}