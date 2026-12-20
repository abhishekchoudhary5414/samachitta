import type { Metadata } from "next";
import Link from "next/link";
import { BookOpenCheck, CircleHelp, Compass, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE_URL } from "@/lib/seo/config";
import JsonLd from "@/components/seo/JsonLd";
import ResourceCard, { type ResourceCardData } from "@/components/free-resources/ResourceCard";
import styles from "./free-resources.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata("/free-resources");

type SearchParams = Promise<{ q?: string; type?: string; category?: string; sort?: string; page?: string }>;
const RESOURCE_TYPES = ["PDF", "VIDEO", "WORKBOOK", "WORKSHEET", "EBOOK"] as const;
const PUBLISHED = "PUBLISHED" as const;
const filters = [
  { value: "", label: "All resources" }, { value: "PDF", label: "PDF guides" }, { value: "VIDEO", label: "Videos" },
  { value: "WORKBOOK", label: "Workbooks" }, { value: "WORKSHEET", label: "Worksheets" }, { value: "EBOOK", label: "eBooks" },
];

export default async function FreeResourcesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = (params.q || "").trim().slice(0, 100);
  const type = RESOURCE_TYPES.includes(params.type as (typeof RESOURCE_TYPES)[number]) ? params.type as (typeof RESOURCE_TYPES)[number] : undefined;
  const sort = ["latest", "popular", "downloads", "likes", "oldest"].includes(params.sort || "") ? params.sort : "latest";
  const page = Math.max(1, Math.min(1000, Number(params.page) || 1));
  const categorySlug = (params.category || "").slice(0, 120);
  const [categories, totalResources, matchingCount, resources, session] = await Promise.all([
    prisma.resourceCategory.findMany({ where: { isActive: true }, orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { name: true, slug: true } }),
    prisma.freeResource.count({ where: { status: PUBLISHED, category: { isActive: true } } }),
    prisma.freeResource.count({ where: { status: PUBLISHED, category: { isActive: true }, ...(type ? { resourceType: type } : {}), ...(categorySlug ? { category: { slug: categorySlug, isActive: true } } : {}), ...(query ? { OR: [{ title: { contains: query, mode: "insensitive" } }, { shortDescription: { contains: query, mode: "insensitive" } }] } : {}) } }),
    prisma.freeResource.findMany({ where: { status: PUBLISHED, category: { isActive: true }, ...(type ? { resourceType: type } : {}), ...(categorySlug ? { category: { slug: categorySlug, isActive: true } } : {}), ...(query ? { OR: [{ title: { contains: query, mode: "insensitive" } }, { shortDescription: { contains: query, mode: "insensitive" } }] } : {}) }, include: { category: { select: { name: true, slug: true } } }, orderBy: sort === "oldest" ? [{ publishedAt: "asc" }, { createdAt: "asc" }] : sort === "popular" ? [{ viewCount: "desc" }, { publishedAt: "desc" }] : sort === "downloads" ? [{ downloadCount: "desc" }, { publishedAt: "desc" }] : sort === "likes" ? [{ likeCount: "desc" }, { publishedAt: "desc" }] : [{ publishedAt: "desc" }, { createdAt: "desc" }], skip: (page - 1) * 12, take: 12 }),
    getSession(),
  ]);
  const likeRows = session?.role === "CUSTOMER" && resources.length ? await prisma.resourceLike.findMany({ where: { studentId: session.userId, resourceId: { in: resources.map((item) => item.id) } }, select: { resourceId: true } }) : [];
  const liked = new Set(likeRows.map((row) => row.resourceId));
  const cards: ResourceCardData[] = resources.map((item) => ({ id: item.id, title: item.title, slug: item.slug, shortDescription: item.shortDescription, resourceType: item.resourceType, thumbnailUrl: item.thumbnailUrl, imageAltText: item.imageAltText, pageCount: item.pageCount, durationSeconds: item.durationSeconds, fileSize: item.fileSize?.toString() || null, viewCount: item.viewCount, downloadCount: item.downloadCount, likeCount: item.likeCount, publishedAt: item.publishedAt, isDownloadable: item.isDownloadable, liked: liked.has(item.id), category: item.category }));
  const pages = Math.ceil(matchingCount / 12);
  const listUrl = `${SITE_URL}/free-resources`;
  const queryLink = (overrides: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const values: Record<string, string | undefined> = { q: query || undefined, type: params.type || undefined, category: categorySlug || undefined, sort: sort === "latest" ? undefined : sort, ...overrides };
    for (const [key, value] of Object.entries(values)) if (value) next.set(key, value);
    const qs = next.toString(); return `/free-resources${qs ? `?${qs}` : ""}`;
  };
  const jsonLd = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Free Resources for a Balanced Life", description: "Free meditation, mindfulness, manifestation, breathwork and self-development resources.", url: listUrl, mainEntity: { "@type": "ItemList", numberOfItems: matchingCount, itemListElement: cards.map((item, index) => ({ "@type": "ListItem", position: (page - 1) * 12 + index + 1, url: `${SITE_URL}/free-resources/${encodeURIComponent(item.slug)}`, name: item.title })) } };

  return <div className={styles.page}>
    <JsonLd data={jsonLd} />
    <section className={styles.hero}>
      <div className={styles.heroInner}>
        <div className={styles.heroText}><span className={styles.eyebrow}><BookOpenCheck size={16} /> SamaChitta Free Library</span><h1>Free Resources for a Balanced Life</h1><p>Explore free meditation guides, mindfulness exercises, manifestation workbooks, and guided videos designed to support your personal wellness journey.</p>
          <div className={styles.heroActions}><a href="#resource-library" className={styles.primaryButton}><Compass size={17} /> Explore resources</a><span>{totalResources} free {totalResources === 1 ? "resource" : "resources"} available</span></div>
        </div><div className={styles.heroArt} aria-hidden="true"><div className={styles.ring}><div className={styles.ringInner}><BookOpenCheck size={58} /></div></div></div>
        <form className={styles.search} action="/free-resources" method="get"><Search size={20} aria-hidden="true" /><label className={styles.srOnly} htmlFor="resource-search">Search free resources</label><input id="resource-search" name="q" defaultValue={query} placeholder="What would you like to explore?" /><button type="submit">Search</button></form>
      </div>
    </section>
    <section className={styles.library} id="resource-library">
      <div className={styles.libraryHeader}><div><span className={styles.eyebrow}>Explore and practice</span><h2>Find your next step</h2><p>{matchingCount} {matchingCount === 1 ? "resource" : "resources"}{query ? ` matching “${query}”` : " to support your practice"}.</p></div>
        <form method="get" className={styles.sortForm}><input type="hidden" name="q" value={query} /><input type="hidden" name="type" value={params.type || ""} /><input type="hidden" name="category" value={categorySlug} /><label htmlFor="resource-sort">Sort by</label><select id="resource-sort" name="sort" defaultValue={sort}><option value="latest">Latest resources</option><option value="popular">Most popular</option><option value="downloads">Most downloaded</option><option value="likes">Most liked</option><option value="oldest">Oldest resources</option></select><button type="submit">Apply</button></form>
      </div>
      <div className={styles.filterBlock}><nav className={styles.typeFilters} aria-label="Filter by resource type">{filters.map((filter) => <Link key={filter.value} href={queryLink({ type: filter.value || undefined, page: undefined })} aria-current={(params.type || "") === filter.value ? "page" : undefined}>{filter.label}</Link>)}</nav>
        <div className={styles.categoryFilters}><span>Categories</span><Link href={queryLink({ category: undefined, page: undefined })} aria-current={!categorySlug ? "page" : undefined}>All topics</Link>{categories.map((category) => <Link key={category.slug} href={queryLink({ category: category.slug, page: undefined })} aria-current={categorySlug === category.slug ? "page" : undefined}>{category.name}</Link>)}</div>
      </div>
      {cards.length ? <div className={styles.grid}>{cards.map((resource) => <ResourceCard key={resource.id} resource={resource} />)}</div> : <div className={styles.empty}><CircleHelp size={32} /><h2>No resources found</h2><p>Try a different search or clear one of the filters.</p><Link href="/free-resources">Show all resources</Link></div>}
      {pages > 1 && <nav className={styles.pagination} aria-label="Resource pages">{page > 1 && <Link href={queryLink({ page: String(page - 1) })}>Previous</Link>}<span>Page {page} of {pages}</span>{page < pages && <Link href={queryLink({ page: String(page + 1) })}>Next</Link>}</nav>}
    </section>
  </div>;
}
