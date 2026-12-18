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

const BAMBOO = [
  { x: 60, h: 300, w: 12 },
  { x: 98, h: 350, w: 14 },
  { x: 140, h: 255, w: 10 },
  { x: 250, h: 190, w: 9 },
  { x: 1190, h: 200, w: 9 },
  { x: 1300, h: 265, w: 10 },
  { x: 1342, h: 345, w: 14 },
  { x: 1384, h: 295, w: 12 },
] as const;

const FIREFLIES = [
  { x: 380, y: 300 },
  { x: 520, y: 336 },
  { x: 640, y: 270 },
  { x: 860, y: 300 },
  { x: 1020, y: 282 },
] as const;

const LOTUSES = [
  { x: 720, y: 382, s: 1.6 },
  { x: 520, y: 374, s: 1.1 },
  { x: 930, y: 378, s: 1.2 },
  { x: 340, y: 398, s: 0.8 },
  { x: 1100, y: 400, s: 0.8 },
  { x: 620, y: 406, s: 0.6 },
] as const;

const PETALS = [-62, -32, 0, 32, 62] as const;
const PETALS_BACK = [-48, -16, 16, 48] as const;

const BASE = 430;

/** One bamboo stalk: segmented culm with node rings and a few leaf blades at the top. */
function Bamboo({ x, h, w }: { x: number; h: number; w: number }) {
  const top = BASE - h;
  const nodes = Array.from({ length: Math.floor(h / 48) }, (_, i) => BASE - 40 - i * 48);
  return (
    <g className={styles.sway}>
      <rect className={styles.culm} x={x - w / 2} y={top} width={w} height={h} rx={w / 2} />
      {nodes.map((y) => (
        <rect key={y} className={styles.node_ring} x={x - w / 2 - 2} y={y} width={w + 4} height="4" rx="2" />
      ))}
      <ellipse className={styles.blade} cx={x - 20} cy={top + 24} rx="24" ry="5" transform={`rotate(-28 ${x - 20} ${top + 24})`} />
      <ellipse className={styles.blade} cx={x + 20} cy={top + 40} rx="24" ry="5" transform={`rotate(24 ${x + 20} ${top + 40})`} />
      <ellipse className={styles.bladeDark} cx={x - 16} cy={top + 72} rx="20" ry="4.5" transform={`rotate(-18 ${x - 16} ${top + 72})`} />
      <ellipse className={styles.bladeDark} cx={x + 16} cy={top + 6} rx="20" ry="4.5" transform={`rotate(-34 ${x + 16} ${top + 6})`} />
    </g>
  );
}

function Lotus({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse className={styles.pad} cx="0" cy="3" rx="32" ry="7" />
      <g className={styles.petals}>
        {PETALS_BACK.map((a) => (
          <path key={a} className={styles.petalBack} transform={`rotate(${a})`} d="M0 0C-8 -9 -8 -24 0 -34C8 -24 8 -9 0 0Z" />
        ))}
        {PETALS.map((a) => (
          <path key={a} className={styles.petal} transform={`rotate(${a})`} d="M0 0C-9 -10 -9 -26 0 -38C9 -26 9 -10 0 0Z" />
        ))}
      </g>
      <circle className={styles.lotusCore} cx="0" cy="-8" r="4" />
    </g>
  );
}

/** Background: sunrise, drifting clouds, birds and falling leaves. */
function SkyScene() {
  return (
    <svg className={styles.sky} viewBox="0 0 1440 640" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <circle className={styles.sunGlow} cx="720" cy="150" r="80" />
      <g className={styles.rays}>
        {RAYS.map((a) => (
          <line key={a} className={styles.ray} x1="720" y1="22" x2="720" y2="-8" transform={`rotate(${a} 720 150)`} />
        ))}
      </g>
      <circle className={styles.sunCore} cx="720" cy="150" r="30" />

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

/** Background (cropped, bottom): misty mountains, bamboo grove and a lotus pond. */
function ValleyScene() {
  return (
    <svg className={styles.valley} viewBox="0 0 1440 430" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path className={styles.ridgeFar} d="M0 250L140 190L260 235L420 150L600 240L780 170L960 245L1140 160L1300 230L1440 190V430H0Z" />
      <ellipse className={styles.mist} cx="500" cy="262" rx="440" ry="18" />
      <path className={styles.ridgeMid} d="M0 296Q160 226 330 276T700 256T1060 272T1440 242V430H0Z" />
      <ellipse className={`${styles.mist} ${styles.mistAlt}`} cx="1000" cy="300" rx="400" ry="16" />
      <path className={styles.ridgeNear} d="M0 336Q240 286 520 326T1000 311T1440 306V430H0Z" />

      <g className={styles.fireflies}>
        {FIREFLIES.map(({ x, y }) => (
          <circle key={x} className={styles.firefly} cx={x} cy={y} r="2.6" />
        ))}
      </g>

      <path className={styles.water} d="M0 354Q360 344 720 354T1440 352V430H0Z" />
      <path className={styles.waterDeep} d="M0 396Q360 388 720 396T1440 394V430H0Z" />
      <g className={styles.shimmer}>
        <path d="M420 368H500" />
        <path d="M800 372H900" />
        <path d="M600 414H700" />
      </g>
      <g className={styles.ripples}>
        <ellipse cx="720" cy="408" rx="100" ry="11" />
        <ellipse cx="720" cy="408" rx="100" ry="11" />
        <ellipse cx="720" cy="408" rx="100" ry="11" />
      </g>

      {LOTUSES.map((l) => (
        <Lotus key={l.x} {...l} />
      ))}

      <g className={styles.grove}>
        {BAMBOO.map((b) => (
          <Bamboo key={b.x} {...b} />
        ))}
      </g>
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

      <ValleyScene />
    </section>
  );
}