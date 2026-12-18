"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import styles from "./blogDetail.module.css";

export default function ShareButton({ title }: { title: string }) {
  const [shared, setShared] = useState(false);

  const handleShare = async () => {
    const url = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
      }

      setShared(true);
      window.setTimeout(() => setShared(false), 2000);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className={styles.shareBtn}
      aria-label="Share this article"
    >
      {shared ? <Check size={15} aria-hidden="true" /> : <Share2 size={15} aria-hidden="true" />}
      {shared ? "Copied" : "Share"}
    </button>
  );
}
