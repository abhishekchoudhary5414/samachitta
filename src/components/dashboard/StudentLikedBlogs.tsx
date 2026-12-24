"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookHeart, CalendarDays, Heart, Leaf } from "lucide-react";
import styles from "./StudentLikedBlogs.module.css";
import LikeButton from "@/components/common/LikeButton";
import DoubleTapLike from "@/components/common/DoubleTapLike";

interface LikedBlog {
  id: string;
  likedAt: string;
  blog: {
    id: string;
    title: string;
    slug: string;
    excerpt: string;
    featuredImage: string | null;
    publishedAt: string | null;
    category: { name: string } | null;
  };
}
interface LikedBlogsResponse { blogs: LikedBlog[]; total: number; page: number; pageSize: number; pages: number }

export default function StudentLikedBlogs() {
  const [blogs, setBlogs] = useState<LikedBlog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(`/api/student/blogs/liked?page=${page}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Your liked articles could not be loaded.");
        return response.json() as Promise<LikedBlogsResponse>;
      })
      .then((data) => { if (active) { setBlogs(data.blogs); setTotal(data.total); setPages(data.pages); } })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Your liked articles could not be loaded.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page]);

  const unlike = async (blogId: string) => {
    const response = await fetch(`/api/blogs/${encodeURIComponent(blogId)}/like`, { method: "DELETE" });
    if (response.ok) {
      const nextTotal = Math.max(0, total - 1);
      const remaining = blogs.filter((item) => item.blog.id !== blogId);
      const nextPages = Math.ceil(nextTotal / 8);
      setTotal(nextTotal);
      setPages(nextPages);
      if (remaining.length === 0 && page > 1) setPage((currentPage) => currentPage - 1);
      else setBlogs(remaining);
    }
  };

  return (
    <section className={styles.panel} aria-labelledby="liked-blogs-title">
      <header className={styles.header}>
        <span className={styles.headerIcon}><BookHeart size={22} aria-hidden="true" /></span>
        <div className={styles.headerCopy}>
          <h2 id="liked-blogs-title">Your Liked Articles</h2>
          <p>A quiet place for the ideas and reflections you want to revisit.</p>
        </div>
        <span className={styles.count}>{total} {total === 1 ? "article" : "articles"}</span>
      </header>

      {error ? (
        <div className={styles.empty} role="alert"><Heart size={27} aria-hidden="true" /><p>{error}</p></div>
      ) : loading ? (
        <div className={styles.grid} aria-label="Loading liked articles"><span className={styles.skeleton} /><span className={styles.skeleton} /><span className={styles.skeleton} /></div>
      ) : blogs.length ? (
        <>
        <div className={styles.grid}>
          {blogs.map(({ id, likedAt, blog }) => (
            <article className={styles.card} key={id}>
              <DoubleTapLike label={blog.title} liked targetId={`liked-blog-${blog.id}`}><Link href={`/blog/${blog.slug}`} className={styles.cover} aria-label={`Read ${blog.title}`}>
                {blog.featuredImage ? <img src={blog.featuredImage} alt="" loading="lazy" /> : <span className={styles.coverFallback}><Leaf size={34} aria-hidden="true" /></span>}
                {blog.category && <span className={styles.category}>{blog.category.name}</span>}
              </Link></DoubleTapLike>
              <div className={styles.cardBody}>
                <span className={styles.likedAt}><Heart size={13} fill="currentColor" aria-hidden="true" /> Liked {new Date(likedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                <h3><Link href={`/blog/${blog.slug}`}>{blog.title}</Link></h3>
                <p>{blog.excerpt}</p>
                <div className={styles.cardFooter}>
                  {blog.publishedAt ? <span className={styles.published}><CalendarDays size={13} aria-hidden="true" />{new Date(blog.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span> : <span />}
                  <Link href={`/blog/${blog.slug}`} className={styles.readLink}>Read article <ArrowUpRight size={15} aria-hidden="true" /></Link>
                  <LikeButton endpoint={`/api/blogs/${encodeURIComponent(blog.id)}/like`} targetId={`liked-blog-${blog.id}`} initialLiked initialCount={1} label={blog.title} onChange={(liked) => { if (!liked) void unlike(blog.id); }} className={styles.unlike} />
                </div>
              </div>
            </article>
          ))}
        </div>
        {pages > 1 && <nav className={styles.pagination} aria-label="Liked blog pages">
          <span>Page {page} of {pages}</span>
          <div>
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}><ArrowLeft size={15} aria-hidden="true" />Previous</button>
            <button type="button" onClick={() => setPage((current) => Math.min(pages, current + 1))} disabled={page >= pages}>Next<ArrowRight size={15} aria-hidden="true" /></button>
          </div>
        </nav>}
        </>
      ) : (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}><Heart size={26} aria-hidden="true" /></span>
          <h3>Your reading list is ready</h3>
          <p>Like an article while reading and it will be saved here for your next mindful moment.</p>
          <Link href="/blog">Explore the blog <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>
      )}
    </section>
  );
}