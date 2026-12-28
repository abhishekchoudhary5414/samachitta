"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Clock3,
  Download,
  Eye,
  FileText,
  Flower2,
  Heart,
  Leaf,
  PlayCircle,
  Share2,
  Tag,
  User,
  Wind,
} from "lucide-react";
import ResourceCard, {
  type ResourceCardData,
} from "@/components/free-resources/ResourceCard";
import ResourceLikeButton from "@/components/free-resources/ResourceLikeButton";
import ResourceDownloadButton from "@/components/free-resources/ResourceDownloadButton";
import DoubleTapLike from "@/components/common/DoubleTapLike";
import styles from "./resource-detail.module.css";

export interface ResourceDetailData extends ResourceCardData {
  subtitle: string | null;
  detailedDescription: string;
  author: string | null;
  tags: string[];
  benefits: string[];
  usageInstructions: string | null;
  videoUrl: string | null;
  videoSource: string | null;
  mimeType: string | null;
}

interface CourseRecommendation {
  title: string;
  slug: string;
  subtitle: string | null;
  imageUrl: string;
}

interface Props {
  resource: ResourceDetailData;
  related: ResourceCardData[];
  courseRecommendations: CourseRecommendation[];
  isAuthenticated: boolean;
  initialProgress?: number;
}

/* Resource page ------------------------------------------------------------ */
const noSubscribe = () => () => {};
const cx = (...names: Array<string | undefined | false>) =>
  names.filter(Boolean).join(" ");
const PROGRESS_STEP_SECONDS = 10;
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function PdfPreview({
  resource,
  onOpened,
}: {
  resource: ResourceDetailData;
  onOpened: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  // Mount the iframe on the client only, so its load event is never missed.
  const mounted = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  const block = (name: string, key?: number) => (
    <span key={key} className={`${styles.pdfSkeletonBlock} ${styles[name]}`} />
  );

  return (
    <div className={styles.pdfFrame} aria-busy={!loaded}>
      {!loaded && (
        <div className={styles.pdfSkeleton} role="status">
          <span className={styles.visuallyHidden}>Loading PDF preview</span>
          <div className={styles.pdfSkeletonPage} aria-hidden="true">
            {block("skeletonTitle")}
            {block("skeletonSubtitle")}
            {block("skeletonHeading")}
            {[0, 1, 2].map((i) => block("skeletonLine", i))}
            {block("skeletonLineShort")}
          </div>
        </div>
      )}
      {mounted && (
        <iframe
          className={styles.pdf}
          src={`/api/free-resources/${resource.id}/view#toolbar=1&navpanes=1&zoom=page-width`}
          title={`Preview ${resource.title}`}
          onLoad={() => {
            setLoaded(true);
            onOpened();
          }}
        />
      )}
    </div>
  );
}

function ResourceViewer({
  resource,
  videoRef,
  onProgress,
  onOpened,
}: {
  resource: ResourceDetailData;
  videoRef: RefObject<HTMLVideoElement | null>;
  onProgress: (video: HTMLVideoElement, force?: boolean) => void;
  onOpened: () => void;
}) {
  if (resource.resourceType !== "VIDEO")
    return <PdfPreview resource={resource} onOpened={onOpened} />;

  if (resource.videoSource === "YOUTUBE" && resource.videoUrl) {
    return (
      <div className={styles.videoFrame}>
        <iframe
          src={resource.videoUrl}
          title={resource.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          onLoad={onOpened}
        />
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      className={styles.video}
      controls
      preload="metadata"
      playsInline
      onPlay={onOpened}
      onTimeUpdate={(e) => onProgress(e.currentTarget)}
      onPause={(e) => onProgress(e.currentTarget, true)}
      onEnded={(e) => onProgress(e.currentTarget, true)}
    >
      <source
        src={`/api/free-resources/${resource.id}/stream`}
        type={resource.mimeType || "video/mp4"}
      />
      Your browser does not support video playback.
    </video>
  );
}

export default function ResourceDetailClient({
  resource,
  related,
  courseRecommendations,
  isAuthenticated,
  initialProgress = 0,
}: Props) {
  const [liked, setLiked] = useState(Boolean(resource.liked));
  const [likes, setLikes] = useState(resource.likeCount);
  const [views, setViews] = useState(resource.viewCount);
  const [downloads, setDownloads] = useState(resource.downloadCount);
  const [message, setMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastProgressSent = useRef(0);
  const viewReported = useRef(false);
  const counts = useRef({ downloadCount: downloads, likeCount: likes });

  useEffect(() => {
    counts.current = { downloadCount: downloads, likeCount: likes };
  }, [downloads, likes]);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(
      `/api/free-resources/stats?ids=${encodeURIComponent(resource.id)}`,
      {
        cache: "no-store",
        signal: controller.signal,
      },
    )
      .then((res) =>
        res.ok
          ? (res.json() as Promise<{
              resources: Array<{
                viewCount: number;
                downloadCount: number;
                likeCount: number;
                liked: boolean;
              }>;
            }>)
          : null,
      )
      .then((result) => {
        const latest = result?.resources[0];
        if (!latest) return;
        setViews(latest.viewCount);
        setDownloads(latest.downloadCount);
        setLikes(latest.likeCount);
        setLiked(latest.liked);
        window.dispatchEvent(
          new CustomEvent("free-resource-stats", {
            detail: { id: resource.id, ...latest },
          }),
        );
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          console.error("Could not refresh free resource statistics.", error);
      });
    return () => controller.abort();
  }, [resource.id]);

  const reportOpened = useCallback(() => {
    if (viewReported.current) return;
    viewReported.current = true;
    void fetch(`/api/free-resources/${resource.id}/track-view`, {
      method: "POST",
      credentials: "same-origin",
    })
      .then(async (res) => {
        if (!res.ok) {
          viewReported.current = false;
          return;
        }
        const { viewCount } = (await res.json()) as { viewCount?: number };
        if (typeof viewCount !== "number") return;
        setViews(viewCount);
        window.dispatchEvent(
          new CustomEvent("free-resource-stats", {
            detail: { id: resource.id, viewCount, ...counts.current },
          }),
        );
      })
      .catch(() => {
        viewReported.current = false;
      });
  }, [resource.id]);

  const updateLike = useCallback(
    (nextLiked: boolean, count: number, confirmed: boolean) => {
      setLiked(nextLiked);
      setLikes(count);
      if (confirmed)
        setMessage(
          nextLiked
            ? "Added to your liked resources."
            : "Removed from your liked resources.",
        );
    },
    [],
  );

  // Resume video where the student stopped.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !initialProgress) return;
    const resume = () => {
      video.currentTime = Math.min(
        initialProgress,
        video.duration || initialProgress,
      );
    };
    if (video.readyState >= 1) resume();
    else video.addEventListener("loadedmetadata", resume, { once: true });
    return () => video.removeEventListener("loadedmetadata", resume);
  }, [initialProgress]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [message]);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator
        .share({ title: resource.title, text: resource.shortDescription, url })
        .catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied.");
    } catch {
      setMessage("Could not copy the link.");
    }
  };

  const updateProgress = (video: HTMLVideoElement, force = false) => {
    if (!isAuthenticated || !Number.isFinite(video.duration) || !video.duration)
      return;
    const seconds = Math.floor(video.currentTime);
    if (
      !force &&
      Math.abs(seconds - lastProgressSent.current) < PROGRESS_STEP_SECONDS
    )
      return;
    lastProgressSent.current = seconds;
    void fetch(`/api/student/free-resources/${resource.id}/progress`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        progressSeconds: seconds,
        durationSeconds: Math.floor(video.duration),
      }),
    }).catch(() => undefined);
  };

  const isVideo = resource.resourceType === "VIDEO";
  const canView = Boolean(
    resource.hasFile ||
    (isVideo && resource.videoSource === "YOUTUBE" && resource.videoUrl),
  );
  const instructions = resource.usageInstructions?.trim();
  const tags = resource.tags.map((tag) => tag.trim()).filter(Boolean);
  const hasDetails = resource.benefits.length > 0 || Boolean(instructions);

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <Link href="/free-resources" className={styles.back}>
          <ArrowLeft size={17} /> Free Resources
        </Link>

        <article className={styles.article}>
          <header className={styles.header}>
            <div className={styles.pills}>
              <Link
                href={`/free-resources?category=${encodeURIComponent(resource.category.slug)}`}
              >
                <Leaf size={14} /> {resource.category.name}
              </Link>
              <span>
                {isVideo ? <PlayCircle size={14} /> : <FileText size={14} />}{" "}
                {isVideo ? "Video" : "PDF guide"}
              </span>
              <span className={styles.free}>Free</span>
            </div>
            <h1>{resource.title}</h1>
            {resource.subtitle && (
              <p className={styles.subtitle}>{resource.subtitle}</p>
            )}
            <p className={styles.summary}>{resource.shortDescription}</p>
            <div className={styles.byline}>
              <span>
                <User size={15} />{" "}
                {resource.author
                  ? `By ${resource.author}`
                  : "SamaChitta Free Library"}
              </span>
              <span>
                <CalendarDays size={15} />{" "}
                {resource.publishedAt
                  ? dateFormat.format(new Date(resource.publishedAt))
                  : "Free resource"}
              </span>
              <span>
                <Eye size={15} /> {views} views
              </span>
              <span>
                <Heart size={15} /> {likes} likes
              </span>
              {resource.isDownloadable && (
                <span>
                  <Download size={15} /> {downloads} downloads
                </span>
              )}
            </div>
            {tags.length > 0 && (
              <div className={styles.resourceTags} role="group" aria-label="Resource tags">
                <span className={styles.tagsLabel}>
                  <Tag size={14} aria-hidden="true" />
                  Tags
                </span>
                <ul className={styles.tagList}>
                  {tags.map((tag) => (
                    <li key={tag} className={styles.tag}>
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </header>

          <div className={styles.actionBar}>
            <div className={styles.primaryActions}>
              {canView && (
                <a className={styles.actionButton} href="#resource-viewer">
                  {isVideo ? <PlayCircle size={18} /> : <Eye size={18} />}
                  {isVideo ? "Watch video" : "Read guide"}
                </a>
              )}
              {resource.isDownloadable && !isVideo && resource.hasFile && (
                <ResourceDownloadButton
                  resourceId={resource.id}
                  title={resource.title}
                  className={styles.download}
                  onDownloaded={setDownloads}
                />
              )}
              <ResourceLikeButton
                resourceId={resource.id}
                initialLiked={liked}
                initialCount={likes}
                title={resource.title}
                onChange={updateLike}
                className={styles.actionButton}
              />
              <button
                type="button"
                className={styles.actionButton}
                onClick={() => void share()}
              >
                <Share2 size={18} /> Share
              </button>
            </div>
            <div className={styles.facts}>
              {resource.pageCount ? (
                <span>
                  <BookOpen size={15} />
                  {resource.pageCount} pages
                </span>
              ) : null}
              {resource.durationSeconds ? (
                <span>
                  <Clock3 size={15} />
                  {Math.ceil(resource.durationSeconds / 60)} min
                </span>
              ) : null}
            </div>
          </div>

          {message && (
            <p className={styles.notice} role="status">
              <Check size={16} />
              {message}
            </p>
          )}

          {resource.thumbnailUrl && (
            <DoubleTapLike
              label={resource.title}
              liked={liked}
              targetId={`resource-detail-${resource.id}`}
            >
              <div className={styles.thumbnail}>
                <Image
                  src={resource.thumbnailUrl}
                  alt={resource.imageAltText || resource.title}
                  fill
                  priority
                  sizes="(max-width: 760px) 100vw, 1100px"
                />
              </div>
            </DoubleTapLike>
          )}

          <section
            id="resource-viewer"
            className={styles.viewer}
            aria-label={isVideo ? "Video player" : "PDF viewer"}
          >
            {canView ? (
              <ResourceViewer
                key={resource.id}
                resource={resource}
                videoRef={videoRef}
                onProgress={updateProgress}
                onOpened={reportOpened}
              />
            ) : (
              <p role="status">
                The preview for this resource is temporarily unavailable.
              </p>
            )}
          </section>

          <div
            className={cx(
              styles.contentGrid,
              !hasDetails && styles.contentGridSolo,
            )}
          >
            {hasDetails && (
              <div className={styles.prose}>
                {resource.benefits.length > 0 && (
                  <section>
                    <h2>What you’ll find inside</h2>
                    <ul className={styles.benefits}>
                      {resource.benefits.map((benefit) => (
                        <li key={benefit}>
                          <Check />
                          {benefit}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {instructions && (
                  <section>
                    <h2>How to use this resource</h2>
                    <p>{instructions}</p>
                  </section>
                )}
              </div>
            )}
            <aside className={styles.sidebar}>
              <div className={styles.breath}>
                <span className={styles.orb}>
                  <Wind size={22} />
                </span>
                <span className={styles.breathText} aria-hidden="true">
                  <span className={styles.breathIn}>Breathe in</span>
                  <span className={styles.breathOut}>Breathe out</span>
                </span>
              </div>
              <h2>A small step for your practice</h2>
              <p>
                Use this free learning resource at a pace that feels supportive.
                It is educational wellness content and not a substitute for
                professional care.
              </p>
              <Link href="/courses">
                Explore SamaChitta courses <ArrowRight size={15} />
              </Link>
            </aside>
          </div>
        </article>

        {courseRecommendations.length > 0 && (
          <section className={styles.recommendations}>
            <div>
              <span className={styles.kicker}>Continue learning</span>
              <h2>Related online courses</h2>
            </div>
            <div className={styles.courseGrid}>
              {courseRecommendations.map((course) => (
                <Link
                  key={course.slug}
                  href={`/courses/${encodeURIComponent(course.slug)}`}
                  className={styles.courseCard}
                >
                  <Flower2 />
                  <span className={styles.courseTitle}>{course.title}</span>
                  <ArrowRight size={18} />
                  <span className={styles.courseSubtitle}>
                    {course.subtitle || "Explore course details"}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className={styles.related}>
            <div>
              <span className={styles.kicker}>Explore more</span>
              <h2>Related free resources</h2>
            </div>
            <div className={styles.relatedGrid}>
              {related.map((item) => (
                <ResourceCard key={item.id} resource={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
