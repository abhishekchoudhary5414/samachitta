"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Leaf, Sun, Wind, type LucideIcon } from "lucide-react";
import styles from "./PractitionerIntro.module.css";

type FocusKey = "stillness" | "clarity" | "intention";

const focusAreas: readonly { key: FocusKey; icon: LucideIcon; label: string; blurb: string }[] = [
  {
    key: "stillness",
    icon: Leaf,
    label: "Inner stillness",
    blurb: "Breath-led practices that slow your pace and help the mind settle, even on busy days.",
  },
  {
    key: "clarity",
    icon: Sun,
    label: "Clarity",
    blurb: "Simple reflection exercises that clear mental noise so your next step feels obvious.",
  },
  {
    key: "intention",
    icon: Compass,
    label: "Intentional living",
    blurb: "Gentle manifestation habits that turn what you value into small, steady daily actions.",
  },
];

/* ---------- Scene data ---------- */
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);
const RIPPLES = [0, 1, 2] as const;
const PETALS = [-62, -32, 0, 32, 62] as const;
const CLOUD = "M0 44Q-2 22 22 22Q28 0 54 6Q74 -8 92 12Q122 8 124 44Z";
const STAR = "M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z";
const SPARKS = [
  [128, 205],
  [150, 190],
  [172, 207],
  [140, 175],
] as const;
const LOTUSES = [
  { x: 64, y: 322, s: 0.8 },
  { x: 238, y: 330, s: 0.7 },
] as const;
const SKY_CLOUDS = [
  { x: 180, y: 70, s: 1 },
  { x: 900, y: 130, s: 0.8 },
  { x: 1250, y: 40, s: 0.6 },
] as const;
const BIRDS = [
  { x: 80, y: 170 },
  { x: 140, y: 200 },
] as const;
const LEAF_X = [320, 760, 1120] as const;
const FAR_PINES = Array.from({ length: 14 }, (_, i) => ({ x: 40 + i * 105, s: 0.5 + ((i * 3) % 5) * 0.08 }));
const NEAR_PINES = Array.from({ length: 10 }, (_, i) => ({ x: 20 + i * 158, s: 0.9 + ((i * 7) % 4) * 0.18 }));
const FIREFLIES = [
  [260, 150],
  [610, 120],
  [980, 160],
  [1290, 130],
] as const;

function Pine({ x, y, s, className }: { x: number; y: number; s: number; className: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path className={className} d="M0 -88L22 -48H11L30 -14H-30L-11 -48H-22Z" />
    </g>
  );
}

/** The guide's portrait: a sunrise meditation scene that responds to the chosen focus. */
function PortraitScene() {
  return (
    <svg className={styles.scene} viewBox="0 0 300 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <g className={styles.sun}>
        <circle className={styles.sunGlow} cx="150" cy="120" r="72" />
        <g className={styles.rays}>
          {RAYS.map((a) => (
            <line key={a} className={styles.ray} x1="150" y1="68" x2="150" y2="54" transform={`rotate(${a} 150 120)`} />
          ))}
        </g>
        <circle className={styles.sunCore} cx="150" cy="120" r="30" />
      </g>

      <g transform="translate(28 64) scale(0.5)">
        <path className={`${styles.cloud} ${styles.cloudSlow}`} d={CLOUD} />
      </g>
      <g transform="translate(190 92) scale(0.4)">
        <path className={styles.cloud} d={CLOUD} />
      </g>

      <path className={styles.hillFar} d="M0 230Q80 190 160 215T300 200V360H0Z" />
      <path className={styles.hillNear} d="M0 260Q90 225 180 250T300 240V360H0Z" />
      <path className={styles.water} d="M0 275Q150 268 300 275V360H0Z" />

      <g className={styles.ripples}>
        {RIPPLES.map((i) => (
          <ellipse key={i} cx="150" cy="292" rx="60" ry="7" />
        ))}
      </g>

      <g transform="translate(150 262) scale(0.55)">
        <circle className={styles.aura} cx="0" cy="-36" r="74" />
        <path className={styles.rock} d="M-80 46Q-70 6 -20 0H24Q72 6 86 46Q40 58 0 58T-80 46Z" />
        <path className={styles.rockShade} d="M-70 42Q0 54 76 42Q70 54 0 58T-70 42Z" />
        <g className={styles.figure}>
          <path className={styles.legs} d="M-52 4Q-30 -16 0 -16Q30 -16 52 4Q28 14 0 14Q-28 14 -52 4Z" />
          <path className={styles.torso} d="M-22 -8Q-22 -46 0 -52Q22 -46 22 -8Q0 0 -22 -8Z" />
          <path className={styles.arm} d="M-18 -38Q-32 -20 -28 -4" />
          <path className={styles.arm} d="M18 -38Q32 -20 28 -4" />
          <circle className={styles.skin} cx="-28" cy="-3" r="4" />
          <circle className={styles.skin} cx="28" cy="-3" r="4" />
          <circle className={styles.skin} cx="0" cy="-66" r="14" />
        </g>
      </g>

      <g className={styles.sparks}>
        {SPARKS.map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path className={styles.spark} d={STAR} />
          </g>
        ))}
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
    </svg>
  );
}

/** Background: drifting clouds, birds and falling leaves. */
function Sky() {
  return (
    <svg className={styles.sky} viewBox="0 0 1440 400" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <g className={styles.clouds}>
        {SKY_CLOUDS.map(({ x, y, s }) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <path className={`${styles.cloud} ${styles.skyCloud}`} d={CLOUD} />
          </g>
        ))}
      </g>
      <g className={styles.birds}>
        {BIRDS.map(({ x, y }) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path className={styles.bird} d="M0 0Q9 -9 18 0Q27 -9 36 0" />
          </g>
        ))}
      </g>
      <g className={styles.leaves}>
        {LEAF_X.map((x) => (
          <g key={x} transform={`translate(${x} 20)`}>
            <path className={styles.leaf} d="M0 0C10 -10 24 -4 26 12C12 16 2 12 0 0Z" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Bottom: a misty pine forest with fireflies. */
function Forest() {
  return (
    <svg className={styles.forest} viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path className={styles.ridge} d="M0 120Q240 70 520 110T1020 90T1440 70V220H0Z" />
      {FAR_PINES.map((p) => (
        <Pine key={p.x} {...p} y={150} className={styles.pineFar} />
      ))}
      <ellipse className={styles.mist} cx="480" cy="140" rx="460" ry="22" />
      <ellipse className={styles.mist} cx="1050" cy="165" rx="480" ry="20" />
      {NEAR_PINES.map((p) => (
        <Pine key={p.x} {...p} y={206} className={styles.pineNear} />
      ))}
      <path className={styles.ground} d="M0 200Q360 188 720 200T1440 198V220H0Z" />
      <g className={styles.fireflies}>
        {FIREFLIES.map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <g className={styles.firefly}>
              <circle className={styles.fireflyGlow} r="12" />
              <circle className={styles.fireflyCore} r="2.5" />
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
}

export default function PractitionerIntro() {
  const [focus, setFocus] = useState<FocusKey>("stillness");
  const active = focusAreas.find((f) => f.key === focus) ?? focusAreas[0];

  return (
    <section className={`section ${styles.section}`} aria-labelledby="practitioner-intro-heading">
      <Sky />

      <div className={`container ${styles.grid}`}>
        <div className={styles.portraitWrap}>
          <figure className={styles.portrait} data-focus={focus}>
            <div className={styles.arch}>
              <div className={styles.archClip}>
                <PortraitScene />
              </div>

              <div className={styles.breath} aria-hidden="true">
                <span className={styles.breathRing}>
                  <Wind size={16} />
                </span>
                <span className={styles.breathText}>
                  <span className={styles.inhale}>Breathe in</span>
                  <span className={styles.exhale}>Breathe out</span>
                </span>
              </div>
            </div>

            <figcaption className={styles.caption}>
              <span className={styles.name}>Elena Vance</span>
              <span className={styles.role}>Meditation &amp; Manifestation Teacher</span>
            </figcaption>
          </figure>
        </div>

        <div className={styles.content}>
          <span className="sectionEyebrow">Meet Your Guide</span>
          <h2 id="practitioner-intro-heading" className="sectionTitle">
            Grounded Meditation Guidance for Mindful Transformation
          </h2>
          <p className={styles.lead}>
            Welcome. I&apos;m Elena Vance, a meditation and manifestation practitioner dedicated to
            helping people across the United States cultivate inner stillness, clarity, and
            intentional living.
          </p>

          <ul className={styles.focus} aria-label="What I help you cultivate">
            {focusAreas.map(({ key, icon: Icon, label }) => (
              <li key={key}>
                <button
                  type="button"
                  className={styles.chip}
                  aria-pressed={focus === key}
                  onClick={() => setFocus(key)}
                  onMouseEnter={() => setFocus(key)}
                >
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </button>
              </li>
            ))}
          </ul>

          <p key={active.key} className={styles.blurb} aria-live="polite">
            {active.blurb}
          </p>

          <p className={styles.text}>
            My teaching philosophy blends approachable mindfulness practices with practical
            self-reflection. Rather than offering rigid rules or unrealistic promises, I focus on
            helping you build a calm, sustainable daily rhythm that supports your personal growth.
          </p>

          <Link href="/about" className={`btnSecondary ${styles.cta}`}>
            Read More About My Approach
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className={styles.spacer} aria-hidden="true" />
      <Forest />
    </section>
  );
}