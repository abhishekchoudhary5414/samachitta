"use client";

import { useEffect, useState } from "react";
import LikeButtonControl from "@/components/common/LikeButton";

export default function LikeButton({ blogId, initialCount, initialLiked = false, targetId }: { blogId: string; initialCount: number; initialLiked?: boolean; targetId?: string }) {
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialCount);

  useEffect(() => {
    let active = true;
    fetch(`/api/blogs/${encodeURIComponent(blogId)}/like`)
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!active || !data) return;
        setLiked(Boolean(data.liked));
        setLikeCount(Number(data.likeCount) || 0);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [blogId]);

  return (
    <LikeButtonControl endpoint={`/api/blogs/${encodeURIComponent(blogId)}/like`} targetId={targetId} initialLiked={liked} initialCount={likeCount} label="this article" showLabel />
  );
}