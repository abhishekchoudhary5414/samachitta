import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Compass,
  Feather,
  HeartHandshake,
  Infinity as InfinityIcon,
  Laptop,
  MapPin,
  Smile,
  UserRound,
  Video,
  type LucideIcon,
} from "lucide-react";
import styles from "./WhyChooseUs.module.css";

type Item = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const reasons: readonly Item[] = [
  {
    icon: Compass,
    title: "Personalized Guidance",
    description:
      "Course pathways and coaching that adapt to your goals, your experience level, and your pace.",
  },
  {
    icon: Smile,
    title: "Beginner-Friendly Programs",
    description:
      "Clear, judgment-free lessons that help anyone start meditating with confidence. No experience needed.",
  },
  {
    icon: Laptop,
    title: "Flexible Online Learning",
    description:
      "Stream video lessons and guided audio on your phone, tablet, or laptop, anytime, anywhere in the U.S.",
  },
  {
    icon: Feather,
    title: "Practical Meditation Techniques",
    description:
      "Breathwork and mindfulness tools you can use between meetings, on your commute, or before bed.",
  },
  {
    icon: HeartHandshake,
    title: "Supportive Environment",
    description:
      "A calm, encouraging space for authentic growth and manifestation practice, never pressure.",
  },
  {
    icon: Clock,
    title: "Self-Paced Courses",
    description:
      "Revisit any lesson as often as you like with lifetime access to the programs you enroll in.",
  },
];

const assurances: readonly Item[] = [
  { icon: Video, title: "Video & audio lessons", description: "Learn on any device" },
  { icon: UserRound, title: "1-on-1 coaching", description: "Book a live session" },
  { icon: InfinityIcon, title: "Lifetime access", description: "To programs you enroll in" },
  { icon: MapPin, title: "Built for the U.S.", description: "Sessions in U.S. time zones" },
];

/* ---------- Scene data ---------- */
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);
const LEAVES = [
  { x: 30, y: 470, flip: 1 },
  { x: 40, y: 415, flip: -1 },
  { x: 56, y: 355, flip: 1 },
  { x: 68, y: 295, flip: -1 },
  { x: 78, y: 235, flip: 1 },
  { x: 80, y: 175, flip: -1 },
  { x: 77, y: 115, flip: 1 },
  { x: 72, y: 55, flip: -1 },
] as const;
const LOTUSES = [
  { x: 520, y: 250, s: 1.1 },
  { x: 935, y: 258, s: 1 },
  { x: 385, y: 278, s: 0.7 },
  { x: 1075, y: 280, s: 0.7 },
] as const;
const PETALS = [-62, -32, 0, 32, 62] as const;
const SPARKS = [
  [672, 150],
  [700, 118],
  [742, 128],
  [770, 158],
] as const;
const STAR = "M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z";

/** Manifestation: a sun rising behind the section. */
function Sunrise() {
  return (
    <svg className={styles.sunrise} viewBox="0 0 300 300" aria-hidden="true" focusable="false">
      <circle className={styles.sunGlow} cx="150" cy="150" r="120" />
      <g className={styles.rays}>
        {RAYS.map((a) => (
          <line key={a} className={styles.ray} x1="150" y1="88" x2="150" y2="62" transform={`rotate(${a} 150 150)`} />
        ))}
      </g>
      <circle className={styles.sunCore} cx="150" cy="150" r="34" />
    </svg>
  );
}

/** Growth: a leafy branch line-art that sways gently. */
function Branch() {
  return (
    <svg className={styles.branch} viewBox="0 0 120 520" preserveAspectRatio="xMinYMin meet" aria-hidden="true" focusable="false">
      <g className={styles.branchSway}>
        <path className={styles.stem} d="M20 520C50 380 90 240 70 10" />
        {LEAVES.map(({ x, y, flip }) => (
          <path
            key={y}
            className={styles.leaf}
            transform={`translate(${x} ${y}) scale(${flip} 1) rotate(-30)`}
            d="M0 0C16 -12 36 -6 44 12C24 20 6 14 0 0Z"
          />
        ))}
      </g>
    </svg>
  );
}

/** Bottom: hills, a still lake, blooming lotuses and a meditator whose intentions rise as sparks. */
function Landscape() {
  return (
    <svg className={styles.landscape} viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path className={styles.hillFar} d="M0 140Q200 70 420 120T820 100T1200 110T1440 80V300H0Z" />
      <path className={styles.hillNear} d="M0 185Q260 130 560 170T1100 160T1440 150V300H0Z" />
      <path className={styles.water} d="M0 214Q360 204 720 214T1440 212V300H0Z" />
      <path className={styles.waterDeep} d="M0 258Q360 248 720 258T1440 256V300H0Z" />

      <g className={styles.ripples}>
        <ellipse cx="720" cy="218" rx="110" ry="10" />
        <ellipse cx="720" cy="218" rx="110" ry="10" />
        <ellipse cx="720" cy="218" rx="110" ry="10" />
      </g>

      <g transform="translate(720 168) scale(0.85)">
        <circle className={styles.aura} cx="0" cy="-36" r="74" />
        <circle className={styles.auraRing} cx="0" cy="-36" r="96" />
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

export default function WhyChooseUs() {
  return (
    <section className={`section ${styles.section}`} aria-labelledby="why-choose-us-heading">
      <Sunrise />
      <Branch />

      <div className={`container ${styles.content}`}>
        <div className={styles.layout}>
          <div className={styles.intro}>
            <span className="sectionEyebrow">Why Samachitta</span>
            <h2 id="why-choose-us-heading" className={styles.heading}>
              Meditation and Manifestation Courses Built Around Your Real Life
            </h2>
            <p className={styles.lead}>
              Learn online meditation, mindfulness, and manifestation practices that fit your schedule,
              ease everyday stress, and grow into a routine you will actually keep.
            </p>
            <div className={styles.actions}>
              <Link href="/courses" className={`btnPrimary ${styles.button}`}>
                Explore Courses
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link href="/book-session" className={`btnSecondary ${styles.button}`}>
                Book a Session
              </Link>
            </div>
          </div>

          <ul className={styles.grid}>
            {reasons.map(({ icon: Icon, title, description }) => (
              <li key={title} className={styles.card}>
                <span className={styles.badge}>
                  <Icon size={24} aria-hidden="true" />
                </span>
                <h3 className={styles.title}>{title}</h3>
                <p className={styles.desc}>{description}</p>
              </li>
            ))}
          </ul>
        </div>

        <ul className={styles.assurances}>
          {assurances.map(({ icon: Icon, title, description }) => (
            <li key={title} className={styles.assurance}>
              <span className={styles.assuranceIcon}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className={styles.assuranceText}>
                <strong>{title}</strong>
                <span>{description}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <Landscape />
    </section>
  );
}