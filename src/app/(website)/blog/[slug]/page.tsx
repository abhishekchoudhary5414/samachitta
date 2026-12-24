import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Clock,
  ClipboardCheck,
  Sparkles,
  Tag,
  UserRound,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/seo/config";
import { ogImageUrl } from "@/lib/seo/metadata";
import { NatureScene, LotusHorizon } from "../BlogScenery";
import ShareButton from "./ShareButton"
import LikeButton from "./LikeButton";
import DoubleTapLike from "@/components/common/DoubleTapLike";
import { getSession } from "@/lib/auth";
import styles from "./blogDetail.module.css";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

/* One query per request, shared by generateMetadata and the page */
const getBlog = cache(async (slug: string) => {
  const blog = await prisma.blog.findUnique({
    where: { slug },
    include: {
      category: { select: { name: true, slug: true } },
      author: { select: { name: true } },
    },
  });
  return blog?.status === "PUBLISHED" ? blog : null;
});

const estimateReadingTime = (html: string) => {
  const text = html.replace(/<[^>]+>/g, " ").trim();
  const words = text ? text.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / 200));
};

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const blog = await getBlog((await params).slug);

  if (!blog) {
    return {
      title: "Article Not Found | SamaChitta",
      robots: { index: false, follow: false },
    };
  }

  const title = blog.metaTitle || blog.title;
  const description = blog.metaDescription || blog.excerpt;
  const image = ogImageUrl(title, description, blog.featuredImage);
  const canonical = blog.canonicalUrl || `${SITE_URL}/blog/${blog.slug}`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      type: "article",
      title,
      description,
      url: canonical,
      images: [{ url: image, width: 1200, height: 630, alt: blog.title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function BlogDetailPage({ params }: { params: Params }) {
  const blog = await getBlog((await params).slug);
  if (!blog) notFound();

  const session = await getSession();
  const initialLiked = session?.role === "CUSTOMER"
    ? Boolean(await prisma.blogLike.findUnique({
        where: { userId_blogId: { userId: session.userId, blogId: blog.id } },
      }))
    : false;

  const related = await prisma.blog.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: blog.id },
      ...(blog.categoryId && { categoryId: blog.categoryId }),
    },
    take: 3,
    orderBy: { publishedAt: "desc" },
    select: { id: true, title: true, slug: true, excerpt: true },
  });

  const siteUrl = SITE_URL;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: blog.title,
    description: blog.metaDescription || blog.excerpt,
    image: blog.featuredImage || undefined,
    mainEntityOfPage: `${SITE_URL}/blog/${blog.slug}`,
    datePublished: blog.publishedAt?.toISOString(),
    dateModified: blog.updatedAt.toISOString(),
    author: { "@type": "Person", name: blog.author.name },
    publisher: { "@type": "Organization", name: "SamaChitta", url: siteUrl },
  };

  return (
    <main className={styles.page}>
      <div className={styles.progress} aria-hidden="true" />
      <NatureScene />

      <script
        type="application/ld+json"
        // "<" is escaped so content can never close the script tag
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <div className={styles.container}>
        <Link href="/blog" className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          All articles
        </Link>

        <article className={styles.article}>
          <header className={styles.header}>
            <Link
              href={blog.category ? `/blog?category=${blog.category.slug}` : "/blog"}
              className={styles.category}
            >
              {blog.category?.name || "Mindfulness"}
            </Link>
            <h1 className={styles.title}>{blog.title}</h1>

            <div className={styles.metaRow}>
              <ul className={styles.meta}>
                <li>
                  <UserRound size={15} aria-hidden="true" />
                  {blog.author.name}
                </li>
                {blog.publishedAt && (
                  <li>
                    <CalendarDays size={15} aria-hidden="true" />
                    <time dateTime={blog.publishedAt.toISOString()}>
                      {blog.publishedAt.toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                  </li>
                )}
                <li>
                  <Clock size={15} aria-hidden="true" />
                  {estimateReadingTime(blog.content)} min read
                </li>
              </ul>
              <div className={styles.articleActions}>
                <LikeButton blogId={blog.id} initialCount={blog.likeCount} initialLiked={initialLiked} targetId={`blog-detail-${blog.id}`} />
                <ShareButton title={blog.title} />
                <Link href="/assessment/mental-wellness" className={styles.checkupBtn}>
                  <ClipboardCheck size={15} aria-hidden="true" />
                  Free Wellness Checkup
                </Link>
              </div>
            </div>
          </header>

          {blog.featuredImage && (
            <DoubleTapLike label={blog.title} liked={initialLiked} targetId={`blog-detail-${blog.id}`}><img
              src={blog.featuredImage}
              alt={blog.title}
              decoding="async"
              className={styles.featuredImg}
            /></DoubleTapLike>
          )}

          <div
            className={styles.content}
            dangerouslySetInnerHTML={{ __html: blog.content }}
          />

          {blog.tags.length > 0 && (
            <ul className={styles.tags} aria-label="Tags">
              {blog.tags.map((t) => (
                <li key={t} className={styles.tag}>
                  <Tag size={12} aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          )}
        </article>

        <aside className={styles.cta}>
          <span className={styles.ctaIcon}>
            <Sparkles size={22} aria-hidden="true" />
          </span>
          <div className={styles.ctaText}>
            <h2>Ready to deepen your practice?</h2>
            <p>Explore guided courses in meditation, breathwork and mindful living.</p>
          </div>
          <Link href="/courses" className={styles.ctaBtn}>
            Explore courses
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </aside>

        {related.length > 0 && (
          <section className={styles.related} aria-labelledby="related-title">
            <h2 id="related-title" className={styles.relatedTitle}>
              Related articles
            </h2>
            <div className={styles.relatedGrid}>
              {related.map((r) => (
                <Link key={r.id} href={`/blog/${r.slug}`} className={styles.relatedCard}>
                  <h3>{r.title}</h3>
                  <p>{r.excerpt}</p>
                  <ArrowUpRight size={18} className={styles.relatedArrow} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      <LotusHorizon />
    </main>
  );
}