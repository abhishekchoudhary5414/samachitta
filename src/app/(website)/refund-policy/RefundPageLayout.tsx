"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import {
  ArrowUp,
  Ban,
  BadgeCheck,
  CalendarCheck,
  CalendarClock,
  Clock,
  GraduationCap,
  HeartHandshake,
  Mail,
  Percent,
  ReceiptText,
  type LucideIcon,
} from "lucide-react";
import styles from "./RefundPageLayout.module.css";

const ICONS = {
  course: GraduationCap,
  session: CalendarCheck,
  nonRefund: Ban,
  guarantee: HeartHandshake,
  request: Mail,
  window: CalendarClock,
  progress: Percent,
  notice: Clock,
  full: BadgeCheck,
} satisfies Record<string, LucideIcon>;

export type RefundIconKey = keyof typeof ICONS;
type Tone = "ok" | "warn" | "info";

export interface RefundHighlight {
  icon: RefundIconKey;
  value: string;
  label: string;
}

export interface RefundSection {
  id: string;
  tab: string;
  title: string;
  icon: RefundIconKey;
  tone: Tone;
  paragraphs: string[];
}

interface RefundPageLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  contactEmail: string;
  highlights: RefundHighlight[];
  sections: RefundSection[];
}

const TONE_CLASS: Record<Tone, string> = {
  ok: styles.toneOk,
  warn: styles.toneWarn,
  info: styles.toneInfo,
};

const RAINBOW = ["bowOne", "bowTwo", "bowThree", "bowFour", "bowFive"] as const;
const RAINBOW_RADII = [240, 222, 204, 186, 168];
const CLOUDS = ["cloudSlow", "cloudFast"] as const;
const SWAYS = ["swayOne", "swayTwo", "swayThree"] as const;
const FLOWER_TONES = ["petalSun", "petalAccent", "petalFoam"] as const;
const FLOWERS = [
  { x: 70, y: 236, s: 1 },
  { x: 170, y: 224, s: 0.8 },
  { x: 290, y: 238, s: 1.1 },
  { x: 430, y: 226, s: 0.85 },
  { x: 560, y: 242, s: 1 },
  { x: 880, y: 240, s: 0.9 },
  { x: 1010, y: 226, s: 1.1 },
  { x: 1130, y: 238, s: 0.8 },
  { x: 1250, y: 224, s: 1 },
  { x: 1370, y: 238, s: 1.15 },
];
const GRASS = Array.from({ length: 28 }, (_, i) => ({ id: `g${i}`, x: 20 + i * 52, h: 34 + ((i * 7) % 5) * 8 }));

function Flower({ x, y, s, index }: { x: number; y: number; s: number; index: number }) {
  const sway = SWAYS[index % SWAYS.length];
  const tone = FLOWER_TONES[index % FLOWER_TONES.length];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={`${styles.sway} ${styles[sway]}`}>
        <path d="M0 0 Q4 -26 0 -52" className={styles.stem} />
        <ellipse cx="-10" cy="-22" rx="10" ry="4" transform="rotate(-30 -10 -22)" className={styles.leafBlade} />
        {[0, 72, 144, 216, 288].map((angle) => (
          <ellipse
            key={angle}
            cx="0"
            cy="-62"
            rx="5"
            ry="10"
            transform={`rotate(${angle} 0 -52)`}
            className={`${styles.petal} ${styles[tone]}`}
          />
        ))}
        <circle cx="0" cy="-52" r="5" className={styles.core} />
      </g>
    </g>
  );
}

function Butterfly({ variant }: { variant: "flyA" | "flyB" }) {
  return (
    <g className={`${styles.butterfly} ${styles[variant]}`}>
      <g className={styles.wings}>
        <ellipse cx="-7" cy="-3" rx="8" ry="6" className={styles.wing} />
        <ellipse cx="7" cy="-3" rx="8" ry="6" className={styles.wing} />
        <ellipse cx="-5" cy="5" rx="5" ry="4" className={styles.wingLow} />
        <ellipse cx="5" cy="5" rx="5" ry="4" className={styles.wingLow} />
      </g>
      <rect x="-1" y="-6" width="2" height="14" rx="1" className={styles.bug} />
    </g>
  );
}

function SkyScene() {
  return (
    <div className={styles.skyBg} aria-hidden="true">
      <svg className={styles.sceneSvg} viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax meet" focusable="false">
        <circle className={styles.sunGlow} cx="230" cy="110" r="90" />
        <circle className={styles.sun} cx="230" cy="110" r="44" />

        {RAINBOW.map((name, i) => (
          <path
            key={name}
            pathLength="1"
            d={`M${900 - RAINBOW_RADII[i]} 240 A${RAINBOW_RADII[i]} ${RAINBOW_RADII[i]} 0 0 1 ${900 + RAINBOW_RADII[i]} 240`}
            className={`${styles.bow} ${styles[name]}`}
          />
        ))}

        {CLOUDS.map((name, i) => (
          <g key={name} transform={`translate(${i ? 620 : 380} ${i ? 40 : 70})`}>
            <g className={styles[name]}>
              <circle className={styles.cloud} cx="22" cy="34" r="20" />
              <circle className={styles.cloud} cx="58" cy="22" r="26" />
              <circle className={styles.cloud} cx="96" cy="34" r="20" />
              <rect className={styles.cloud} x="22" y="34" width="74" height="20" rx="10" />
            </g>
          </g>
        ))}

        <g className={styles.birds}>
          <path d="M1120 60 q8 -9 16 0 q8 -9 16 0" />
          <path d="M1168 80 q6 -7 12 0 q6 -7 12 0" />
        </g>

        <path className={styles.hillBack} d="M0 240 V150 Q200 90 420 140 T860 130 T1440 120 V240Z" />
        <path className={styles.hillMid} d="M0 240 V180 Q260 130 520 175 T1040 170 T1440 160 V240Z" />
        <path className={styles.hillFront} d="M0 240 V210 Q300 180 600 208 T1440 196 V240Z" />

        {[120, 1310].map((x, i) => (
          <g key={x} transform={`translate(${x} 214)`}>
            <g className={`${styles.sway} ${styles[SWAYS[i]]}`}>
              <rect x="-4" y="-34" width="8" height="34" rx="2" className={styles.trunk} />
              <circle cx="0" cy="-52" r="24" className={styles.treeDark} />
              <circle cx="-16" cy="-40" r="16" className={styles.treeLight} />
              <circle cx="16" cy="-40" r="16" className={styles.treeLight} />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}

function MeadowScene() {
  return (
    <div className={styles.meadowBg} aria-hidden="true">
      <svg className={styles.sceneSvg} viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax meet" focusable="false">
        <path className={styles.moundBack} d="M0 260 V190 Q240 150 480 185 T960 180 T1440 170 V260Z" />
        <path className={styles.moundFront} d="M0 260 V220 Q300 196 640 218 T1440 210 V260Z" />

        <g className={styles.grass}>
          {GRASS.map(({ id, x, h }) => (
            <path key={id} d={`M${x} 252 L${x + 6} ${252 - h} L${x + 12} 252Z`} className={styles.blade} />
          ))}
        </g>

        {FLOWERS.map((flower, i) => (
          <Flower key={flower.x} {...flower} index={i} />
        ))}

        <Butterfly variant="flyA" />
        <Butterfly variant="flyB" />
      </svg>
    </div>
  );
}

export default function RefundPageLayout({
  eyebrow,
  title,
  subtitle,
  lastUpdated,
  contactEmail,
  highlights,
  sections,
}: RefundPageLayoutProps) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const active = sections.find((section) => section.id === activeId) ?? sections[0];
  const ActiveIcon = ICONS[active.icon];

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const index = sections.findIndex((section) => section.id === activeId);
    const next = sections[(index + step + sections.length) % sections.length];
    setActiveId(next.id);
    tabRefs.current[next.id]?.focus();
  };

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <SkyScene />
        <div className={styles.heroContent}>
          <span className={styles.eyebrow}>
            <ReceiptText size={16} />
            {eyebrow}
          </span>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          <span className={styles.updated}>Last updated {lastUpdated}</span>
        </div>
      </header>

      <div className={styles.body}>
        <ul className={styles.highlights}>
          {highlights.map(({ icon, value, label }) => {
            const Icon = ICONS[icon];
            return (
              <li key={label} className={styles.tile}>
                <span className={styles.tileIcon}>
                  <Icon size={22} />
                </span>
                <span className={styles.tileValue}>{value}</span>
                <span className={styles.tileLabel}>{label}</span>
              </li>
            );
          })}
        </ul>

        <section className={styles.panelWrap}>
          <div className={styles.tabs} role="tablist" aria-label="Refund policy topics" onKeyDown={onKeyDown}>
            {sections.map((section) => {
              const Icon = ICONS[section.icon];
              const selected = section.id === activeId;
              return (
                <button
                  key={section.id}
                  ref={(node) => {
                    tabRefs.current[section.id] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${section.id}`}
                  aria-selected={selected}
                  aria-controls={`panel-${section.id}`}
                  tabIndex={selected ? 0 : -1}
                  className={`${styles.tab} ${selected ? styles.tabActive : ""}`}
                  onClick={() => setActiveId(section.id)}
                >
                  <Icon size={16} />
                  {section.tab}
                </button>
              );
            })}
          </div>

          <article
            key={active.id}
            role="tabpanel"
            id={`panel-${active.id}`}
            aria-labelledby={`tab-${active.id}`}
            className={`${styles.panel} ${TONE_CLASS[active.tone]}`}
          >
            <span className={styles.panelIcon}>
              <ActiveIcon size={24} />
            </span>
            <div>
              <h2 className={styles.panelTitle}>{active.title}</h2>
              {active.paragraphs.map((text) => (
                <p key={text} className={styles.text}>
                  {text}
                </p>
              ))}
            </div>
          </article>
        </section>

        <aside className={styles.contact}>
          <Mail size={22} className={styles.contactIcon} />
          <p className={styles.contactText}>Need help with a refund or reschedule? Share your order or booking ID.</p>
          <a href={`mailto:${contactEmail}`} className={styles.contactLink}>
            {contactEmail}
          </a>
        </aside>
      </div>

      <footer className={styles.footer}>
        <MeadowScene />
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