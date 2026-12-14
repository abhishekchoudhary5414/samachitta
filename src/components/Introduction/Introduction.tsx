import Link from "next/link";
import {
  ArrowRight, CircleCheck, Compass, Eye, Heart, Quote, Sprout, Target, Wind,
  type LucideIcon,
} from "lucide-react";
import styles from "./Introduction.module.css";

interface Item {
  Icon: LucideIcon;
  title: string;
  text: string;
}

const CHIPS = ["No experience needed", "A few minutes a day", "Online across the US"] as const;

const PRACTICES: readonly Item[] = [
  { Icon: Sprout, title: "Easing overwhelm", text: "Guided meditations that help your body and mind settle." },
  { Icon: Heart, title: "Building emotional resilience", text: "Simple tools to stay steady when life feels heavy." },
  { Icon: Target, title: "Setting actionable intentions", text: "Clear choices you can follow through on, one day at a time." },
];

const PILLARS: readonly Item[] = [
  { Icon: Wind, title: "Calm", text: "Slow down with guided breathwork." },
  { Icon: Eye, title: "Clarity", text: "Notice what you truly want." },
  { Icon: Compass, title: "Intention", text: "Turn it into steady action." },
];

// Trail from the valley up to the summit. Milestones sit on this path.
const PATH =
  "M600 700C700 700 900 680 860 610S700 560 760 530S960 520 980 470S1030 420 1040 360";

const MARKERS = [
  { x: 782, y: 681, cls: styles.m1 },
  { x: 772, y: 555, cls: styles.m2 },
  { x: 885, y: 507, cls: styles.m3 },
] as const;

function Cloud({ x, y, className }: { x: number; y: number; className: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`${styles.cloud} ${className}`}>
        <ellipse className={styles.cloudShade} cy="12" rx="70" ry="16" />
        <ellipse cx="-28" cy="-10" rx="32" ry="20" />
        <ellipse cx="22" cy="-16" rx="38" ry="25" />
        <ellipse cy="4" rx="70" ry="19" />
      </g>
    </g>
  );
}

function Bird({ x, y, delay }: { x: number; y: number; delay: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className={styles.bird} style={{ animationDelay: delay }} d="M0 0q7-8 14 0q7-8 14 0" />
    </g>
  );
}

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={styles.tree}>
        <rect className={styles.trunk} x="-7" y="0" width="14" height="70" rx="5" />
        <circle className={styles.leafDark} cy="-16" r="42" />
        <circle className={styles.leafLight} cx="-26" cy="6" r="26" />
        <circle className={styles.leafLight} cx="26" cy="6" r="26" />
      </g>
    </g>
  );
}

// Decorative landscape that fills the bottom of the section.
function Background() {
  return (
    <svg
      className={styles.bg}
      viewBox="0 0 1440 700"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="translate(1060 124)">
        <circle className={styles.sunGlow} r="82" />
        <circle className={styles.sun} r="46" />
      </g>

      <Cloud x={330} y={120} className={styles.driftA} />
      <Cloud x={760} y={78} className={styles.driftB} />
      <Cloud x={1280} y={210} className={styles.driftA} />
      <Bird x={430} y={176} delay="0s" />
      <Bird x={480} y={150} delay="-1.2s" />

      <path className={styles.hillFar} d="M0 470Q180 380 380 450T760 420T1100 440T1440 420V700H0Z" />
      <path className={styles.hill} d="M-40 700V560Q200 470 420 520Q640 570 800 450Q930 350 1040 340Q1150 345 1260 450Q1360 540 1480 540V700Z" />

      <Tree x={118} y={500} scale={0.9} />
      <Tree x={1300} y={470} />

      <path className={styles.trail} d={PATH} />
      <path className={styles.steps} d={PATH} pathLength="100" />

      <path className={styles.ground} d="M0 672Q300 640 600 674T1200 664T1440 660V700H0Z" />
      <ellipse className={styles.lake} cx="250" cy="678" rx="150" ry="16" />
      <ellipse className={styles.lakeDeep} cx="250" cy="683" rx="100" ry="9" />
      {[0, 1].map((i) => (
        <ellipse key={i} className={styles.ripple} style={{ animationDelay: `${i * -1.6}s` }} cx="250" cy="680" rx="50" ry="7" />
      ))}

      {MARKERS.map(({ x, y, cls }) => (
        <g key={cls} transform={`translate(${x} ${y})`}>
          <g className={`${styles.marker} ${cls}`}>
            <circle className={styles.pulse} r="14" />
            <circle className={styles.dot} r="12" />
            <circle className={styles.core} r="5" />
          </g>
        </g>
      ))}

      <g transform="translate(1040 350)">
        <circle className={styles.aura} r="42" />
        <path className={styles.body} d="M0-14C-16-14-22 8-24 20H24C22 8 16-14 0-14Z" />
        <circle className={styles.head} cy="-28" r="11" />
      </g>

      <circle className={styles.traveler} style={{ offsetPath: `path("${PATH}")` }} r="7" />

      {[[90, 250], [620, 210], [880, 90], [1380, 120], [210, 130]].map(([x, y], i) => (
        <circle key={x} className={styles.spark} style={{ animationDelay: `${i * -1.1}s` }} cx={x} cy={y} r="3.5" />
      ))}
    </svg>
  );
}

export default function Introduction() {
  return (
    <section className={`section ${styles.section}`} aria-labelledby="introduction-title">
      <Background />

      <div className={`container ${styles.grid}`}>
        <div className={styles.left}>
          <span className="sectionEyebrow">Our Philosophy</span>
          <h2 id="introduction-title" className={`sectionTitle ${styles.title}`}>
            Guided Meditation and Manifestation for a Life That Feels Like Yours
          </h2>
          <p className={styles.lead}>
            Busy days can leave you running on autopilot. Mindfulness gives you a way back to calm,
            clarity, and a sense of what you actually want.
          </p>
          <p className={styles.paragraph}>
            At Samachitta, gentle guided meditation meets grounded mindset coaching. You’ll practice
            easing overwhelm, building emotional resilience, and setting intentions you can act on.
          </p>

          <ul className={styles.chips}>
            {CHIPS.map((chip) => (
              <li key={chip}><CircleCheck size={16} aria-hidden="true" />{chip}</li>
            ))}
          </ul>

          <div className={styles.actions}>
            <Link href="/about" className={`btnSecondary ${styles.cta}`}>
              Discover My Story
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/courses" className={`btnPrimary ${styles.cta}`}>
              Explore Courses
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className={styles.right}>
          <h3 className={styles.subhead}>What You’ll Practice</h3>
          <ul className={styles.practices}>
            {PRACTICES.map(({ Icon, title, text }) => (
              <li key={title} className={styles.practice}>
                <span className={styles.badge}><Icon size={20} strokeWidth={1.6} aria-hidden="true" /></span>
                <div>
                  <h4>{title}</h4>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>

          <blockquote className={styles.quote}>
            <Quote size={22} aria-hidden="true" />
            <p>Manifestation here isn’t wishful thinking. It’s personal growth, one clear choice at a time.</p>
          </blockquote>
        </div>

        <ul className={styles.pillars}>
          {PILLARS.map(({ Icon, title, text }, i) => (
            <li key={title} className={`${styles.pillar} ${styles[`p${i + 1}`]}`}>
              <span className={styles.badge}><Icon size={20} strokeWidth={1.6} aria-hidden="true" /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </div>

      {/* Leaves room for the landscape to show below the cards. */}
      <div className={styles.spacer} aria-hidden="true" />
    </section>
  );
}