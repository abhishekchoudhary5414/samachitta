"use client";

import { useState } from "react";
import { Pause, Wind } from "lucide-react";
import styles from "./CoachProfile.module.css";

export default function CoachProfileAvatar({ imageUrl, name }: { imageUrl: string | null; name: string }) {
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">(imageUrl ? "loading" : "failed");
  const [breathing, setBreathing] = useState(false);
  const Icon = breathing ? Pause : Wind;

  // Covers images that finished (or failed) before React hydrated
  const checkImage = (img: HTMLImageElement | null) => {
    if (img?.complete) setStatus(img.naturalWidth ? "loaded" : "failed");
  };

  return (
    <div className={styles.avatarColumn}>
      <div className={`${styles.avatarRing} ${breathing ? styles.breathing : ""}`}>
        {imageUrl && status !== "failed" ? (
          <img
            ref={checkImage}
            src={imageUrl}
            alt={name}
            className={`${styles.avatar} ${status === "loading" ? styles.bone : ""}`}
            onLoad={() => setStatus("loaded")}
            onError={() => setStatus("failed")}
          />
        ) : (
          <div className={styles.avatar} role="img" aria-label={name}>{name.charAt(0).toUpperCase()}</div>
        )}
      </div>
      <button type="button" className={styles.breatheBtn} aria-pressed={breathing} onClick={() => setBreathing((v) => !v)}>
        <Icon size={16} aria-hidden="true" />
        {breathing ? "Stop breathing exercise" : "Take a mindful breath"}
      </button>
      {breathing && <p className={styles.cue} aria-hidden="true"><span>Breathe in</span><span>Breathe out</span></p>}
    </div>
  );
}