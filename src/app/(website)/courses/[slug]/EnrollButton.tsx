"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Wind } from "lucide-react";
import styles from "./courseDetail.module.css";

export default function EnrollButton({
  courseId,
  isEnrolled,
  courseSlug,
}: {
  courseId: string;
  isEnrolled: boolean;
  courseSlug: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const dashboardHref = `/dashboard/courses/${courseSlug}`;

  const handleEnroll = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });

      if (res.status === 401) {
        router.push(`/login?redirect=/courses/${courseSlug}`);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to start checkout.");
        setLoading(false);
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      } else {
        router.push(dashboardHref);
      }
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={isEnrolled ? () => router.push(dashboardHref) : handleEnroll}
        disabled={loading}
        aria-busy={loading}
        className={`btnPrimary ${styles.button}`}
      >
        {isEnrolled ? "Continue Learning" : loading ? "Processing..." : "Enroll Now"}
        {loading ? (
          <Loader2 size={18} className={styles.spinner} aria-hidden="true" />
        ) : (
          <ArrowRight size={18} aria-hidden="true" />
        )}
      </button>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

type NavLink = { id: string; label: string };

export function CourseNav({ links }: { links: NavLink[] }) {
  const [active, setActive] = useState(links[0]?.id ?? "");

  useEffect(() => {
    const sections = links
      .map(({ id }) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    // A section is "current" while it crosses the band near the top of the viewport.
    const observer = new IntersectionObserver(
      (entries) => {
        const inBand = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (inBand[0]) setActive(inBand[0].target.id);
      },
      { rootMargin: "-15% 0px -70% 0px" }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [links]);

  return (
    <nav className={styles.jumpNav} aria-label="On this page">
      <span className={styles.jumpTitle}>On this page</span>
      {links.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          className={active === id ? styles.jumpActive : undefined}
          aria-current={active === id ? "location" : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}

export function CourseFloating({ title, priceLabel }: { title: string; priceLabel: string }) {
  const [showBar, setShowBar] = useState(false);

  // Show the enroll bar once the enroll card has scrolled out of view above.
  useEffect(() => {
    const card = document.getElementById("enroll");
    if (!card) return;

    const observer = new IntersectionObserver(([entry]) => {
      setShowBar(!entry.isIntersecting && entry.boundingClientRect.bottom < 0);
    });
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Reading progress is drawn by CSS (scroll-driven animation). */}
      <div className={styles.progress} aria-hidden="true" />
      <div
        className={`${styles.stickyBar} ${showBar ? styles.stickyBarShown : ""}`}
        aria-hidden={!showBar}
      >
        <div className={styles.stickyInfo}>
          <span className={styles.stickyTitle}>{title}</span>
          <strong>{priceLabel}</strong>
        </div>
        <a
          href="#enroll"
          tabIndex={showBar ? 0 : -1}
          className={`btnPrimary ${styles.stickyButton}`}
        >
          Enroll
          <ArrowRight size={18} aria-hidden="true" />
        </a>
      </div>
    </>
  );
}

const BREATH_PHASES = ["Inhale", "Hold", "Exhale"] as const;

/** Tiny guided-breathing toggle: 4s inhale, 4s hold, 4s exhale. */
export function BreathingGuide() {
  const [active, setActive] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setStep((s) => (s + 1) % BREATH_PHASES.length), 4000);
    return () => clearInterval(timer);
  }, [active]);

  const toggle = () => {
    setStep(0);
    setActive((on) => !on);
  };

  const orbClass = active && step < 2 ? styles.breathOrbFull : styles.breathOrb;

  return (
    <button type="button" className={styles.breath} onClick={toggle} aria-pressed={active}>
      <span className={orbClass} aria-hidden="true" />
      <span aria-live="polite">{active ? BREATH_PHASES[step] : "Breathe with us"}</span>
      <Wind size={16} aria-hidden="true" />
    </button>
  );
}