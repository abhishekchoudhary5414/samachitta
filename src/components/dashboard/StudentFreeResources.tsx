"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, Bookmark, BookmarkCheck, Clock3, Eye, Heart, PlayCircle, Sparkles } from "lucide-react";
import ResourceCard, { type ResourceCardData } from "@/components/free-resources/ResourceCard";
import styles from "./StudentFreeResources.module.css";

type Tab = "liked" | "downloads" | "recent" | "continue" | "explore";
type VideoItem = ResourceCardData & { progressSeconds: number; durationSeconds: number; lastWatchedAt: string };
type Summary = { liked: number; downloads: number; viewed: number; videosInProgress: number };
const endpoints: Record<Exclude<Tab, "explore">, string> = { liked: "/api/student/free-resources/liked", downloads: "/api/student/free-resources/downloads", recent: "/api/student/free-resources/recently-viewed", continue: "/api/student/free-resources/continue-watching" };
const tabs: Array<{ id: Tab; label: string; Icon: typeof Heart }> = [{ id: "liked", label: "My liked resources", Icon: Heart }, { id: "downloads", label: "Download history", Icon: ArrowDownToLine }, { id: "recent", label: "Recently viewed", Icon: Eye }, { id: "continue", label: "Continue watching", Icon: PlayCircle }, { id: "explore", label: "Explore resources", Icon: Sparkles }];

export default function StudentFreeResources({ initialTab = "liked" }: { initialTab?: Tab } = {}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [resources, setResources] = useState<ResourceCardData[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [summary, setSummary] = useState<Summary>({ liked: 0, downloads: 0, viewed: 0, videosInProgress: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async (selected: Tab) => {
    setError("");
    try {
      if (selected === "explore") {
        const response = await fetch("/api/free-resources?sort=latest&limit=8", { cache: "no-store" });
        if (!response.ok) throw new Error("Could not load resources.");
        const data = await response.json() as { resources: ResourceCardData[] };
        setResources(data.resources); setVideos([]);
      } else {
        const response = await fetch(endpoints[selected], { cache: "no-store" });
        if (!response.ok) throw new Error("Resource history could not be loaded.");
        const data = await response.json() as { resources: Array<ResourceCardData & VideoItem> };
        if (selected === "continue") { setVideos(data.resources as VideoItem[]); setResources([]); }
        else { setResources(data.resources); setVideos([]); }
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load resources."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => { void load(tab); }, 0); return () => window.clearTimeout(timer); }, [tab, load]);
  useEffect(() => { const timer = window.setTimeout(() => { void fetch("/api/student/free-resources/summary", { cache: "no-store" }).then((response) => response.ok ? response.json() as Promise<Summary> : null).then((data) => { if (data) setSummary(data); }).catch(() => undefined); }, 0); return () => window.clearTimeout(timer); }, []);
  const selectTab = (next: Tab) => { setTab(next); setLoading(true); };

  const allCounts = [
    { label: "Liked resources", count: summary.liked, Icon: Heart },
    { label: "Downloads", count: summary.downloads, Icon: ArrowDownToLine },
    { label: "Recently viewed", count: summary.viewed, Icon: Eye },
    { label: "Videos in progress", count: summary.videosInProgress, Icon: PlayCircle },
  ];
  return <section className={styles.panel}>
    <header className={styles.header}><span className={styles.icon}>{tab === "liked" ? <BookmarkCheck size={21} /> : <Bookmark size={21} />}</span><div><h2>{tab === "liked" ? "My Collection" : "Your Free Resources"}</h2><p>Keep useful guides and learning videos close as you explore.</p></div><Link href="/free-resources">Browse library</Link></header>
    <div className={styles.summary}>{allCounts.map(({ label, count, Icon }) => <article key={label}><Icon size={18} /><span>{label}</span><strong>{count}</strong></article>)}</div>
    <nav className={styles.tabs} aria-label="Saved resource activity">{tabs.map(({ id, label, Icon }) => <button key={id} type="button" onClick={() => selectTab(id)} aria-current={tab === id ? "page" : undefined}><Icon size={16} />{label}</button>)}</nav>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {loading ? <div className={styles.skeletonGrid} aria-label="Loading resources"><i /><i /><i /></div> : tab === "continue" ? videos.length ? <div className={styles.videoList}>{videos.map((resource) => <article key={resource.id}><div><PlayCircle size={22} /><div><h3>{resource.title}</h3><span><Clock3 size={14} /> {Math.floor(resource.progressSeconds / 60)} min watched</span></div></div><progress max={Math.max(1, resource.durationSeconds)} value={resource.progressSeconds} aria-label={`Playback progress for ${resource.title}`} /><Link href={`/free-resources/${encodeURIComponent(resource.slug)}`}>Resume</Link></article>)}</div> : <Empty icon="video" text="Videos you start will appear here with your saved progress." /> : resources.length ? <div className={styles.grid}>{resources.map((resource) => <ResourceCard key={`${resource.id}-${tab}`} resource={resource} onUnlike={tab === "liked" ? () => { setResources((items) => items.filter((item) => item.id !== resource.id)); setSummary((current) => ({ ...current, liked: Math.max(0, current.liked - 1) })); } : undefined} />)}</div> : <Empty icon={tab} text={tab === "liked" ? "Like a resource to save it to this list." : tab === "downloads" ? "Your free resource downloads will appear here." : tab === "recent" ? "Resources you view will appear here." : "New resources will show up here."} />}
  </section>;
}

function Empty({ icon, text }: { icon: string; text: string }) {
  const Icon = icon === "liked" ? Heart : icon === "downloads" ? ArrowDownToLine : icon === "recent" ? Eye : PlayCircle;
  return <div className={styles.empty}><Icon size={28} /><p>{text}</p><Link href="/free-resources">Explore free resources</Link></div>;
}
