"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ArrowLeft, BookOpen, Check, Clock3, ExternalLink, Heart, Share2, Sparkles, X } from "lucide-react";
import ResourceCard, { type ResourceCardData } from "@/components/free-resources/ResourceCard";
import styles from "./resource-detail.module.css";

export interface ResourceDetailData extends ResourceCardData {
  detailedDescription: string;
  author: string | null;
  benefits: string[];
  usageInstructions: string | null;
  videoUrl: string | null;
  videoSource: string | null;
  mimeType: string | null;
  canonicalUrl: string | null;
  metaDescription?: string | null;
}

interface CourseRecommendation { title: string; slug: string; subtitle: string | null; imageUrl: string }

export default function ResourceDetailClient({ resource, related, courseRecommendations, isAuthenticated, initialProgress = 0 }: { resource: ResourceDetailData; related: ResourceCardData[]; courseRecommendations: CourseRecommendation[]; isAuthenticated: boolean; initialProgress?: number }) {
  const [liked, setLiked] = useState(Boolean(resource.liked));
  const [likes, setLikes] = useState(resource.likeCount);
  const [message, setMessage] = useState("");
  const [showLogin, setShowLogin] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastProgressSent = useRef(0);
  const login = `/login?redirect=${encodeURIComponent(`/free-resources/${resource.slug}?like=1`)}`;
  const register = `/register?redirect=${encodeURIComponent(`/free-resources/${resource.slug}?like=1`)}`;

  useEffect(() => {
    void fetch(`/api/free-resources/${resource.id}/track-view`, { method: "POST" });
    if (new URLSearchParams(window.location.search).get("like") === "1" && isAuthenticated && !resource.liked) {
      void fetch(`/api/student/free-resources/${resource.id}/like`, { method: "POST" }).then(async (response) => {
        if (response.ok) {
          const result = await response.json() as { likeCount: number; liked: boolean };
          setLikes(result.likeCount); setLiked(result.liked); setMessage("Added to your liked resources.");
        }
      }).finally(() => window.history.replaceState({}, "", window.location.pathname));
    }
  }, [resource.id, resource.liked, resource.slug, isAuthenticated]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !initialProgress) return;
    const resume = () => { video.currentTime = Math.min(initialProgress, video.duration || initialProgress); };
    video.addEventListener("loadedmetadata", resume, { once: true });
    return () => video.removeEventListener("loadedmetadata", resume);
  }, [initialProgress]);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) await navigator.share({ title: resource.title, text: resource.shortDescription, url }).catch(() => undefined);
    else if (navigator.clipboard) { await navigator.clipboard.writeText(url).catch(() => undefined); setMessage("Link copied."); }
  };

  const like = async () => {
    const response = await fetch(`/api/student/free-resources/${resource.id}/like`, { method: liked ? "DELETE" : "POST" });
    if (response.status === 401) { setShowLogin(true); return; }
    if (!response.ok) { setMessage("We could not update your saved resources. Please try again."); return; }
    const result = await response.json() as { likeCount: number; liked: boolean };
    setLikes(result.likeCount); setLiked(result.liked); setMessage(result.liked ? "Added to your liked resources." : "Removed from your liked resources.");
  };

  const updateProgress = (video: HTMLVideoElement, force = false) => {
    if (!isAuthenticated || !Number.isFinite(video.duration) || !video.duration) return;
    if (!force && Math.floor(video.currentTime) - lastProgressSent.current < 10) return;
    lastProgressSent.current = Math.floor(video.currentTime);
    void fetch(`/api/student/free-resources/${resource.id}/progress`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ progressSeconds: Math.floor(video.currentTime), durationSeconds: Math.floor(video.duration) }) });
  };

  return <div className={styles.page}>
    <div className={styles.container}>
      <Link href="/free-resources" className={styles.back}><ArrowLeft size={17} /> Free Resources</Link>
      <article className={styles.article}>
        <header className={styles.header}>
          <div className={styles.pills}><Link href={`/free-resources?category=${encodeURIComponent(resource.category.slug)}`}>{resource.category.name}</Link><span>{resource.resourceType}</span><span className={styles.free}>Free</span></div>
          <h1>{resource.title}</h1>
          <p className={styles.summary}>{resource.shortDescription}</p>
          <div className={styles.byline}><span>{resource.author ? `By ${resource.author}` : "SamaChitta Free Library"}</span><span>{resource.publishedAt ? new Date(resource.publishedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "Free resource"}</span><span>{resource.viewCount} views</span></div>
        </header>
        {resource.thumbnailUrl && <div className={styles.thumbnail}><Image src={resource.thumbnailUrl} alt={resource.imageAltText || resource.title} fill priority sizes="(max-width: 760px) 100vw, 1100px" /></div>}
        <section className={styles.viewer} aria-label={resource.resourceType === "VIDEO" ? "Video player" : "PDF viewer"}>
          {resource.resourceType === "VIDEO" ? resource.videoSource === "YOUTUBE" && resource.videoUrl ? <div className={styles.videoFrame}><iframe src={resource.videoUrl} title={resource.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div> : <video ref={videoRef} className={styles.video} controls preload="metadata" playsInline onTimeUpdate={(event) => updateProgress(event.currentTarget)} onPause={(event) => updateProgress(event.currentTarget, true)} onEnded={(event) => updateProgress(event.currentTarget, true)}><source src={`/api/free-resources/${resource.id}/stream`} type={resource.mimeType || "video/mp4"} />Your browser does not support video playback.</video> : <iframe className={styles.pdf} src={`/api/free-resources/${resource.id}/view#toolbar=1&navpanes=1&zoom=page-width`} title={`Preview ${resource.title}`} />}
        </section>
        <div className={styles.actionBar}><div className={styles.primaryActions}>{resource.isDownloadable && resource.resourceType !== "VIDEO" && <a className={styles.download} href={`/api/free-resources/${resource.id}/download`}><ArrowDownToLine size={17} /> Download free file</a>}<button type="button" className={styles.actionButton} onClick={() => void like()}><Heart size={18} fill={liked ? "currentColor" : "none"} /> {liked ? "Liked" : "Like"} <span>{likes}</span></button><button type="button" className={styles.actionButton} onClick={() => void share()}><Share2 size={18} /> Share</button></div><div className={styles.facts}>{resource.pageCount ? <span><BookOpen size={15} />{resource.pageCount} pages</span> : null}{resource.durationSeconds ? <span><Clock3 size={15} />{Math.ceil(resource.durationSeconds / 60)} min</span> : null}</div></div>
        {message && <p className={styles.notice} role="status">{message}<Check size={16} /></p>}
        <div className={styles.contentGrid}>
          <div className={styles.prose}><section><h2>About this resource</h2>{resource.detailedDescription.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</section>
            {resource.benefits.length > 0 && <section><h2>What you’ll find inside</h2><ul>{resource.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}</ul></section>}
            {resource.usageInstructions && <section><h2>How to use this resource</h2><p>{resource.usageInstructions}</p></section>}
          </div>
          <aside className={styles.sidebar}><span className={styles.sideIcon}><Sparkles size={22} /></span><h2>A small step for your practice</h2><p>Use this free learning resource at a pace that feels supportive. It is educational wellness content and not a substitute for professional care.</p><Link href="/courses">Explore SamaChitta courses <ExternalLink size={15} /></Link></aside>
        </div>
      </article>
      {courseRecommendations.length > 0 && <section className={styles.recommendations}><div><span className={styles.kicker}>Continue learning</span><h2>Related online courses</h2></div><div className={styles.courseGrid}>{courseRecommendations.map((course) => <Link key={course.slug} href={`/courses/${encodeURIComponent(course.slug)}`} className={styles.courseCard}><span>{course.title}</span><span>{course.subtitle || "Explore course details"}</span></Link>)}</div></section>}
      {related.length > 0 && <section className={styles.related}><div><span className={styles.kicker}>Explore more</span><h2>Related free resources</h2></div><div className={styles.relatedGrid}>{related.map((item) => <ResourceCard key={item.id} resource={item} />)}</div></section>}
    </div>
    {showLogin && <div className={styles.modalBackdrop} role="presentation" onClick={() => setShowLogin(false)}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="login-title" onClick={(event) => event.stopPropagation()}><button type="button" className={styles.close} onClick={() => setShowLogin(false)} aria-label="Close"><X size={20} /></button><span className={styles.sideIcon}><Heart size={23} /></span><h2 id="login-title">Save this resource</h2><p>Sign in or create a free account to keep your liked resources available across your devices.</p><Link className={styles.download} href={login}>Log in</Link><Link className={styles.secondaryLink} href={register}>Create account</Link></section></div>}
  </div>;
}
