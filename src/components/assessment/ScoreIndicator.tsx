"use client";

import React, { useEffect, useState } from "react";
import styles from "./ScoreIndicator.module.css";

interface ScoreIndicatorProps {
  score: number;
  maxScore: number;
}

export default function ScoreIndicator({ score, maxScore }: ScoreIndicatorProps) {
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setAnimatedScore(score);
    });
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const ratio = maxScore > 0 ? Math.min(1, Math.max(0, animatedScore / maxScore)) : 0;
  const strokeDashoffset = circumference * (1 - ratio);

  return (
    <div
      className={styles.wrapper}
      role="img"
      aria-label={`Your score is ${score} out of ${maxScore}`}
    >
      <svg className={styles.svg} viewBox="0 0 160 160">
        <circle
          className={styles.track}
          cx="80"
          cy="80"
          r={radius}
          strokeWidth="12"
          fill="none"
        />
        <circle
          className={styles.progress}
          cx="80"
          cy="80"
          r={radius}
          strokeWidth="12"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>
      <div className={styles.centerText}>
        <span className={styles.scoreValue}>{score}</span>
        <span className={styles.scoreMax}>of {maxScore}</span>
      </div>
    </div>
  );
}
