"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import styles from "./blogDetail.module.css";

export default function LikeButton({ blogId, initialCount }: { blogId: string; initialCount: number }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(initialCount);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/blogs/${encodeURIComponent(blogId)}/like`)
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!active || !data) return;
        setLiked(Boolean(data.liked));
        setLikeCount(Number(data.likeCount) || 0);
      })
      .catch(() => undefined)
      .finally(() => active && setReady(true));
    return () => { active = false; };
  }, [blogId]);

  const toggleLike = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/blogs/${encodeURIComponent(blogId)}/like`, { method: liked ? "DELETE" : "POST" });
      if (!response.ok) return;
      const data = await response.json();
      setLiked(Boolean(data.liked));
      setLikeCount(Number(data.likeCount) || 0);
    } finally {
      setSaving(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggleLike}
      disabled={!ready || saving}
      aria-pressed={liked}
      aria-label={liked ? "Unlike this article" : "Like this article"}
      className={`${styles.likeBtn} ${liked ? styles.likeBtnActive : ""}`}
    >
      <Heart size={15} fill={liked ? "currentColor" : "none"} aria-hidden="true" />
      {liked ? "Liked" : "Like"}
      <span className={styles.likeCount}>{likeCount}</span>
    </button>
  );
}