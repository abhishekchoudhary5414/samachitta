"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDownToLine, BookOpen, Clock3, Eye, FileText, PlayCircle, Share2, Sparkles } from "lucide-react";
import styles from "./ResourceCard.module.css";
import LikeButton from "@/components/common/LikeButton";
import DoubleTapLike from "@/components/common/DoubleTapLike";

export interface ResourceCardData {
  id: string; title: string; slug: string; shortDescription: string; resourceType: string; thumbnailUrl: string | null; imageAltText?: string | null;
  pageCount: number | null; durationSeconds: number | null; fileSize: string | null; viewCount: number; downloadCount: number; likeCount: number; publishedAt: string | Date | null;
  isDownloadable: boolean; liked?: boolean; category: { name: string; slug: string };
}

const TYPE_LABELS: Record<string, string> = { PDF: "PDF Guide", VIDEO: "Video", WORKBOOK: "Workbook", WORKSHEET: "Worksheet", EBOOK: "eBook" };
const formatDuration = (value: number | null) => value ? `${Math.floor(value / 60)} min${value % 60 ? ` ${value % 60} sec` : ""}` : null;
const formatSize = (value: string | null) => value ? `${Math.max(1, Math.round(Number(value) / 1024 / 1024))} MB` : null;

export default function ResourceCard({ resource, onUnlike }: { resource: ResourceCardData; onUnlike?: () => void }) {
  const href = `/free-resources/${encodeURIComponent(resource.slug)}`;
  const signIn = `/login?redirect=${encodeURIComponent(`${href}?like=1`)}`;
  const date = resource.publishedAt ? new Date(resource.publishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Free resource";

  const share = async () => {
    const url = new URL(href, window.location.origin).toString();
    if (navigator.share) await navigator.share({ title: resource.title, url }).catch(() => undefined);
    else if (navigator.clipboard) await navigator.clipboard.writeText(url).catch(() => undefined);
  };

  const detailsAction = resource.resourceType === "VIDEO" ? <PlayCircle size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />;
  return (
    <article className={styles.card}>
      <DoubleTapLike label={resource.title} liked={Boolean(resource.liked)} targetId={`resource-${resource.id}`}><Link href={href} className={styles.imageLink} aria-label={`Open ${resource.title}`}>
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
          <span><Eye size={14} />{resource.viewCount}</span>
          {resource.isDownloadable && <span><ArrowDownToLine size={14} />{resource.downloadCount}</span>}
        </div>
        <div className={styles.bottom}><time>{date}</time><div className={styles.actions}>
          <LikeButton endpoint={`/api/student/free-resources/${resource.id}/like`} targetId={`resource-${resource.id}`} initialLiked={Boolean(resource.liked)} initialCount={resource.likeCount} label={resource.title} loginHref={signIn} onChange={(liked) => { if (!liked) onUnlike?.(); }} className={styles.iconButton} />
          <button type="button" className={styles.iconButton} onClick={share} aria-label={`Share ${resource.title}`}><Share2 size={17} /></button>
          {resource.isDownloadable && resource.resourceType !== "VIDEO" && <a className={styles.download} href={`/api/free-resources/${resource.id}/download`} aria-label={`Download ${resource.title}`}><ArrowDownToLine size={17} /></a>}
          <Link className={styles.view} href={href}>{detailsAction}<span>{resource.resourceType === "VIDEO" ? "Watch" : "View"}</span></Link>
        </div></div>
      </div>
    </article>
  );
}
