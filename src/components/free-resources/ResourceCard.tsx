"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, Clock3, Download, Eye, FileText, Heart, PlayCircle, Share2, Sparkles } from "lucide-react";
import styles from "./ResourceCard.module.css";
import DoubleTapLike from "@/components/common/DoubleTapLike";
import ResourceLikeButton from "./ResourceLikeButton";
import ResourceDownloadButton from "./ResourceDownloadButton";

export interface ResourceCardData {
  id: string; title: string; slug: string; shortDescription: string; resourceType: string; thumbnailUrl: string | null; imageAltText?: string | null;
  hasFile?: boolean; videoUrl?: string | null; videoSource?: string | null; originalFileName?: string | null;
  pageCount: number | null; durationSeconds: number | null; fileSize: string | null; viewCount: number; downloadCount: number; likeCount: number; publishedAt: string | Date | null;
  isDownloadable: boolean; liked?: boolean; likedAt?: string | Date; category: { name: string; slug: string };
}

const TYPE_LABELS: Record<string, string> = { PDF: "PDF Guide", VIDEO: "Video", WORKBOOK: "Workbook", WORKSHEET: "Worksheet", EBOOK: "eBook" };
const formatDuration = (value: number | null) => value ? `${Math.floor(value / 60)} min${value % 60 ? ` ${value % 60} sec` : ""}` : null;
const formatSize = (value: string | null) => value ? `${Math.max(1, Math.round(Number(value) / 1024 / 1024))} MB` : null;

export default function ResourceCard({ resource, onUnlike }: { resource: ResourceCardData; onUnlike?: () => void }) {
  const [liked, setLiked] = useState(Boolean(resource.liked));
  const [viewCount, setViewCount] = useState(resource.viewCount);
  const [downloadCount, setDownloadCount] = useState(resource.downloadCount);
  const [likeCount, setLikeCount] = useState(resource.likeCount);
  const href = `/free-resources/${encodeURIComponent(resource.slug)}`;
  const formattedDate = (value: string | Date) => new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const date = resource.likedAt
    ? `Saved ${formattedDate(resource.likedAt)}`
    : resource.publishedAt ? formattedDate(resource.publishedAt) : "Free resource";

  const share = async () => {
    const url = new URL(href, window.location.origin).toString();
    if (navigator.share) await navigator.share({ title: resource.title, url }).catch(() => undefined);
    else if (navigator.clipboard) await navigator.clipboard.writeText(url).catch(() => undefined);
  };

  const canView = resource.resourceType === "VIDEO"
    ? Boolean(resource.hasFile || (resource.videoSource === "YOUTUBE" && resource.videoUrl))
    : Boolean(resource.hasFile);
  useEffect(() => {
    const handleStats = (event: Event) => {
      const detail = (event as CustomEvent<{ id: string; viewCount: number; downloadCount: number; likeCount: number; liked?: boolean }>).detail;
      if (detail?.id !== resource.id) return;
      setViewCount(detail.viewCount);
      setDownloadCount(detail.downloadCount);
      setLikeCount(detail.likeCount);
      if (typeof detail.liked === "boolean") setLiked(detail.liked);
    };
    const handleDownload = (event: Event) => {
      const detail = (event as CustomEvent<{ resourceId: string; downloadCount: number }>).detail;
      if (detail?.resourceId === resource.id) setDownloadCount(detail.downloadCount);
    };
    const handleLike = (event: Event) => {
      const detail = (event as CustomEvent<{ resourceId: string; likeCount: number; liked: boolean }>).detail;
      if (detail?.resourceId === resource.id) {
        setLikeCount(detail.likeCount);
        setLiked(detail.liked);
      }
    };
    window.addEventListener("free-resource-stats", handleStats);
    window.addEventListener("free-resource-download", handleDownload);
    window.addEventListener("free-resource-like", handleLike);
    return () => {
      window.removeEventListener("free-resource-stats", handleStats);
      window.removeEventListener("free-resource-download", handleDownload);
      window.removeEventListener("free-resource-like", handleLike);
    };
  }, [resource.id]);
  return (
    <article className={styles.card}>
      <DoubleTapLike label={resource.title} liked={liked} targetId={`resource-${resource.id}`}><Link href={href} className={styles.imageLink} aria-label={`Open ${resource.title}`}>
        <div className={styles.imageWrap}>
          {resource.thumbnailUrl ? <Image src={resource.thumbnailUrl} alt={resource.imageAltText || resource.title} fill sizes="(max-width: 680px) 92vw, (max-width: 1100px) 45vw, 30vw" className={styles.image} /> : <div className={styles.placeholder}><Sparkles size={35} aria-hidden="true" /></div>}
          <span className={styles.free}>Free</span>
        </div>
      </Link></DoubleTapLike>
      <div className={styles.body}>
        <div className={styles.pills}><Link href={`/free-resources?category=${encodeURIComponent(resource.category.slug)}`}>{resource.category.name}</Link><span>{TYPE_LABELS[resource.resourceType] || resource.resourceType}</span></div>
        <h2 className={styles.title}><Link href={href}>{resource.title}</Link></h2>
        <p className={styles.description}>{resource.shortDescription}</p>
        <div className={styles.stats}>
          {resource.pageCount ? <span><FileText size={14} />{resource.pageCount} pages</span> : null}
          {formatDuration(resource.durationSeconds) ? <span><Clock3 size={14} />{formatDuration(resource.durationSeconds)}</span> : null}
          {formatSize(resource.fileSize) ? <span><BookOpen size={14} />{formatSize(resource.fileSize)}</span> : null}
          <span><Heart size={14} aria-hidden="true" />{likeCount}</span>
          <span><Eye size={14} aria-hidden="true" />{viewCount}</span>
          {resource.isDownloadable && <span><Download size={14} aria-hidden="true" />{downloadCount}</span>}
        </div>
        <div className={styles.bottom}><time>{date}</time><div className={styles.actions}>
          <ResourceLikeButton resourceId={resource.id} initialLiked={liked} initialCount={likeCount} title={resource.title} onChange={(nextLiked, _count, confirmed) => { if (confirmed && !nextLiked) onUnlike?.(); }} className={styles.iconButton} />
          <button type="button" className={styles.iconButton} onClick={share} aria-label={`Share ${resource.title}`}><Share2 size={17} /></button>
          {resource.isDownloadable && resource.resourceType !== "VIDEO" && resource.hasFile && <ResourceDownloadButton resourceId={resource.id} title={resource.originalFileName || resource.title} className={styles.download} onDownloaded={setDownloadCount} />}
          <Link className={styles.view} href={href} aria-label={`${canView && resource.resourceType === "VIDEO" ? "Watch" : "View"} ${resource.title}`}>
            {canView && resource.resourceType === "VIDEO" ? <PlayCircle size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
            <span>{canView && resource.resourceType === "VIDEO" ? "Watch" : "View"}</span>
          </Link>
        </div></div>
      </div>
    </article>
  );
}
