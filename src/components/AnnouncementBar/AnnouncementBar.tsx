"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import styles from "./AnnouncementBar.module.css";

const SLIDES = [
  {
    message: "Begin Your Transformation — Explore Our Guided Programs",
    href: "/courses",
  },
  {
    message: "New 6-Week Live Cohort: Manifestation Mastery (24 Live Classes)",
    href: "/courses?category=manifestation-abundance",
  },
  {
    message: "Free Mini-Course: Breathwork for Calm & Focus",
    href: "/courses?category=breathwork-calm-focus",
  },
  {
    message: "1-on-1 Meditation & Manifestation Coaching Available Across the World",
    href: "/book-session",
  },
];

export default function AnnouncementBar() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused]);

  const prev = () =>
    setIndex((i) => (i === 0 ? SLIDES.length - 1 : i - 1));
  const next = () => setIndex((i) => (i + 1) % SLIDES.length);

  const current = SLIDES[index];

  return (
    <div className={styles.bar} role="region" aria-label="Announcements">
      <div className={`container ${styles.inner}`}>
        <button
          type="button"
          onClick={prev}
          className={styles.arrowBtn}
          aria-label="Previous announcement"
        >
          <ChevronLeft size={16} />
        </button>

        <Link href={current.href} className={styles.centerLink}>
          <Sparkles size={15} className={styles.icon} aria-hidden="true" />
          <span>{current.message}</span>
        </Link>

        <div className={styles.rightControls}>
          <button
            type="button"
            onClick={next}
            className={styles.arrowBtn}
            aria-label="Next announcement"
          >
            <ChevronRight size={16} />
          </button>
          {/* <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className={styles.pauseBtn}
            aria-label={paused ? "Play announcements" : "Pause announcements"}
          >
            {paused ? <Play size={13} /> : <Pause size={13} />}
          </button> */}
        </div>
      </div>

      {/* <div className={styles.progressTrack} aria-hidden="true">
        <div
          key={`${index}-${paused}`}
          className={paused ? styles.progressPaused : styles.progressFill}
        />
      </div> */}
    </div>
  );
}
