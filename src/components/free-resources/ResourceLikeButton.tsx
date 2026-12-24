"use client";

import { useRef, useState } from "react";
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
  const lock = useRef(false);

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
    onChange?.(nextLiked, optimisticCount, false);

    try {
      const response = await fetch(`/api/student/free-resources/${encodeURIComponent(resourceId)}/like`, {
        method: nextLiked ? "POST" : "DELETE",
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error("Could not update saved resource.");
      const result = await response.json() as { liked: boolean; likeCount: number };
      setLiked(result.liked);
      setLikeCount(result.likeCount);
      onChange?.(result.liked, result.likeCount, true);
    } catch {
      setLiked(previousLiked);
      setLikeCount(previousCount);
      onChange?.(previousLiked, previousCount, false);
    } finally {
      lock.current = false;
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      className={`${styles.button} ${className ?? ""} ${liked ? styles.liked : ""}`}
      aria-label={`${liked ? "Unlike" : "Like"} ${title}`}
      aria-pressed={liked}
      aria-busy={pending}
      data-like-target={`resource-${resourceId}`}
      disabled={pending}
      onClick={() => void toggle()}
    >
      {pending ? <LoaderCircle className={styles.spinner} size={17} aria-hidden="true" /> : <Heart className={liked ? styles.heartPulse : ""} size={17} fill={liked ? "currentColor" : "none"} aria-hidden="true" />}
      <span>{likeCount}</span>
    </button>
  );
}
