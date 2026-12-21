import { pageMetadata } from "@/lib/seo/metadata";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, Leaf, Search, SearchX, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";
import { NatureScene, LotusHorizon } from "./BlogScenery";
import styles from "./blog.module.css";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata("/blog");

const PAGE_SIZE = 8;
const MAX_LIMIT = 200;

type SearchParams = Promise<{ q?: string; category?: string; limit?: string }>;

const buildHref = (q: string, category: string, limit = PAGE_SIZE) => {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", category);
  if (limit > PAGE_SIZE) params.set("limit", String(limit));
  const qs = params.toString();
  return qs ? `/blog?${qs}` : "/blog";
};

export default async function BlogListingPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { q = "", category = "", limit: limitParam } = await searchParams;
  const parsed = Number.parseInt(limitParam ?? "", 10);
  const limit = Math.min(
    Number.isFinite(parsed) && parsed > PAGE_SIZE ? parsed : PAGE_SIZE,
    MAX_LIMIT,
  );
  const now = new Date();

  // Publish scheduled posts that are due and notify only the newly public URLs.
  const duePosts = await prisma.blog.findMany({
    where: { status: "SCHEDULED", scheduledAt: { lte: now } },
    select: { id: true, slug: true },
    take: 100,
    orderBy: { scheduledAt: "asc" },
  });
  if (duePosts.length) {
    await prisma.blog.updateMany({
      where: { id: { in: duePosts.map((post) => post.id) }, status: "SCHEDULED", scheduledAt: { lte: now } },
      data: { status: "PUBLISHED", publishedAt: now },
    });
    await revalidatePublicSeo(duePosts.map((post) => `/blog/${post.slug}`));
  }

  const [rows, categories] = await Promise.all([
    prisma.blog.findMany({
      where: {
        status: "PUBLISHED",
        ...(q && { title: { contains: q, mode: "insensitive" } }),
        ...(category && { category: { slug: category } }),
      },
      orderBy: { publishedAt: "desc" },
      take: limit + 1, // one extra row tells us if more exist
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        featuredImage: true,
        publishedAt: true,
        category: { select: { name: true } },
      },
    }),
    prisma.blogCategory.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  const hasMore = rows.length > limit;
  const blogs = hasMore ? rows.slice(0, limit) : rows;
  const hasFilter = Boolean(q || category);

  return (
    <main className={styles.page}>
      <NatureScene />

      <div className={styles.container}>
        <header className={styles.hero}>
          <span className={styles.eyebrow}>
            <Leaf size={14} aria-hidden="true" />
            SamaChitta Journal
          </span>
          <h1 className={styles.title}>Mindfulness &amp; Wellness Blog</h1>
          <p className={styles.subtitle}>
            Thoughtful reflections, breathwork practices, and practical guides
            for a calmer, more intentional life.
          </p>

          <form method="GET" className={styles.searchRow} role="search">
            <label className={styles.searchField}>
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search articles..."
                aria-label="Search articles"
                className={styles.searchInput}
              />
            </label>
            {category && <input type="hidden" name="category" value={category} />}
            <button type="submit" className={styles.searchBtn}>
              Search
            </button>
          </form>

          <nav className={styles.chips} aria-label="Filter by category">
            <Link
              href={buildHref(q, "")}
              className={`${styles.chip} ${!category ? styles.chipActive : ""}`}
              aria-current={!category ? "page" : undefined}
            >
              All
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                href={buildHref(q, c.slug)}
                className={`${styles.chip} ${category === c.slug ? styles.chipActive : ""
                  }`}
                aria-current={category === c.slug ? "page" : undefined}
              >
                {c.name}
              </Link>
            ))}
          </nav>
        </header>

        {blogs.length === 0 ? (
          <div className={styles.emptyBox}>
            <SearchX size={36} aria-hidden="true" />
            <p>No published articles match your filter yet.</p>
            {hasFilter && (
              <Link href="/blog" className={styles.clearBtn}>
                <X size={16} aria-hidden="true" />
                Clear filters
              </Link>
            )}
          </div>
        ) : (
          <div className={styles.grid}>
            {blogs.map((b) => (
              <article key={b.id} className={styles.card}>
                <Link
                  href={`/blog/${b.slug}`}
                  className={styles.cardMedia}
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  {b.featuredImage ? (
                    <img
                      src={b.featuredImage}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={styles.cardImg}
                    />
                  ) : (
                    <span className={styles.cardFallback}>
                      <Leaf size={40} />
                    </span>
                  )}
                </Link>

                <div className={styles.cardBody}>
                  <div className={styles.meta}>
                    <span className={styles.tag}>
                      {b.category?.name || "Mindfulness"}
                    </span>
                    {b.publishedAt && (
                      <time
                        dateTime={b.publishedAt.toISOString()}
                        className={styles.date}
                      >
                        <CalendarDays size={14} aria-hidden="true" />
                        {b.publishedAt.toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </time>
                    )}
                  </div>

                  <h2 className={styles.cardTitle}>
                    <Link href={`/blog/${b.slug}`}>{b.title}</Link>
                  </h2>
                  <p className={styles.excerpt}>{b.excerpt}</p>

                  <Link href={`/blog/${b.slug}`} className={styles.readMore}>
                    Read more
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {blogs.length > 0 && (
          <div className={styles.moreWrap}>
            <p className={styles.count} aria-live="polite">
              Showing {blogs.length} article{blogs.length === 1 ? "" : "s"}
            </p>
            {hasMore && (
              <Link
                href={buildHref(q, category, limit + PAGE_SIZE)}
                scroll={false}
                className={styles.moreBtn}
              >
                Show {PAGE_SIZE} more articles
                <ChevronDown size={18} aria-hidden="true" />
              </Link>
            )}
          </div>
        )}
      </div>

      <LotusHorizon />
    </main>
  );
}