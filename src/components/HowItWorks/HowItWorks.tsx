"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpenCheck, Sprout, Target, type LucideIcon } from "lucide-react";
import styles from "./HowItWorks.module.css";

type Step = {
  number: string;
  icon: LucideIcon;
  title: string;
  description: string;
};

const steps: Step[] = [
  {
    number: "01",
    icon: Target,
    title: "Discover Your Goals",
    description:
      "Reflect on where you want more calm, clarity, or intentional direction, whether that is less stress, sharper focus, or a clear vision for your life.",
  },
  {
    number: "02",
    icon: BookOpenCheck,
    title: "Choose Your Program",
    description:
      "Pick a self-paced online meditation course or book a 1-on-1 coaching session in your U.S. time zone.",
  },
  {
    number: "03",
    icon: Sprout,
    title: "Begin Your Transformation",
    description:
      "Follow gentle, structured practices at your own pace and track your progress in your personal dashboard.",
  },
];

const PETAL_ANGLES = [0, 60, 120, 180, 240, 300];

export default function HowItWorks() {
  const timelineRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  // Draw the path once, the first time the steps scroll into view.
  useEffect(() => {
    const el = timelineRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -10% 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      className={`section ${styles.section}`}
      aria-labelledby="how-it-works-heading"
    >
      <svg
        className={styles.art}
        viewBox="0 0 240 240"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="120" cy="120" r="116" />
        <circle cx="120" cy="120" r="84" />
        {PETAL_ANGLES.map((angle) => (
          <ellipse
            key={angle}
            cx="120"
            cy="66"
            rx="26"
            ry="46"
            transform={`rotate(${angle} 120 120)`}
          />
        ))}
      </svg>

      <div className="container">
        <div className="sectionHeader">
          <span className="sectionEyebrow">Simple Process</span>
          <h2 id="how-it-works-heading" className="sectionTitle">
            How to Start Your Meditation and Manifestation Practice
          </h2>
          <p className="sectionSubtitle">
            Starting a meaningful meditation or manifestation practice
            doesn&apos;t have to be complicated. Three simple steps take you
            from intention to a routine you can keep.
          </p>
        </div>

        <div
          ref={timelineRef}
          className={styles.timeline}
          data-visible={visible}
        >
          <ol className={styles.steps}>
            {steps.map(({ number, icon: Icon, title, description }) => (
              <li key={number} className={styles.step}>
                <span className={styles.node} aria-hidden="true">
                  <span className={styles.nodeNum}>{number}</span>
                </span>
                <div className={styles.card}>
                  <span className={styles.icon}>
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <h3 className={styles.title}>{title}</h3>
                  <p className={styles.desc}>{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}