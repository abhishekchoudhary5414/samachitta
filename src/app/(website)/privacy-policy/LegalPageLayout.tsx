"use client";

import { useEffect, useState } from "react";
import {
  ArrowUp,
  Brain,
  CalendarDays,
  ChevronRight,
  Database,
  Leaf,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sprout,
  type LucideIcon,
} from "lucide-react";
import styles from "./LegalPageLayout.module.css";

const BIRDS = ["birdOne", "birdTwo", "birdThree"] as const;

const FIREFLIES = [
  { id: "f1", cx: 210, cy: 150 },
  { id: "f2", cx: 420, cy: 110 },
  { id: "f3", cx: 980, cy: 120 },
  { id: "f4", cx: 1210, cy: 160 },
  { id: "f5", cx: 760, cy: 90 },
];

const LOTUSES = [
  { id: "l1", x: 330, y: 262 },
  { id: "l2", x: 560, y: 286 },
  { id: "l3", x: 900, y: 280 },
  { id: "l4", x: 1120, y: 258 },
];

type SwayVariant = "swayOne" | "swayTwo" | "swayThree";

function Tree({ x, y, scale, sway }: { x: number; y: number; scale: number; sway: SwayVariant }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-7" y="-70" width="14" height="70" rx="5" className={styles.trunk} />
      <g className={`${styles.sway} ${styles[sway]}`}>
        <circle cx="0" cy="-92" r="38" className={styles.foliageDark} />
        <circle cx="-26" cy="-70" r="26" className={styles.foliage} />
        <circle cx="26" cy="-70" r="26" className={styles.foliage} />
        <circle cx="0" cy="-118" r="22" className={styles.foliage} />
      </g>
    </g>
  );
}

function Lotus({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.bob}>
        <ellipse cx="0" cy="6" rx="26" ry="6" className={styles.pad} />
        <path d="M0 4 Q-18 -4 -16 -20 Q-4 -12 0 4Z" className={styles.petal} />
        <path d="M0 4 Q18 -4 16 -20 Q4 -12 0 4Z" className={styles.petal} />
        <path d="M0 4 Q-8 -14 0 -30 Q8 -14 0 4Z" className={styles.petalCenter} />
      </g>
    </g>
  );
}

function HeroScene() {
  return (
    <div className={styles.heroScene} aria-hidden="true">
      <svg
        className={styles.svg}
        viewBox="0 0 1440 420"
        preserveAspectRatio="xMidYMax slice"
        focusable="false"
      >
        <circle cx="1130" cy="130" r="110" className={styles.sunGlow} />
        <g className={styles.rays}>
          {Array.from({ length: 12 }, (_, i) => (
            <line
              key={i}
              x1="1130"
              y1="62"
              x2="1130"
              y2="42"
              className={styles.ray}
              transform={`rotate(${i * 30} 1130 130)`}
            />
          ))}
        </g>
        <circle cx="1130" cy="130" r="40" className={styles.sun} />

        <g className={styles.cloudSlow}>
          <ellipse cx="260" cy="110" rx="70" ry="22" className={styles.cloud} />
          <ellipse cx="310" cy="96" rx="48" ry="20" className={styles.cloud} />
          <ellipse cx="220" cy="98" rx="38" ry="16" className={styles.cloudShade} />
        </g>
        <g className={styles.cloudFast}>
          <ellipse cx="760" cy="70" rx="60" ry="18" className={styles.cloud} />
          <ellipse cx="800" cy="58" rx="40" ry="16" className={styles.cloud} />
        </g>

        <path
          className={styles.mountainBack}
          d="M0 420 L0 260 L170 160 L320 240 L520 120 L720 250 L900 150 L1100 240 L1290 170 L1440 240 L1440 420Z"
        />
        <path
          className={styles.mountainMid}
          d="M0 420 L0 310 L220 220 L400 300 L640 200 L860 300 L1060 210 L1260 300 L1440 250 L1440 420Z"
        />
        <path
          className={styles.hill}
          d="M0 420 L0 350 Q240 290 480 340 T960 335 T1440 320 L1440 420Z"
        />

        <g className={styles.treeLine}>
          <Tree x={90} y={380} scale={0.6} sway="swayOne" />
          <Tree x={1340} y={375} scale={0.7} sway="swayTwo" />
        </g>
      </svg>

      {BIRDS.map((variant) => (
        <span key={variant} className={`${styles.bird} ${styles[variant]}`}>
          <svg viewBox="0 0 32 14" className={styles.birdSvg} focusable="false">
            <path d="M0 8 Q8 -2 16 8 Q24 -2 32 8" className={styles.birdWing} />
          </svg>
        </span>
      ))}
    </div>
  );
}

function FooterScene() {
  return (
    <div className={styles.footerScene} aria-hidden="true">
      <svg
        className={styles.svg}
        viewBox="0 0 1440 340"
        preserveAspectRatio="xMidYMax slice"
        focusable="false"
      >
        <path
          className={styles.farHills}
          d="M0 230 Q180 130 360 200 T720 190 T1080 200 T1440 170 L1440 340 L0 340Z"
        />

        <Tree x={140} y={236} scale={1.1} sway="swayOne" />
        <Tree x={270} y={242} scale={0.75} sway="swayThree" />
        <Tree x={1180} y={240} scale={0.8} sway="swayTwo" />
        <Tree x={1320} y={236} scale={1.15} sway="swayThree" />

        <rect x="0" y="236" width="1440" height="104" className={styles.water} />
        <g className={styles.waveBack}>
          <path
            d="M0 246 Q90 226 180 246 T360 246 T540 246 T720 246 T900 246 T1080 246 T1260 246 T1440 246 T1620 246 T1800 246 T1980 246 T2160 246 T2340 246 T2520 246 T2700 246 T2880 246 L2880 340 L0 340Z"
            className={styles.waterDeep}
          />
        </g>
        <g className={styles.waveFront}>
          <path
            d="M0 276 Q90 258 180 276 T360 276 T540 276 T720 276 T900 276 T1080 276 T1260 276 T1440 276 T1620 276 T1800 276 T1980 276 T2160 276 T2340 276 T2520 276 T2700 276 T2880 276 L2880 340 L0 340Z"
            className={styles.foam}
          />
        </g>

        <ellipse cx="720" cy="238" rx="90" ry="12" className={styles.ripple} />
        <ellipse cx="720" cy="238" rx="90" ry="12" className={`${styles.ripple} ${styles.rippleLate}`} />

        <g className={styles.lotuses}>
          {LOTUSES.map((lotus) => (
            <Lotus key={lotus.id} x={lotus.x} y={lotus.y} />
          ))}
        </g>

        <path
          className={styles.rock}
          d="M640 242 Q650 204 720 198 Q790 204 802 242Z"
        />
        <path className={styles.rockDark} d="M690 242 Q700 216 740 214 Q780 218 790 242Z" />

        <circle cx="720" cy="140" r="64" className={styles.aura} />
        <g className={styles.breathe}>
          <ellipse cx="720" cy="192" rx="44" ry="11" className={styles.legs} />
          <path d="M694 194 Q698 154 720 150 Q742 154 746 194Z" className={styles.body} />
          <path d="M700 168 Q720 186 740 168" className={styles.arms} />
          <circle cx="720" cy="136" r="13" className={styles.head} />
        </g>

        <g className={styles.fireflies}>
          {FIREFLIES.map((fly) => (
            <circle key={fly.id} cx={fly.cx} cy={fly.cy} r="3" className={styles.firefly} />
          ))}
        </g>
      </svg>
    </div>
  );
}

const ICONS = {
  data: Database,
  usage: Sprout,
  wellness: Brain,
  security: LockKeyhole,
} satisfies Record<string, LucideIcon>;

export type LegalIconKey = keyof typeof ICONS;

export interface LegalSection {
  title: string;
  icon: LegalIconKey;
  paragraphs: string[];
  items?: string[];
  links?: Array<{ label: string; href: string }>;
}

interface LegalPageLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  contactEmail: string;
  sections: LegalSection[];
}

const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export default function LegalPageLayout({
  eyebrow,
  title,
  subtitle,
  lastUpdated,
  contactEmail,
  sections,
}: LegalPageLayoutProps) {
  const [activeId, setActiveId] = useState(() => slugify(sections[0]?.title ?? ""));
  const [visibleIds, setVisibleIds] = useState<string[]>([]);

  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>("[data-legal-section]");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          setVisibleIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
          setActiveId(id);
        });
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: 0.05 },
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <HeroScene />
        <div className={styles.heroContent}>
          <span className={styles.eyebrow}>
            <ShieldCheck size={16} />
            {eyebrow}
          </span>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          <ul className={styles.chips}>
            <li className={styles.chip}>
              <CalendarDays size={16} />
              Last updated {lastUpdated}
            </li>
            <li className={styles.chip}>
              <Leaf size={16} />
              Clear, practical information
            </li>
          </ul>
        </div>
      </header>

      <div className={styles.body}>
        <nav className={styles.toc} aria-label="Policy sections">
          <p className={styles.tocLabel}>On this page</p>
          <ul className={styles.tocList}>
            {sections.map((section) => {
              const id = slugify(section.title);
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => scrollTo(id)}
                    className={`${styles.tocButton} ${activeId === id ? styles.tocActive : ""}`}
                    aria-current={activeId === id ? "true" : undefined}
                  >
                    <ChevronRight size={14} className={styles.tocIcon} />
                    {section.title}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={styles.content}>
          {sections.map((section, index) => {
            const id = slugify(section.title);
            const Icon = ICONS[section.icon];
            return (
              <section
                key={id}
                id={id}
                data-legal-section
                className={`${styles.card} ${visibleIds.includes(id) ? styles.cardVisible : ""}`}
              >
                <div className={styles.cardHead}>
                  <span className={styles.iconBadge}>
                    <Icon size={22} />
                  </span>
                  <div>
                    <span className={styles.step}>Section {String(index + 1).padStart(2, "0")}</span>
                    <h2 className={styles.cardTitle}>{section.title}</h2>
                  </div>
                </div>
                {section.paragraphs.map((text, paragraphIndex) => (
                  <p key={`${id}-paragraph-${paragraphIndex}`} className={styles.text}>
                    {text}
                  </p>
                ))}
                {section.items && (
                  <ul className={styles.policyList}>
                    {section.items.map((item, itemIndex) => (
                      <li key={`${id}-item-${itemIndex}`}>{item}</li>
                    ))}
                  </ul>
                )}
                {section.links && (
                  <ul className={styles.resourceLinks}>
                    {section.links.map(({ label, href }) => (
                      <li key={href}>
                        <a
                          className={styles.resourceLink}
                          href={href}
                          target={href.startsWith("https://") ? "_blank" : undefined}
                          rel={href.startsWith("https://") ? "noreferrer" : undefined}
                        >
                          {label}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}

          <aside className={styles.contact}>
            <span className={styles.iconBadge}>
              <Mail size={22} />
            </span>
            <div className={styles.contactText}>
              <h2 className={styles.cardTitle}>Questions about your data?</h2>
              <p className={styles.text}>We are happy to help with any privacy request.</p>
            </div>
            <a href={`mailto:${contactEmail}`} className={styles.contactLink}>
              {contactEmail}
            </a>
          </aside>
        </div>
      </div>

      <footer className={styles.footer}>
        <FooterScene />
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