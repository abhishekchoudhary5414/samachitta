import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Compass,
  Feather,
  HeartHandshake,
  Infinity as InfinityIcon,
  Laptop,
  Leaf,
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
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/* Terrain is tiled far beyond the 1440-wide viewBox so it always spans 100% of the width. */
const TILES = range(10).map((i) => (i - 4) * 720);
const SHIMMER_TILES = range(16).map((i) => (i - 6) * 480);

const FOREST_BACK = [
  [24, 0.7], [70, 0.9], [118, 0.62], [166, 0.85], [214, 0.75], [262, 0.95], [310, 0.66], [358, 0.88],
  [406, 0.72], [454, 0.92], [502, 0.64], [550, 0.86], [598, 0.74], [646, 0.9], [694, 0.68],
] as const;
const FOREST_FRONT = [
  [80, 1.2], [140, 1.55], [200, 1.05], [268, 1.45], [334, 1.15], [404, 1.6], [470, 1.1], [540, 1.5], [604, 1.2], [650, 1.4],
] as const;
const MIST = [
  { cx: -400, cy: 178, rx: 300 },
  { cx: 200, cy: 172, rx: 280 },
  { cx: 760, cy: 196, rx: 330 },
  { cx: 1300, cy: 170, rx: 290 },
  { cx: 1900, cy: 190, rx: 300 },
] as const;
const DIYAS = [
  { x: 380, y: 272 },
  { x: 560, y: 286 },
  { x: 860, y: 274 },
  { x: 1060, y: 288 },
  { x: 1250, y: 270 },
] as const;
const PADS = [
  [300, 284],
  [470, 276],
  [700, 290],
  [980, 282],
  [1160, 278],
] as const;
const WISHES = [
  [0, -70],
  [-14, -64],
  [14, -64],
] as const;
const STAR = "M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z";
const CLOUD = "M-46 8Q-54 -4 -38 -6Q-36 -22 -16 -20Q-2 -34 18 -22Q40 -24 42 -6Q58 -4 50 8Z";

/** A rising wish lantern. */
function Lantern() {
  return (
    <svg className={styles.lantern} viewBox="0 0 40 64" focusable="false">
      <circle className={styles.lanternGlow} cx="20" cy="32" r="19" />
      <path className={styles.lanternString} d="M20 50V62" />
      <path className={styles.lanternBody} d="M9 16Q20 6 31 16L27 48Q20 52 13 48Z" />
      <path className={styles.lanternRib} d="M12 14H28M20 9V50M14 13Q12 30 14 49M26 13Q28 30 26 49" />
      <ellipse className={styles.lanternFlame} cx="20" cy="37" rx="4" ry="7" />
    </svg>
  );
}

/** A soft drifting cloud. */
function Cloud() {
  return (
    <svg className={styles.cloud} viewBox="0 0 120 50" focusable="false">
      <g transform="translate(60 30)">
        <path className={styles.cloudShade} d={CLOUD} transform="translate(0 4)" />
        <path className={styles.cloudBody} d={CLOUD} />
      </g>
    </svg>
  );
}

/** A bird crossing the sky. */
function Bird() {
  return (
    <svg className={styles.bird} viewBox="0 0 30 14" focusable="false">
      <path className={styles.wing} d="M2 8Q8 0 15 8Q22 0 28 8" />
    </svg>
  );
}

/** Full-width sky: wish lanterns rise from the valley, clouds and birds cross the whole section. */
function Sky() {
  return (
    <div className={styles.sky} aria-hidden="true">
      <div className={styles.lanterns}>
        {range(9).map((i) => (
          <Lantern key={i} />
        ))}
      </div>
      <div className={styles.clouds}>
        {range(3).map((i) => (
          <Cloud key={i} />
        ))}
      </div>
      <div className={styles.birds}>
        {range(3).map((i) => (
          <Bird key={i} />
        ))}
      </div>
    </div>
  );
}

/**
 * Bottom: a misty valley that always spans 100% of the width. The centre 1440x300 view is
 * never cropped; mountains, forest, hills and river keep going past it to fill wider screens.
 */
function Valley() {
  return (
    <svg className={styles.landscape} viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <defs>
        <path id="why-pine" d="M0 -78L14 -52H7L20 -30H8L24 -8H7V0H-7V-8H-24L-8 -30H-20L-7 -52H-14Z" />
        <g id="why-forest-back">
          {FOREST_BACK.map(([x, s]) => (
            <use key={x} href="#why-pine" transform={`translate(${x} 0) scale(${s})`} />
          ))}
        </g>
        <g id="why-forest-front">
          {FOREST_FRONT.map(([x, s]) => (
            <use key={x} href="#why-pine" transform={`translate(${x} 0) scale(${s})`} />
          ))}
        </g>
      </defs>

      {TILES.map((t) => (
        <path key={`far-${t}`} className={styles.mountainFar} transform={`translate(${t} 0)`} d="M0 300V130L110 70L200 112L300 52L420 118L520 82L620 112L720 130V300Z" />
      ))}
      {TILES.map((t) => (
        <path key={`mid-${t}`} className={styles.mountainMid} transform={`translate(${t + 360} 0)`} d="M0 300V160L90 118L190 150L290 100L400 152L520 126L640 156L720 160V300Z" />
      ))}

      <g className={styles.mist}>
        {MIST.map(({ cx, cy, rx }) => (
          <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry="12" />
        ))}
      </g>

      {TILES.map((t) => (
        <use key={`fb-${t}`} href="#why-forest-back" className={styles.forestBack} transform={`translate(${t} 200)`} />
      ))}
      {TILES.map((t) => (
        <path key={`hill-${t}`} className={styles.hill} transform={`translate(${t} 0)`} d="M0 215Q180 190 360 215T720 215V300H0Z" />
      ))}
      {TILES.map((t) => (
        <use key={`ff-${t}`} href="#why-forest-front" className={styles.forestFront} transform={`translate(${t} 238)`} />
      ))}

      {/* Meditator with a halo, wishes rising */}
      <g transform="translate(720 213)">
        <circle className={styles.halo} cx="0" cy="-26" r="44" />
        <circle className={styles.haloRing} cx="0" cy="-26" r="58" />
        <g className={styles.sitter}>
          <circle className={styles.head} cx="0" cy="-48" r="9" />
          <path className={styles.body} d="M-9 -38Q0 -42 9 -38Q18 -22 34 -9Q16 2 0 2Q-16 2 -34 -9Q-18 -22 -9 -38Z" />
        </g>
        <g className={styles.wishes}>
          {WISHES.map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <path className={styles.wish} d={STAR} />
            </g>
          ))}
        </g>
      </g>

      {/* River */}
      <rect className={styles.riverBase} x="-2880" y="250" width="7200" height="50" />
      <rect className={styles.river} x="-2880" y="250" width="7200" height="50" />
      <rect className={styles.riverDeep} x="-2880" y="276" width="7200" height="24" />
      <g className={styles.shimmers}>
        {SHIMMER_TILES.map((t) => (
          <path key={t} transform={`translate(${t} 0)`} d="M40 262h60M200 272h70M300 258h40M420 280h50" />
        ))}
      </g>
      {PADS.map(([x, y]) => (
        <ellipse key={x} className={styles.pad} cx={x} cy={y} rx="14" ry="3.5" />
      ))}

      {/* Floating diyas (hover to brighten) */}
      {DIYAS.map(({ x, y }) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <ellipse className={styles.reflection} cx="0" cy="6" rx="20" ry="3.5" />
          <g className={styles.diya}>
            <circle className={styles.flameGlow} cx="0" cy="-14" r="16" />
            <path className={styles.boat} d="M-14 0Q0 10 14 0Q8 -6 -8 -6Z" />
            <path className={styles.flame} d="M0 -8Q-5 -16 0 -26Q5 -16 0 -8Z" />
          </g>
        </g>
      ))}
    </svg>
  );
}

export default function WhyChooseUs() {
  return (
    <section className={`section ${styles.section}`} aria-labelledby="why-choose-us-heading">
      <Sky />

      <div className={`container ${styles.content}`}>
        <div className={styles.bento}>
          <div className={styles.intro}>
            <span className={styles.eyebrow}>
              <Leaf size={16} aria-hidden="true" />
              Why Samachitta
            </span>
            <h2 id="why-choose-us-heading" className={styles.heading}>
              Meditation and Manifestation Courses Built Around Your Real Life
            </h2>
            <p className={styles.lead}>
              Learn online meditation, mindfulness, and manifestation practices that fit your schedule,
              ease everyday stress, and grow into a routine you will actually keep.
            </p>
            <div className={styles.actions}>
              <Link href="/courses" className={styles.ctaMain}>
                Explore Courses
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link href="/book-session" className={styles.ctaGhost}>
                Book a Session
              </Link>
            </div>
          </div>

          {reasons.map(({ icon: Icon, title, description }, i) => (
            <article key={title} className={`${styles.card} ${i >= 4 ? styles.cardWide : ""}`}>
              <span className={styles.badge}>
                <Icon size={24} aria-hidden="true" />
              </span>
              <h3 className={styles.title}>{title}</h3>
              <p className={styles.desc}>{description}</p>
            </article>
          ))}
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

      <Valley />
    </section>
  );
}