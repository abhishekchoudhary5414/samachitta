"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, Leaf, Search, SearchX, X } from "lucide-react";
import styles from "./blog.module.css";
import LikeButton from "@/components/common/LikeButton";
import DoubleTapLike from "@/components/common/DoubleTapLike";

interface Category { id: string; name: string; slug: string }
interface BlogRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  featuredImage: string | null;
  publishedAt: string | null;
  likeCount: number;
  liked: boolean;
  category: { name: string } | null;
}
interface BlogResponse { blogs: BlogRow[]; total: number; page: number; pageSize: number; pages: number }

export default function BlogListing({ categories }: { categories: Category[] }) {
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [data, setData] = useState<BlogResponse>({ blogs: [], total: 0, page: 1, pageSize: 8, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: "1" });
    if (query) params.set("q", query);
    if (category) params.set("category", category);
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      setPage(1);
      void fetch(`/api/blogs?${params.toString()}`, { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) throw new Error("Articles could not be loaded.");
          return response.json() as Promise<BlogResponse>;
        })
        .then((result) => { if (active) setData(result); })
        .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Articles could not be loaded."); })
        .finally(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, category]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setQuery(queryInput.trim());
  };

  const changeCategory = (slug: string) => { setCategory(slug); setPage(1); };
  const showMore = async () => {
    if (loadingMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    setError("");
    const params = new URLSearchParams({ page: String(nextPage) });
    if (query) params.set("q", query);
    if (category) params.set("category", category);
    try {
      const response = await fetch(`/api/blogs?${params.toString()}`, { cache: "no-store" });
      if (!response.ok) throw new Error("More articles could not be loaded.");
      const result = await response.json() as BlogResponse;
      setData((current) => ({ ...result, blogs: [...current.blogs, ...result.blogs.filter((item) => !current.blogs.some((existing) => existing.id === item.id))] }));
      setPage(nextPage);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "More articles could not be loaded.");
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.hero}>
        <span className={styles.eyebrow}><Leaf size={14} aria-hidden="true" />SamaChitta Journal</span>
        <h1 className={styles.title}>Mindfulness &amp; Wellness Blog</h1>
        <p className={styles.subtitle}>Thoughtful reflections, breathwork practices, and practical guides for a calmer, more intentional life.</p>
        <form onSubmit={submitSearch} className={styles.searchRow} role="search">
          <label className={styles.searchField}><Search size={18} aria-hidden="true" /><input type="search" value={queryInput} onChange={(event) => setQueryInput(event.target.value)} placeholder="Search articles..." aria-label="Search articles" className={styles.searchInput} /></label>
          <button type="submit" className={styles.searchBtn}>Search</button>
        </form>
        <nav className={styles.chips} aria-label="Filter by category">
          <button type="button" onClick={() => changeCategory("")} className={`${styles.chip} ${!category ? styles.chipActive : ""}`} aria-pressed={!category}>All</button>
          {categories.map((item) => <button type="button" key={item.id} onClick={() => changeCategory(item.slug)} className={`${styles.chip} ${category === item.slug ? styles.chipActive : ""}`} aria-pressed={category === item.slug}>{item.name}</button>)}
        </nav>
      </header>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <div className={styles.loading} aria-label="Loading articles"><span /><span /><span /></div> : data.blogs.length === 0 ? (
        <div className={styles.emptyBox}><SearchX size={36} aria-hidden="true" /><p>No published articles match your filter yet.</p>{(query || category) && <button type="button" onClick={() => { setQueryInput(""); setQuery(""); changeCategory(""); }} className={styles.clearBtn}><X size={16} aria-hidden="true" />Clear filters</button>}</div>
      ) : (
        <>
          <div className={styles.grid}>
            {data.blogs.map((blog) => (
              <article key={blog.id} className={styles.card}>
                <DoubleTapLike label={blog.title} liked={blog.liked} targetId={`blog-${blog.id}`}><Link href={`/blog/${blog.slug}`} className={styles.cardMedia} aria-label={`Read ${blog.title}`}>
                  {blog.featuredImage ? <img src={blog.featuredImage} alt="" loading="lazy" decoding="async" className={styles.cardImg} /> : <span className={styles.cardFallback}><Leaf size={40} aria-hidden="true" /></span>}
                </Link></DoubleTapLike>
                <div className={styles.cardBody}>
                  <div className={styles.meta}><span className={styles.tag}>{blog.category?.name || "Mindfulness"}</span>{blog.publishedAt && <time dateTime={blog.publishedAt} className={styles.date}><CalendarDays size={14} aria-hidden="true" />{new Date(blog.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</time>}</div>
                  <h2 className={styles.cardTitle}><Link href={`/blog/${blog.slug}`}>{blog.title}</Link></h2>
                  <p className={styles.excerpt}>{blog.excerpt}</p>
                  <div className={styles.cardActions}>
                    <Link href={`/blog/${blog.slug}`} className={styles.readMore}>Read more <ArrowRight size={16} aria-hidden="true" /></Link>
                    <LikeButton endpoint={`/api/blogs/${encodeURIComponent(blog.id)}/like`} targetId={`blog-${blog.id}`} initialLiked={blog.liked} initialCount={blog.likeCount} label={blog.title} showLabel className={styles.cardLike} onChange={(liked, likeCount) => setData((current) => ({ ...current, blogs: current.blogs.map((item) => item.id === blog.id ? { ...item, liked, likeCount } : item) }))} />
                  </div>
                </div>
              </article>
            ))}
          </div>
          <nav className={styles.pagination} aria-label="Blog articles">
            <span className={styles.count}>Showing {data.blogs.length} of {data.total} articles</span>
            {data.blogs.length < data.total && (
              <button type="button" className={styles.showMoreBtn} onClick={() => void showMore()} disabled={loadingMore}>
                {loadingMore ? "Loading…" : "Show more"}
                <ChevronDown size={17} aria-hidden="true" />
              </button>
            )}
          </nav>
        </>
      )}
    </div>
  );
}
