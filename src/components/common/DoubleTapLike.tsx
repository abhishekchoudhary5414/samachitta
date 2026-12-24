"use client";

import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import styles from "./DoubleTapLike.module.css";

export default function DoubleTapLike({ children, liked, targetId, label }: { children: ReactNode; liked: boolean; targetId: string; label: string }) {
  const router = useRouter(); const lastTap = useRef(0); const [show, setShow] = useState(false); const timer = useRef<number | null>(null); const navigateTimer = useRef<number | null>(null);
  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    const anchor = (event.target as HTMLElement).closest("a"); const now = Date.now();
    if (now - lastTap.current < 320) {
      if (anchor) event.preventDefault();
      if (navigateTimer.current) window.clearTimeout(navigateTimer.current);
      if (!liked) {
        const likeButton = document.querySelector<HTMLButtonElement>(`[data-like-target="${targetId}"]`);
        if (likeButton?.getAttribute("aria-pressed") !== "true") likeButton?.click();
      }
      setShow(true); if (timer.current) window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setShow(false), 900); lastTap.current = 0; return;
    }
    if (anchor) { event.preventDefault(); const href = anchor.href; lastTap.current = now; if (navigateTimer.current) window.clearTimeout(navigateTimer.current); navigateTimer.current = window.setTimeout(() => router.push(href), 330); }
    else lastTap.current = now;
  };
  return <div className={styles.target} onClickCapture={onClickCapture} aria-label={`Double tap to like ${label}`}>{children}{show && <span className={styles.overlay} aria-hidden="true"><Heart className={styles.bigHeart} fill="currentColor" /><i /><i /><i /><i /></span>}</div>;
}
