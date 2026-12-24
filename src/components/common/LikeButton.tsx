"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import styles from "./LikeButton.module.css";

export default function LikeButton({ endpoint, initialLiked, initialCount, label, loginHref, onUnauthorized, onChange, className, targetId, showLabel = false }: { endpoint: string; initialLiked: boolean; initialCount: number; label: string; loginHref?: string; onUnauthorized?: () => void; onChange?: (liked: boolean, count: number) => void; className?: string; targetId?: string; showLabel?: boolean }) {
  const [liked, setLiked] = useState(initialLiked); const [count, setCount] = useState(initialCount); const [busy, setBusy] = useState(false); const [burst, setBurst] = useState(false); const [notice, setNotice] = useState(""); const router = useRouter();
  useEffect(() => { const timer = window.setTimeout(() => { setLiked(initialLiked); setCount(initialCount); }, 0); return () => window.clearTimeout(timer); }, [initialLiked, initialCount]);
  const toggle = async () => {
    if (busy) return; const previousLiked = liked; const previousCount = count; const nextLiked = !previousLiked; const nextCount = Math.max(0, previousCount + (nextLiked ? 1 : -1));
    setLiked(nextLiked); setCount(nextCount); setBurst(nextLiked); setBusy(true); setNotice("");
    try { const response = await fetch(endpoint, { method: nextLiked ? "POST" : "DELETE" }); if (response.status === 401) { setLiked(previousLiked); setCount(previousCount); if (onUnauthorized) onUnauthorized(); else if (loginHref) router.push(loginHref); return; } if (!response.ok) throw new Error("Like could not be saved."); const result = await response.json() as { liked: boolean; likeCount: number }; setLiked(result.liked); setCount(result.likeCount); onChange?.(result.liked, result.likeCount); }
    catch { setLiked(previousLiked); setCount(previousCount); setNotice("Like could not be saved. Try again."); }
    finally { setBusy(false); window.setTimeout(() => setBurst(false), 700); }
  };
  return <span className={`${styles.wrap} ${className || ""}`}><button type="button" data-like-target={targetId} className={`${styles.button} ${liked ? styles.active : ""}`} onClick={() => void toggle()} disabled={busy} aria-pressed={liked} aria-label={`${liked ? "Unlike" : "Like"} ${label}`}><span className={`${styles.heart} ${burst ? styles.pop : ""}`}><Heart size={17} fill={liked ? "currentColor" : "none"} aria-hidden="true" /></span>{showLabel && <span className={styles.actionLabel}>{liked ? "Liked" : "Like"}</span>}<span className={styles.count} key={count}>{count}</span>{burst && <span className={styles.particles} aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <i key={index} />)}</span>}</button>{notice && <span role="alert" className={styles.notice}>{notice}</span>}</span>;
}
