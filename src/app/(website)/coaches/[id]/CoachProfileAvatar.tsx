"use client";

import { useState } from "react";
import styles from "./CoachProfile.module.css";

export default function CoachProfileAvatar({ imageUrl, name }: { imageUrl: string | null; name: string }) {
  const [imageFailed, setImageFailed] = useState(false);
  if (!imageUrl || imageFailed) {
    return <div className={styles.avatarFallback}>{name.charAt(0).toUpperCase()}</div>;
  }

  return <img src={imageUrl} alt={name} className={styles.avatar} onError={() => setImageFailed(true)} />;
}