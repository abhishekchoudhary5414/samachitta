"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, CircleCheck, Sprout, Target, type LucideIcon } from "lucide-react";
import styles from "./HowItWorks.module.css";

type Step = {
  number: string;
  icon: LucideIcon;
  Art: ComponentType;
  title: string;
  description: string;
  points: readonly string[];
};

function ArtFrame({ children }: { children: ReactNode }) {
  return (
    <svg className={styles.art} viewBox="0 0 80 80" aria-hidden="true" focusable="false">
      <circle className={styles.artBg} cx="40" cy="40" r="38" />
      {children}
    </svg>
  );
}

const Soil = () => <path className={styles.soil} d="M16 60Q40 50 64 60Q60 70 40 74Q20 70 16 60Z" />;

function Seed() {
  return (
    <ArtFrame>
      <circle className={styles.glow} cx="40" cy="46" r="16" />
      <Soil />
      <ellipse className={styles.seed} cx="40" cy="57" rx="5" ry="3.5" />
      <circle className={styles.spark} cx="26" cy="30" r="1.8" />
      <circle className={styles.spark} style={{ animationDelay: "-1.2s" }} cx="56" cy="26" r="1.8" />
    </ArtFrame>
  );
}

function Plant() {
  return (
    <ArtFrame>
      <Soil />
      <g className={styles.plant}>
        <path className={styles.stem} d="M40 62V40" />
        <path className={styles.leafA} d="M40 50C31 50 27 43 29 37C37 37 40 43 40 50Z" />
        <path className={styles.leafB} d="M40 45C49 45 53 38 51 32C43 32 40 38 40 45Z" />
      </g>
    </ArtFrame>
  );
}

function Bloom() {
  return (
    <ArtFrame>
      <ellipse className={styles.pond} cx="40" cy="62" rx="22" ry="7" />
      <ellipse className={styles.pondDeep} cx="40" cy="64" rx="14" ry="3.5" />
      <g className={styles.bloom}>
        {[-55, 55, -28, 28, 0].map((a) => (
          <path
            key={a}
            className={styles.petal}
            transform={`rotate(${a} 40 60)`}
            d="M40 60C34 52 34 42 40 32C46 42 46 52 40 60Z"
          />
        ))}
      </g>
    </ArtFrame>
  );
}

const steps: readonly Step[] = [
  {
    number: "01",
    icon: Target,
    Art: Seed,
    title: "Discover Your Goals",
    description:
      "Reflect on where you want more calm, clarity, or intentional direction, whether that is less stress, sharper focus, or a clear vision for your life.",
    points: ["Name what you want more of", "Spot what gets in the way", "Set one clear intention"],
  },
  {
    number: "02",
    icon: BookOpenCheck,
    Art: Plant,
    title: "Choose Your Program",
    description:
      "Pick a self-paced online meditation course or book a 1-on-1 coaching session in your U.S. time zone.",
    points: ["Self-paced online courses", "1-on-1 coaching sessions", "Beginner-friendly options"],
  },
  {
    number: "03",
    icon: Sprout,
    Art: Bloom,
    title: "Begin Your Transformation",
    description:
      "Follow gentle, structured practices at your own pace and track your progress in your personal dashboard.",
    points: ["Guided audio and video lessons", "Simple daily practices", "Progress in your dashboard"],
  },
];

// Wave through the three node centers (x = 1/6, 3/6 and 5/6 of the width).
const PATH = "M166.7 60C250 0 416 0 500 60S750 120 833.3 60";
const PETAL_ANGLES = [0, 60, 120, 180, 240, 300];

export default function HowItWorks() {
  const timelineRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"armed" | "visible">("armed");

  // Draw the path once, the first time the steps scroll into view.
  useEffect(() => {
    const el = timelineRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("visible");
          observer.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -10% 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section className={`section ${styles.section}`} aria-labelledby="how-it-works-heading">
      <svg className={styles.mandala} viewBox="0 0 240 240" aria-hidden="true" focusable="false">
        <circle cx="120" cy="120" r="116" />
        <circle cx="120" cy="120" r="84" />
        {PETAL_ANGLES.map((angle) => (
          <ellipse key={angle} cx="120" cy="66" rx="26" ry="46" transform={`rotate(${angle} 120 120)`} />
        ))}
      </svg>

      <div className="container">
        <div className="sectionHeader">
          <span className="sectionEyebrow">Simple Process</span>
          <h2 id="how-it-works-heading" className="sectionTitle">
            How to Start Your Meditation and Manifestation Practice
          </h2>
          <p className="sectionSubtitle">
            Starting a meaningful meditation or manifestation practice doesn&apos;t have to be
            complicated. Three simple steps take you from intention to a routine you can keep.
          </p>
        </div>

        <div ref={timelineRef} className={styles.timeline} data-state={state}>
          <svg className={styles.track} viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path className={styles.trackBase} d={PATH} />
            <path className={styles.trackFill} d={PATH} pathLength="100" />
            <circle className={styles.traveler} style={{ offsetPath: `path("${PATH}")` }} r="5" />
          </svg>

          <ol className={styles.steps}>
            {steps.map(({ number, icon: Icon, Art, title, description, points }, i) => (
              <li key={number} className={styles.step} style={{ "--i": i } as CSSProperties}>
                <span className={styles.node} aria-hidden="true">{number}</span>
                <div className={styles.card}>
                  <div className={styles.cardTop}>
                    <span className={styles.icon}>
                      <Icon size={22} aria-hidden="true" />
                    </span>
                    <Art />
                  </div>
                  <h3 className={styles.title}>{title}</h3>
                  <p className={styles.desc}>{description}</p>
                  <ul className={styles.points}>
                    {points.map((point) => (
                      <li key={point}>
                        <CircleCheck size={16} aria-hidden="true" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className={styles.cta}>
          <Link href="/courses" className="btnPrimary">
            Explore Courses
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link href="/book-session" className="btnSecondary">
            Book a 1-on-1 Session
          </Link>
        </div>
      </div>
    </section>
  );
}