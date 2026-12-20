"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, FileSearch, RefreshCw, SearchCheck } from "lucide-react";
import styles from "./SeoManagement.module.css";

type Metrics = {
  totalPublicPages: number;
  indexablePages: number;
  pagesWithMissingMetadata: number;
  duplicateMetaTitles: number;
  duplicateMetaDescriptions: number;
  missingCanonicalUrls: number;
  missingOgImages: number;
  structuredDataRecords: number;
};
type SeoData = {
  metrics: Metrics;
  items: {
    courses: Array<{ title: string; slug: string; metaTitle: string | null; metaDescription: string | null; canonicalUrl: string | null; noIndex: boolean; isPublished: boolean; isArchived: boolean; hasOgImage: boolean }>;
    blogs: Array<{ title: string; slug: string; metaTitle: string | null; metaDescription: string | null; canonicalUrl: string | null; hasOgImage: boolean; status: string }>;
  };
};

const METRIC_LABELS: Array<[keyof Metrics, string]> = [
  ["totalPublicPages", "Public pages"],
  ["indexablePages", "Indexable pages"],
  ["pagesWithMissingMetadata", "Missing metadata"],
  ["duplicateMetaTitles", "Duplicate titles"],
  ["duplicateMetaDescriptions", "Duplicate descriptions"],
  ["missingCanonicalUrls", "Missing canonicals"],
  ["missingOgImages", "Missing OG images"],
  ["structuredDataRecords", "Structured-data records"],
];

export default function SeoManagement({ onViewCourses, onViewBlogs }: { onViewCourses: () => void; onViewBlogs: () => void }) {
  const [data, setData] = useState<SeoData | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/seo", { cache: "no-store" });
      if (!response.ok) throw new Error("SEO overview could not be loaded.");
      setData(await response.json() as SeoData);
      setUpdatedAt(new Date().toISOString());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "SEO overview could not be loaded.");
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const revalidate = async () => {
    setRefreshing(true);
    try {
      const response = await fetch("/api/admin/seo", { method: "POST" });
      if (!response.ok) throw new Error("Could not revalidate public SEO files.");
      await load();
      setUpdatedAt(new Date().toISOString());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not revalidate public SEO files.");
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <section className={styles.panel} aria-labelledby="seo-title">
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>Search visibility</span>
          <h1 id="seo-title">SEO, AEO &amp; GEO</h1>
          <p>Database-backed visibility checks for public SamaChitta pages and content.</p>
        </div>
        <button className={styles.refresh} type="button" onClick={revalidate} disabled={refreshing}>
          <RefreshCw size={17} aria-hidden="true" /> {refreshing ? "Refreshing…" : "Revalidate public files"}
        </button>
      </header>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {!data && !error && <p className={styles.loading}>Loading SEO coverage…</p>}

      {data && <>
        <div className={styles.metrics}>
          {METRIC_LABELS.map(([key, label]) => (
            <article className={styles.metric} key={key}>
              <span>{label}</span>
              <strong>{data.metrics[key]}</strong>
            </article>
          ))}
        </div>
        <p className={styles.note}>
          Metadata, canonical URLs and OG fallbacks are computed from public route configuration and published records. Broken links and all image alt text require a rendered-site crawl and are not represented as fabricated pass/fail scores.
          {updatedAt && <span> Overview checked {new Date(updatedAt).toLocaleString()}.</span>}
        </p>

        <div className={styles.grid}>
          <article className={styles.card}>
            <div className={styles.cardHeading}><FileSearch size={20} /><h2>AI search files</h2></div>
            <p>Public plain-text resources and crawler directives. They contain public catalog content only.</p>
            <ul className={styles.linkList}>
              <li><a href="/llms.txt" target="_blank" rel="noreferrer">llms.txt <ExternalLink size={14} /></a></li>
              <li><a href="/llms-full.txt" target="_blank" rel="noreferrer">llms-full.txt <ExternalLink size={14} /></a></li>
              <li><a href="/robots.txt" target="_blank" rel="noreferrer">robots.txt <ExternalLink size={14} /></a></li>
              <li><a href="/sitemap.xml" target="_blank" rel="noreferrer">sitemap.xml <ExternalLink size={14} /></a></li>
            </ul>
          </article>
          <article className={styles.card}>
            <div className={styles.cardHeading}><SearchCheck size={20} /><h2>Content management</h2></div>
            <p>Course and article overrides are available through existing management editors.</p>
            <div className={styles.actions}>
              <button type="button" onClick={onViewCourses}>Manage course SEO</button>
              <button type="button" onClick={onViewBlogs}>Manage blog SEO</button>
            </div>
            <p className={styles.small}>Search Console, Bing Webmaster Tools and GA4 are not connected until verified credentials and permissions are configured.</p>
          </article>
        </div>

        <section className={styles.records} aria-labelledby="course-seo-title">
          <div className={styles.recordsTitle}><h2 id="course-seo-title">Course SEO status</h2><button type="button" onClick={onViewCourses}>Open courses</button></div>
          {data.items.courses.length ? <ul>{data.items.courses.map((course) => <li key={course.slug}>
            <div><strong>{course.title}</strong><span>{course.isPublished && !course.isArchived ? "Public listing" : "Not public"}{course.noIndex ? " · noindex" : ""}</span></div>
            <div className={styles.status}><span>{course.metaTitle ? "Override title" : "Auto title"}</span><span>{course.metaDescription ? "Override description" : "Auto description"}</span><span>{course.hasOgImage ? "Image/fallback ready" : "Generated fallback"}</span><a href={`/courses/${encodeURIComponent(course.slug)}`} target="_blank" rel="noreferrer" aria-label={`Preview ${course.title}`}><ExternalLink size={15} /></a></div>
          </li>)}</ul> : <p>No courses found.</p>}
        </section>

        <section className={styles.records} aria-labelledby="blog-seo-title">
          <div className={styles.recordsTitle}><h2 id="blog-seo-title">Blog SEO status</h2><button type="button" onClick={onViewBlogs}>Open blogs</button></div>
          {data.items.blogs.length ? <ul>{data.items.blogs.map((blog) => <li key={blog.slug}>
            <div><strong>{blog.title}</strong><span>{blog.status === "PUBLISHED" ? "Published" : blog.status.toLowerCase()}</span></div>
            <div className={styles.status}><span>{blog.metaTitle ? "Override title" : "Auto title"}</span><span>{blog.metaDescription ? "Override description" : "Auto description"}</span><span>{blog.canonicalUrl ? "Custom canonical" : "Default canonical"}</span>{blog.status === "PUBLISHED" && <a href={`/blog/${encodeURIComponent(blog.slug)}`} target="_blank" rel="noreferrer" aria-label={`Preview ${blog.title}`}><ExternalLink size={15} /></a>}</div>
          </li>)}</ul> : <p>No articles found.</p>}
        </section>
      </>}
    </section>
  );
}
