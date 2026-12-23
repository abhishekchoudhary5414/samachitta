"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Heart, Leaf, Search, SearchX, X } from "lucide-react";
import styles from "./blog.module.css";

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
  const [data, setData] = useState<BlogResponse>({ blogs: [], total: 0, page: 1, pageSize: 8, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page) });
    if (query) params.set("q", query);
    if (category) params.set("category", category);
    setLoading(true);
    setError("");
    fetch(`/api/blogs?${params.toString()}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Articles could not be loaded.");
        return response.json() as Promise<BlogResponse>;
      })
      .then((result) => { if (active) setData(result); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Articles could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query, category, page]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setQuery(queryInput.trim());
  };

  const toggleLike = async (blog: BlogRow) => {
    if (busyId) return;
    setBusyId(blog.id);
    try {
      const response = await fetch(`/api/blogs/${encodeURIComponent(blog.id)}/like`, { method: blog.liked ? "DELETE" : "POST" });
      if (!response.ok) throw new Error("Your like could not be saved.");
      const result = await response.json() as { liked: boolean; likeCount: number };
      setData((current) => ({ ...current, blogs: current.blogs.map((item) => item.id === blog.id ? { ...item, liked: result.liked, likeCount: result.likeCount } : item) }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your like could not be saved.");
    } finally {
      setBusyId("");
    }
  };

  const changeCategory = (slug: string) => { setCategory(slug); setPage(1); };
  const pageStart = data.total === 0 ? 0 : (page - 1) * data.pageSize + 1;
  const pageEnd = Math.min(page * data.pageSize, data.total);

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
                <Link href={`/blog/${blog.slug}`} className={styles.cardMedia} aria-label={`Read ${blog.title}`}>
                  {blog.featuredImage ? <img src={blog.featuredImage} alt="" loading="lazy" decoding="async" className={styles.cardImg} /> : <span className={styles.cardFallback}><Leaf size={40} aria-hidden="true" /></span>}
                </Link>
                <div className={styles.cardBody}>
                  <div className={styles.meta}><span className={styles.tag}>{blog.category?.name || "Mindfulness"}</span>{blog.publishedAt && <time dateTime={blog.publishedAt} className={styles.date}><CalendarDays size={14} aria-hidden="true" />{new Date(blog.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</time>}</div>
                  <h2 className={styles.cardTitle}><Link href={`/blog/${blog.slug}`}>{blog.title}</Link></h2>
                  <p className={styles.excerpt}>{blog.excerpt}</p>
                  <div className={styles.cardActions}>
                    <Link href={`/blog/${blog.slug}`} className={styles.readMore}>Read more <ArrowRight size={16} aria-hidden="true" /></Link>
                    <button type="button" onClick={() => void toggleLike(blog)} disabled={busyId === blog.id} aria-pressed={blog.liked} aria-label={blog.liked ? `Unlike ${blog.title}` : `Like ${blog.title}`} className={`${styles.cardLike} ${blog.liked ? styles.cardLikeActive : ""}`}><Heart size={15} fill={blog.liked ? "currentColor" : "none"} aria-hidden="true" /><span>{blog.likeCount}</span></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <nav className={styles.pagination} aria-label="Blog pages">
            <span className={styles.count}>Showing {pageStart}–{pageEnd} of {data.total} articles</span>
            <div className={styles.pageControls}>
              <button type="button" className={styles.pageBtn} onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}><ChevronLeft size={17} aria-hidden="true" />Previous</button>
              <span className={styles.pageNumber}>Page {page} of {Math.max(1, data.pages)}</span>
              <button type="button" className={styles.pageBtn} onClick={() => setPage((current) => Math.min(data.pages, current + 1))} disabled={page >= data.pages}>Next<ChevronRight size={17} aria-hidden="true" /></button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
