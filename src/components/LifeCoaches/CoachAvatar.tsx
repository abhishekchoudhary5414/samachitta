"use client";

import { useState } from "react";
import Image from "next/image";
import styles from "./MeetLifeCoaches.module.css";

export default function CoachAvatar({ name, imageUrl }: { name: string; imageUrl: string | null }) {
  const [imageFailed, setImageFailed] = useState(false);
  if (!imageUrl || imageFailed) {
    return <span className={styles.avatarFallback} aria-hidden="true">{name.charAt(0).toUpperCase()}</span>;
  }

  return (
    <Image
      src={imageUrl}
      alt={name}
      width={88}
      height={88}
      unoptimized
      className={styles.avatar}
      onError={() => setImageFailed(true)}
    />
  );
}
