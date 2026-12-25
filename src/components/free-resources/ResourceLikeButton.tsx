"use client";

import { useEffect, useRef, useState } from "react";
import { Heart, LoaderCircle } from "lucide-react";
import styles from "./ResourceLikeButton.module.css";

export default function ResourceLikeButton({
  resourceId,
  title,
  initialLiked,
  initialCount,
  className,
  onChange,
}: {
  resourceId: string;
  title: string;
  initialLiked: boolean;
  initialCount: number;
  className?: string;
  onChange?: (liked: boolean, likeCount: number, confirmed: boolean) => void;
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialCount);
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState("");
  const lock = useRef(false);
  const burstTimer = useRef<number | null>(null);

  useEffect(() => {
    const handleLike = (event: Event) => {
      const detail = (event as CustomEvent<{ resourceId: string; liked: boolean; likeCount: number }>).detail;
      if (detail?.resourceId !== resourceId) return;
      setLiked(detail.liked);
      setLikeCount(detail.likeCount);
    };
    const handleStats = (event: Event) => {
      const detail = (event as CustomEvent<{ id: string; likeCount: number; liked?: boolean }>).detail;
      if (detail?.id === resourceId) {
        setLikeCount(detail.likeCount);
        if (typeof detail.liked === "boolean") setLiked(detail.liked);
      }
    };
    window.addEventListener("free-resource-like", handleLike);
    window.addEventListener("free-resource-stats", handleStats);
    return () => {
      window.removeEventListener("free-resource-like", handleLike);
      window.removeEventListener("free-resource-stats", handleStats);
      if (burstTimer.current !== null) window.clearTimeout(burstTimer.current);
    };
  }, [resourceId]);

  const broadcastLike = (nextLiked: boolean, count: number) => {
    window.dispatchEvent(new CustomEvent("free-resource-like", {
      detail: { resourceId, liked: nextLiked, likeCount: count },
    }));
  };

  const toggle = async () => {
    if (lock.current) return;
    lock.current = true;
    setPending(true);

    const previousLiked = liked;
    const previousCount = likeCount;
    const nextLiked = !previousLiked;
    const optimisticCount = Math.max(0, previousCount + (nextLiked ? 1 : -1));
    setLiked(nextLiked);
    setLikeCount(optimisticCount);
    broadcastLike(nextLiked, optimisticCount);
    if (nextLiked) {
      if (burstTimer.current !== null) window.clearTimeout(burstTimer.current);
      burstTimer.current = window.setTimeout(() => setBurst(false), 420);
      setBurst(true);
    }
    onChange?.(nextLiked, optimisticCount, false);
    setActionError("");

    try {
      const response = await fetch(`/api/student/free-resources/${encodeURIComponent(resourceId)}/like`, {
        method: nextLiked ? "POST" : "DELETE",
        credentials: "same-origin",
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(result?.error || "Could not update your saved resource.");
      }
      const result = await response.json() as { liked: boolean; likeCount: number };
      setLiked(result.liked);
      setLikeCount(result.likeCount);
      broadcastLike(result.liked, result.likeCount);
      onChange?.(result.liked, result.likeCount, true);
    } catch (error) {
      setLiked(previousLiked);
      setLikeCount(previousCount);
      broadcastLike(previousLiked, previousCount);
      onChange?.(previousLiked, previousCount, false);
      setActionError(error instanceof Error ? error.message : "Could not update your saved resource. Please try again.");
    } finally {
      lock.current = false;
      setPending(false);
    }
  };

  const [burst, setBurst] = useState(false);

  return (
    <span className={styles.wrap}>
      <button
        type="button"
        className={`${styles.button} ${className ?? ""} ${liked ? styles.liked : ""} ${burst ? styles.burst : ""}`}
        aria-label={`${liked ? "Unlike" : "Like"} ${title}`}
        aria-pressed={liked}
        aria-busy={pending}
        aria-describedby={actionError ? `like-error-${resourceId}` : undefined}
        data-like-target={`resource-${resourceId}`}
        disabled={pending}
        onClick={() => void toggle()}
      >
        {pending ? <LoaderCircle className={styles.spinner} size={17} aria-hidden="true" /> : <Heart className={liked ? styles.heartPulse : ""} size={17} fill={liked ? "currentColor" : "none"} aria-hidden="true" />}
        <span>{likeCount}</span>
      </button>
      {actionError && <span className={styles.error} id={`like-error-${resourceId}`} role="alert">{actionError}</span>}
    </span>
  );
}
