import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import styles from "./blogDetail.module.css";

export const dynamic = "force-dynamic";

function estimateReadingTime(html: string): number {
  const text = html.replace(/<[^>]+>/g, " ").trim();
  const words = text ? text.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / 200));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const blog = await prisma.blog.findUnique({
    where: { slug },
  });

  if (!blog || blog.status !== "PUBLISHED") {
    return {
      title: "Article Not Found | Samachitta",
      robots: { index: false, follow: false },
    };
  }

  const title = blog.metaTitle || `${blog.title} | Samachitta`;
  const description = blog.metaDescription || blog.excerpt;

  return {
    title,
    description,
    alternates: {
      canonical: blog.canonicalUrl || `/blog/${blog.slug}`,
    },
    openGraph: {
      type: "article",
      title,
      description,
      url: `/blog/${blog.slug}`,
      images: blog.featuredImage ? [{ url: blog.featuredImage }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: blog.featuredImage ? [blog.featuredImage] : [],
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const blog = await prisma.blog.findUnique({
    where: { slug },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      author: { select: { name: true } },
    },
  });

  if (!blog || blog.status !== "PUBLISHED") {
    notFound();
  }

  const related = await prisma.blog.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: blog.id },
      ...(blog.categoryId ? { categoryId: blog.categoryId } : {}),
    },
    take: 3,
    orderBy: { publishedAt: "desc" },
    select: { id: true, title: true, slug: true, excerpt: true },
  });

  const readingTime = estimateReadingTime(blog.content);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://samachitta.com";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: blog.title,
    description: blog.metaDescription || blog.excerpt,
    image: blog.featuredImage || undefined,
    datePublished: blog.publishedAt?.toISOString(),
    dateModified: blog.updatedAt.toISOString(),
    author: {
      "@type": "Person",
      name: blog.author.name,
    },
    publisher: {
      "@type": "Organization",
      name: "Samachitta",
      url: siteUrl,
    },
  };

  return (
    <main className={styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article className={styles.article}>
        <header className={styles.header}>
          <span className={styles.category}>
            {blog.category?.name || "Mindfulness"}
          </span>
          <h1 className={styles.title}>{blog.title}</h1>
          <div className={styles.meta}>
            <span>By {blog.author.name}</span>
            <span>•</span>
            <span>
              {blog.publishedAt
                ? new Date(blog.publishedAt).toLocaleDateString()
                : ""}
            </span>
            <span>•</span>
            <span>{readingTime} min read</span>
          </div>
        </header>

        {blog.featuredImage && (
          <img
            src={blog.featuredImage}
            alt={blog.title}
            className={styles.featuredImg}
          />
        )}

        <div
          className={styles.content}
          dangerouslySetInnerHTML={{ __html: blog.content }}
        />

        {blog.tags.length > 0 && (
          <div className={styles.tags}>
            {blog.tags.map((t) => (
              <span key={t} className={styles.tag}>
                #{t}
              </span>
            ))}
          </div>
        )}
      </article>

      {related.length > 0 && (
        <section className={styles.relatedSection}>
          <h2>Related Articles</h2>
          <div className={styles.relatedGrid}>
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/blog/${r.slug}`}
                className={styles.relatedCard}
              >
                <h3>{r.title}</h3>
                <p>{r.excerpt}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
