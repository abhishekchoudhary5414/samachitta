"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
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

    // A section counts as "current" while it crosses the band near the top of the viewport.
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

export function CourseFloating({
  title,
  priceLabel,
}: {
  title: string;
  priceLabel: string;
}) {
  const progressRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      progressRef.current?.style.setProperty("--progress", String(progress));

      // Show the enroll bar once the enroll card has scrolled out of view above.
      const card = document.getElementById("enroll");
      setShowBar(card ? card.getBoundingClientRect().bottom < 0 : false);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <div ref={progressRef} className={styles.progress} aria-hidden="true" />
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