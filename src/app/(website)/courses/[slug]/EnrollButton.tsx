"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Wind } from "lucide-react";
import CourseCheckoutLink from "@/components/courses/CourseCheckoutLink";
import styles from "./courseDetail.module.css";

export default function EnrollButton({
  isEnrolled,
  courseSlug,
}: {
  isEnrolled: boolean;
  courseSlug: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleEnroll = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/checkout/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseSlug }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to prepare checkout.");
      router.push("/checkout");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to prepare checkout.");
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={isEnrolled ? () => router.push(`/dashboard/courses/${courseSlug}`) : handleEnroll}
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

/** "On this page" links that highlight the section currently near the top. */
export function CourseNav({ links }: { links: NavLink[] }) {
  const [active, setActive] = useState(links[0]?.id ?? "");

  useEffect(() => {
    const sections = links
      .map(({ id }) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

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

/** Reading progress line (pure CSS) and a mobile enroll bar that appears after the enroll card scrolls away. */
export function CourseFloating({
  title,
  priceLabel,
  courseSlug,
}: {
  title: string;
  priceLabel: string;
  courseSlug: string;
}) {
  const [showBar, setShowBar] = useState(false);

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
      <div className={styles.progress} aria-hidden="true" />
      <div
        className={`${styles.stickyBar} ${showBar ? styles.stickyBarShown : ""}`}
        aria-hidden={!showBar}
      >
        <div className={styles.stickyInfo}>
          <span className={styles.stickyTitle}>{title}</span>
          <strong>{priceLabel}</strong>
        </div>
        <CourseCheckoutLink
          courseSlug={courseSlug}
          tabIndex={showBar ? 0 : -1}
          className={`btnPrimary ${styles.stickyButton}`}
        >
          Enroll
          <ArrowRight size={18} aria-hidden="true" />
        </CourseCheckoutLink>
      </div>
    </>
  );
}

const BREATH_PHASES = ["Inhale", "Hold", "Exhale"] as const;

/**
 * Guided breathing: 4s inhale, 4s hold, 4s exhale.
 * While it is on, the hero sun swells and settles in the same rhythm (see `.hero:has(...)` in the CSS).
 */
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

  const full = active && step < 2;

  return (
    <button type="button" className={styles.breath} onClick={toggle} aria-pressed={active}>
      <span className={`${styles.breathOrb} ${full ? styles.breathOrbFull : ""}`} aria-hidden="true" />
      <span aria-live="polite">{active ? BREATH_PHASES[step] : "Breathe with the sun"}</span>
      <Wind size={16} aria-hidden="true" />
    </button>
  );
}