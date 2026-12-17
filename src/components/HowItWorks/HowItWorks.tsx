"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, CircleCheck, Sprout, Target, type LucideIcon } from "lucide-react";
import styles from "./HowItWorks.module.css";

type Step = {
  number: string;
  icon: LucideIcon;
  title: string;
  description: string;
  points: readonly string[];
};

const steps: readonly Step[] = [
  {
    number: "01",
    icon: Target,
    title: "Discover Your Goals",
    description:
      "Reflect on where you want more calm, clarity, or intentional direction, whether that is less stress, sharper focus, or a clear vision for your life.",
    points: ["Name what you want more of", "Spot what gets in the way", "Set one clear intention"],
  },
  {
    number: "02",
    icon: BookOpenCheck,
    title: "Choose Your Program",
    description:
      "Pick a self-paced online meditation course or book a 1-on-1 coaching session in your U.S. time zone.",
    points: ["Self-paced online courses", "1-on-1 coaching sessions", "Beginner-friendly options"],
  },
  {
    number: "03",
    icon: Sprout,
    title: "Begin Your Transformation",
    description:
      "Follow gentle, structured practices at your own pace and track your progress in your personal dashboard.",
    points: ["Guided audio and video lessons", "Simple daily practices", "Progress in your dashboard"],
  },
];

/* ---------- Scene data ---------- */
const RAYS = Array.from({ length: 16 }, (_, i) => i * 22.5);
const CLOUDS = [
  { x: 260, y: 90, s: 1 },
  { x: 640, y: 40, s: 0.7 },
  { x: 980, y: 170, s: 0.85 },
] as const;
const BIRDS = [
  { x: 120, y: 150 },
  { x: 190, y: 185 },
  { x: 60, y: 210 },
] as const;
const LEAF_X = [300, 520, 900, 1160] as const;
const FAR_PINES = [
  { x: 290, y: 150, s: 0.6 },
  { x: 345, y: 156, s: 0.48 },
  { x: 1150, y: 150, s: 0.6 },
  { x: 1215, y: 144, s: 0.48 },
] as const;
const SHORE_PINES = [
  { x: 55, y: 272, s: 1.35 },
  { x: 140, y: 266, s: 1 },
  { x: 1385, y: 270, s: 1.35 },
  { x: 1300, y: 264, s: 1 },
] as const;
const LOTUSES = [
  { x: 520, y: 304, s: 1.15 },
  { x: 925, y: 312, s: 1 },
  { x: 350, y: 334, s: 0.7 },
  { x: 1090, y: 338, s: 0.7 },
] as const;
const PETALS = [-62, -32, 0, 32, 62] as const;

function Pine({ x, y, s, className }: { x: number; y: number; s: number; className: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect className={styles.trunk} x="-3" y="-16" width="6" height="30" />
      <path className={className} d="M0 -88L22 -48H11L30 -14H-30L-11 -48H-22Z" />
    </g>
  );
}

/** Background: sunrise, drifting clouds, birds and falling leaves. */
function SkyScene() {
  return (
    <svg className={styles.sky} viewBox="0 0 1440 640" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <circle className={styles.sunGlow} cx="720" cy="150" r="170" />
      <g className={styles.rays}>
        {RAYS.map((a) => (
          <line key={a} className={styles.ray} x1="720" y1="22" x2="720" y2="-8" transform={`rotate(${a} 720 150)`} />
        ))}
      </g>
      <circle className={styles.sunCore} cx="720" cy="150" r="54" />

      <g className={styles.clouds}>
        {CLOUDS.map(({ x, y, s }) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <g className={styles.cloud}>
              <path className={styles.cloudBody} d="M0 44Q-2 22 22 22Q28 0 54 6Q74 -8 92 12Q122 8 124 44Z" />
              <path className={styles.cloudShade} d="M10 44H122Q120 34 108 33Q60 46 10 44Z" />
            </g>
          </g>
        ))}
      </g>

      <g className={styles.birds}>
        {BIRDS.map(({ x, y }) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <path className={styles.bird} d="M0 0Q9 -9 18 0Q27 -9 36 0" />
          </g>
        ))}
      </g>

      <g className={styles.leaves}>
        {LEAF_X.map((x) => (
          <g key={x} transform={`translate(${x} 60)`}>
            <path className={styles.leaf} d="M0 0C10 -10 24 -4 26 12C12 16 2 12 0 0Z" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Bottom: hills, pines, a still lake and a meditating figure. The lotuses bloom with each step. */
function LakeScene() {
  return (
    <svg className={styles.lake} viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path className={styles.hillFar} d="M0 170Q180 90 380 150T760 130T1120 140T1440 110V360H0Z" />
      {FAR_PINES.map((p) => (
        <Pine key={p.x} {...p} className={styles.pineFar} />
      ))}
      <path className={styles.hillMid} d="M0 220Q240 150 520 205T1000 190T1440 175V360H0Z" />

      <path className={styles.water} d="M0 236Q360 226 720 236T1440 234V360H0Z" />
      <path className={styles.waterDeep} d="M0 292Q360 282 720 292T1440 290V360H0Z" />
      <g className={styles.shimmer}>
        <path d="M560 254H640" />
        <path d="M790 268H890" />
        <path d="M600 282H700" />
      </g>
      <g className={styles.ripples}>
        <ellipse cx="720" cy="338" rx="100" ry="12" />
        <ellipse cx="720" cy="338" rx="100" ry="12" />
        <ellipse cx="720" cy="338" rx="100" ry="12" />
      </g>

      <circle className={styles.aura} cx="720" cy="248" r="74" />
      <circle className={styles.auraRing} cx="720" cy="248" r="96" />
      <path className={styles.rock} d="M640 332Q650 292 700 286H744Q792 292 806 332Q760 344 720 344T640 332Z" />
      <path className={styles.rockShade} d="M650 328Q720 340 796 328Q790 340 720 344T650 328Z" />
      <g className={styles.figure}>
        <path className={styles.legs} d="M668 290Q690 270 720 270Q750 270 772 290Q748 300 720 300Q692 300 668 290Z" />
        <path className={styles.torso} d="M698 278Q698 240 720 234Q742 240 742 278Q720 286 698 278Z" />
        <path className={styles.arm} d="M702 248Q688 266 692 282" />
        <path className={styles.arm} d="M738 248Q752 266 748 282" />
        <circle className={styles.skin} cx="692" cy="283" r="4" />
        <circle className={styles.skin} cx="748" cy="283" r="4" />
        <circle className={styles.skin} cx="720" cy="220" r="14" />
      </g>

      {LOTUSES.map(({ x, y, s }) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <ellipse className={styles.pad} cx="0" cy="3" rx="32" ry="7" />
          <g className={styles.petals}>
            {PETALS.map((a) => (
              <path key={a} className={styles.petal} transform={`rotate(${a})`} d="M0 0C-9 -10 -9 -26 0 -38C9 -26 9 -10 0 0Z" />
            ))}
          </g>
          <circle className={styles.lotusCore} cx="0" cy="-8" r="4" />
        </g>
      ))}

      <path className={styles.shore} d="M0 246Q130 236 210 268T340 360H0Z" />
      <path className={styles.shore} d="M1440 246Q1310 236 1230 268T1100 360H1440Z" />
      {SHORE_PINES.map((p) => (
        <Pine key={p.x} {...p} className={styles.pineNear} />
      ))}
    </svg>
  );
}

export default function HowItWorks() {
  const timelineRef = useRef<HTMLOListElement>(null);
  const touched = useRef(false);
  const [active, setActive] = useState(0);

  const select = (index: number) => {
    touched.current = true;
    setActive(index);
  };

  // Walk through the steps once when the timeline first scrolls into view.
  useEffect(() => {
    const el = timelineRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let timer: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        let tick = 0;
        timer = window.setInterval(() => {
          tick += 1;
          if (touched.current || tick >= steps.length) {
            window.clearInterval(timer);
            return;
          }
          setActive(tick);
        }, 2200);
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, []);

  return (
    <section
      className={`section ${styles.section}`}
      aria-labelledby="how-it-works-heading"
      data-active={active}
    >
      <SkyScene />

      <div className={`container ${styles.content}`}>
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

        <div className={styles.timeline}>
          <div className={styles.track} aria-hidden="true">
            <span className={styles.trackFill} />
          </div>

          <ol ref={timelineRef} className={styles.steps}>
            {steps.map(({ number, icon: Icon, title, description, points }, i) => (
              <li
                key={number}
                className={styles.step}
                data-state={i < active ? "done" : i === active ? "active" : "idle"}
                onMouseEnter={() => select(i)}
                onFocus={() => select(i)}
                onClick={() => select(i)}
              >
                <button
                  type="button"
                  className={styles.node}
                  aria-label={`Step ${number}: ${title}`}
                  aria-current={i === active ? "step" : undefined}
                >
                  {number}
                </button>
                <div className={styles.card}>
                  <span className={styles.icon}>
                    <Icon size={22} aria-hidden="true" />
                  </span>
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

      <LakeScene />
    </section>
  );
}