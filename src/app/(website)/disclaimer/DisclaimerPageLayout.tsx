"use client";

import { useEffect, useState } from "react";
import {
  ArrowUp,
  Check,
  ClipboardList,
  HeartPulse,
  Info,
  ShieldAlert,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import styles from "./DisclaimerPageLayout.module.css";

const ICONS = {
  medical: Stethoscope,
  assessment: ClipboardList,
  help: HeartPulse,
} satisfies Record<string, LucideIcon>;

export type DisclaimerIconKey = keyof typeof ICONS;

export interface DisclaimerSection {
  title: string;
  icon: DisclaimerIconKey;
  tone: "info" | "alert";
  paragraphs: string[];
}

interface DisclaimerPageLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  callout: string;
  sections: DisclaimerSection[];
}

const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const MOUNTAIN_BACK =
  "M0 240 V140 L180 70 L330 130 L520 40 L720 140 L900 60 L1100 130 L1280 80 L1440 140 V240Z";
const MOUNTAIN_MID =
  "M0 240 V180 L200 120 L400 175 L640 110 L860 175 L1060 125 L1260 175 L1440 130 V240Z";
const SNOW_CAPS = [
  "520,40 497,68 509,62 520,70 531,62 543,68",
  "900,60 880,84 890,80 900,86 910,80 920,84",
  "180,70 162,92 172,88 180,94 190,88 198,92",
];
const LANTERNS = [
  { id: "n1", x: 300, y: 220 },
  { id: "n2", x: 560, y: 230 },
  { id: "n3", x: 820, y: 215 },
  { id: "n4", x: 1010, y: 228 },
  { id: "n5", x: 1240, y: 220 },
];
const REEDS = [
  { id: "r1", x: 40, h: 90 },
  { id: "r2", x: 74, h: 120 },
  { id: "r3", x: 108, h: 80 },
  { id: "r4", x: 1330, h: 100 },
  { id: "r5", x: 1366, h: 130 },
  { id: "r6", x: 1400, h: 84 },
];
const PADS = [
  { id: "p1", x: 360, y: 214, s: 1 },
  { id: "p2", x: 560, y: 238, s: 0.8 },
  { id: "p3", x: 900, y: 224, s: 1.1 },
  { id: "p4", x: 760, y: 244, s: 0.7 },
];
const SHIMMER = [
  { id: "m1", x: 250, y: 170 },
  { id: "m2", x: 520, y: 190 },
  { id: "m3", x: 800, y: 176 },
  { id: "m4", x: 1100, y: 196 },
];

function SkyScene() {
  return (
    <div className={styles.skyBg} aria-hidden="true">
      <svg className={styles.sceneSvg} viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax meet" focusable="false">
        <circle className={styles.sunGlow} cx="720" cy="120" r="100" />
        <circle className={styles.sun} cx="720" cy="120" r="50" />

        <path className={styles.mountainBack} d={MOUNTAIN_BACK} />
        {SNOW_CAPS.map((points) => (
          <polygon key={points} points={points} className={styles.snow} />
        ))}
        <path className={styles.mountainMid} d={MOUNTAIN_MID} />

        <g className={styles.fogSlow}>
          <ellipse cx="420" cy="170" rx="260" ry="16" className={styles.fog} />
        </g>
        <g className={styles.fogFast}>
          <ellipse cx="1040" cy="150" rx="280" ry="14" className={styles.fog} />
        </g>

        <path className={styles.hill} d="M0 240 V205 Q360 175 720 200 T1440 190 V240Z" />

        <g transform="translate(1160 196)">
          <rect x="-14" y="-22" width="28" height="22" className={styles.temple} />
          <path d="M-26 -22 L0 -40 L26 -22Z" className={styles.templeRoof} />
          <rect x="-9" y="-44" width="18" height="12" className={styles.temple} />
          <path d="M-18 -44 L0 -58 L18 -44Z" className={styles.templeRoof} />
          <rect x="-3" y="-14" width="6" height="14" className={styles.templeDoor} />
        </g>

        {LANTERNS.map(({ id, x, y }) => (
          <g key={id} transform={`translate(${x} ${y})`}>
            <g className={styles.lantern}>
              <circle r="16" className={styles.lanternGlow} />
              <rect x="-7" y="-9" width="14" height="18" rx="4" className={styles.lanternBody} />
              <rect x="-7" y="-9" width="14" height="3" rx="1.5" className={styles.lanternCap} />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}

function LakeScene() {
  return (
    <div className={styles.lakeBg} aria-hidden="true">
      <svg className={styles.sceneSvg} viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax meet" focusable="false">
        <path className={styles.shore} d="M0 130 Q240 90 480 122 T960 118 T1440 112 V150 H0Z" />
        <rect className={styles.water} x="0" y="130" width="1440" height="130" />

        {SHIMMER.map(({ id, x, y }) => (
          <line key={id} x1={x} y1={y} x2={x + 70} y2={y} className={styles.shimmer} />
        ))}

        <ellipse cx="640" cy="200" rx="90" ry="12" className={styles.ripple} />
        <ellipse cx="640" cy="200" rx="90" ry="12" className={`${styles.ripple} ${styles.rippleLate}`} />

        {PADS.map(({ id, x, y, s }) => (
          <g key={id} transform={`translate(${x} ${y}) scale(${s})`}>
            <g className={styles.bob}>
              <ellipse cx="0" cy="4" rx="26" ry="6" className={styles.pad} />
              <path d="M0 2 Q-16 -4 -14 -18 Q-4 -12 0 2Z" className={styles.petal} />
              <path d="M0 2 Q16 -4 14 -18 Q4 -12 0 2Z" className={styles.petal} />
              <path d="M0 2 Q-7 -12 0 -26 Q7 -12 0 2Z" className={styles.petalCore} />
            </g>
          </g>
        ))}

        <g transform="translate(1080 200)">
          <g className={styles.crane}>
            <line x1="-8" y1="14" x2="-8" y2="52" className={styles.leg} />
            <line x1="8" y1="14" x2="8" y2="52" className={styles.leg} />
            <path d="M30 -6 L58 -16 L34 6Z" className={styles.feather} />
            <ellipse cx="0" cy="0" rx="34" ry="16" className={styles.feather} />
            <path d="M-26 -4 Q-48 -34 -32 -60" className={styles.neck} />
            <circle cx="-32" cy="-62" r="6" className={styles.feather} />
            <polygon points="-37,-63 -56,-60 -37,-58" className={styles.beak} />
          </g>
        </g>

        {REEDS.map(({ id, x, h }) => (
          <g key={id} transform={`translate(${x} 250)`}>
            <g className={styles.reed}>
              <line x1="0" y1="0" x2="0" y2={-h} className={styles.stalk} />
              <ellipse cx="0" cy={-h} rx="5" ry="14" className={styles.reedTop} />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function DisclaimerPageLayout({
  eyebrow,
  title,
  subtitle,
  lastUpdated,
  callout,
  sections,
}: DisclaimerPageLayoutProps) {
  const [visibleIds, setVisibleIds] = useState<string[]>([]);
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          setVisibleIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
        }),
      { rootMargin: "0px 0px -15% 0px", threshold: 0.1 },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <SkyScene />
        <div className={styles.heroContent}>
          <span className={styles.eyebrow}>
            <ShieldAlert size={16} />
            {eyebrow}
          </span>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          <span className={styles.updated}>Last updated {lastUpdated}</span>
        </div>
      </header>

      <div className={styles.body}>
        <aside className={styles.callout}>
          <Info size={24} className={styles.calloutIcon} />
          <p className={styles.calloutText}>{callout}</p>
        </aside>

        <ol className={styles.list}>
          {sections.map((section, index) => {
            const id = slugify(section.title);
            const Icon = ICONS[section.icon];
            const alert = section.tone === "alert";
            return (
              <li key={id} className={`${styles.item} ${index % 2 ? styles.itemRight : ""}`}>
                <article
                  id={id}
                  data-reveal
                  className={`${styles.card} ${alert ? styles.cardAlert : ""} ${
                    visibleIds.includes(id) ? styles.cardVisible : ""
                  }`}
                >
                  <span className={`${styles.badge} ${alert ? styles.badgeAlert : ""}`}>
                    <Icon size={22} />
                  </span>
                  <span className={styles.number}>{String(index + 1).padStart(2, "0")}</span>
                  <h2 className={styles.cardTitle}>{section.title}</h2>
                  {section.paragraphs.map((text) => (
                    <p key={text} className={styles.text}>
                      {text}
                    </p>
                  ))}
                </article>
              </li>
            );
          })}
        </ol>

        <div className={styles.ack}>
          <p className={styles.ackText}>
            {acknowledged
              ? "Thank you. We are glad you understand the scope of our offerings."
              : "Please confirm you have read and understood this notice."}
          </p>
          <button
            type="button"
            className={`${styles.ackButton} ${acknowledged ? styles.ackDone : ""}`}
            aria-pressed={acknowledged}
            onClick={() => setAcknowledged((value) => !value)}
          >
            <Check size={18} />
            {acknowledged ? "Understood" : "I understand"}
          </button>
        </div>
      </div>

      <footer className={styles.footer}>
        <LakeScene />
        <button
          type="button"
          className={styles.topButton}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
        >
          <ArrowUp size={20} />
        </button>
      </footer>
    </main>
  );
}