import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import styles from "./blog.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog — Meditation, Mindfulness & Manifestation | Samachitta",
  description:
    "Read calming guides on meditation, breathwork, mindfulness, and intentional living from Samachitta.",
  alternates: { canonical: "/blog" },
};

export default async function BlogListingPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q = "", category = "" } = await searchParams;

  // Auto-publish scheduled blogs whose scheduledAt <= now
  await prisma.blog.updateMany({
    where: {
      status: "SCHEDULED",
      scheduledAt: { lte: new Date() },
    },
    data: {
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });

  const [blogs, categories] = await Promise.all([
    prisma.blog.findMany({
      where: {
        status: "PUBLISHED",
        ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
        ...(category ? { category: { slug: category } } : {}),
      },
      orderBy: { publishedAt: "desc" },
      include: {
        category: { select: { name: true, slug: true } },
        author: { select: { name: true } },
      },
    }),
    prisma.blogCategory.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <span className={styles.eyebrow}>Samachitta Journal</span>
          <h1 className={styles.title}>Mindfulness &amp; Wellness Blog</h1>
          <p className={styles.subtitle}>
            Thoughtful reflections, breathwork practices, and practical guides
            for a calmer, more intentional life.
          </p>

          <form method="GET" className={styles.searchRow}>
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search articles..."
              className={styles.searchInput}
            />
            <select
              name="category"
              defaultValue={category}
              className={styles.select}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <button type="submit" className={styles.searchBtn}>
              Filter
            </button>
          </form>
        </header>

        {blogs.length === 0 ? (
          <div className={styles.emptyBox}>
            <p>No published articles match your filter yet.</p>
          </div>
        ) : (
          <div className={styles.grid}>
            {blogs.map((b) => (
              <article key={b.id} className={styles.card}>
                {b.featuredImage && (
                  <img
                    src={b.featuredImage}
                    alt={b.title}
                    className={styles.cardImg}
                  />
                )}
                <div className={styles.cardBody}>
                  <div className={styles.meta}>
                    <span>{b.category?.name || "Mindfulness"}</span>
                    <span>•</span>
                    <span>
                      {b.publishedAt
                        ? new Date(b.publishedAt).toLocaleDateString()
                        : ""}
                    </span>
                  </div>
                  <h2 className={styles.cardTitle}>
                    <Link href={`/blog/${b.slug}`}>{b.title}</Link>
                  </h2>
                  <p className={styles.excerpt}>{b.excerpt}</p>
                  <Link href={`/blog/${b.slug}`} className={styles.readMore}>
                    Read More →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
