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

/* Terrain is tiled well past the 1440-wide viewBox so it always spans 100% of the width. */
const TILES = range(7).map((i) => (i - 2) * 720);
const SHIMMER_TILES = range(9).map((i) => (i - 3) * 480);

/* A soft, rounded tree line far away: overlapping crowns, tiled every 720 units. */
const BACK_SIZES = [1, 1.25, 0.9, 1.15, 0.8, 1.3];
const TREELINE = range(12).map((i) => [30 + i * 60, BACK_SIZES[i % 6]] as const);

const LAKE = "M0 252Q90 246 180 252T360 252T540 252T720 252V300H0Z";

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
const LOTUSES = [
  { x: 250, y: 284 },
  { x: 470, y: 278 },
  { x: 970, y: 280 },
  { x: 1150, y: 286 },
] as const;
const LOTUS_PETALS = [-70, -35, 0, 35, 70] as const;
const WISHES = [
  [0, -70],
  [-14, -64],
  [14, -64],
] as const;

const STAR = "M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z";
const CLOUD = "M-46 8Q-54 -4 -38 -6Q-36 -22 -16 -20Q-2 -34 18 -22Q40 -24 42 -6Q58 -4 50 8Z";

/* Foliage blobs as [x, y, rx, ry?]; a missing ry makes a circle. */
type Blob = readonly [number, number, number, number?];
const OAK_LEAVES: Record<"dark" | "mid" | "light", readonly Blob[]> = {
  dark: [[0, -160, 54], [-52, -140, 40], [52, -142, 42], [-34, -190, 38], [36, -194, 40], [0, -212, 34]],
  mid: [[-6, -166, 44], [-46, -146, 30], [48, -150, 32], [-30, -196, 28], [34, -198, 30], [2, -218, 24]],
  light: [[-24, -186, 22], [14, -212, 16], [-52, -152, 14], [30, -176, 14]],
};
const BIRCH_LEAVES: Record<"dark" | "mid" | "light", readonly Blob[]> = {
  dark: [[0, -158, 34, 44], [-22, -136, 22, 28], [24, -138, 22, 28], [0, -190, 22, 24]],
  mid: [[-4, -164, 26, 36], [-18, -140, 15, 20], [20, -142, 15, 20], [0, -192, 14, 16]],
  light: [[-12, -178, 10, 16], [10, -150, 8, 12]],
};

const BLOSSOM_LEAVES: Record<"dark" | "mid" | "light", readonly Blob[]> = {
  dark: [[0, -120, 44, 34], [-40, -100, 28, 22], [40, -102, 28, 22], [-20, -145, 28, 22], [24, -146, 28, 22]],
  mid: [[-4, -126, 34, 26], [-32, -104, 20, 16], [34, -106, 20, 16], [0, -152, 22, 16]],
  light: [[-22, -130, 7], [14, -142, 8], [-44, -106, 6], [38, -112, 7], [0, -112, 6], [22, -126, 6], [-10, -158, 6], [-30, -150, 5], [46, -132, 5]],
};

/* A few trees frame the valley on both sides and leave the centre open: kind, x, scale. */
const TREES = [
  { kind: "oak", x: -150, s: 0.9 },
  { kind: "oak", x: 90, s: 0.9 },
  { kind: "birch", x: 235, s: 0.8 },
  { kind: "blossom", x: 360, s: 0.7 },
  { kind: "blossom", x: 1080, s: 0.7 },
  { kind: "birch", x: 1205, s: 0.8 },
  { kind: "oak", x: 1350, s: 0.9 },
  { kind: "oak", x: 1590, s: 0.9 },
] as const;

/* A few wild flowers in two small groups: x, y, scale, petal colour. */
const FLOWERS = [
  { x: 150, y: 244, s: 1.4, tone: "petalGold" },
  { x: 176, y: 246, s: 1.1, tone: "petalWhite" },
  { x: 300, y: 244, s: 1.3, tone: "petalWhite" },
  { x: 326, y: 246, s: 1.5, tone: "petalGold" },
  { x: 430, y: 244, s: 1.2, tone: "petalGold" },
  { x: 1010, y: 244, s: 1.3, tone: "petalWhite" },
  { x: 1040, y: 246, s: 1.5, tone: "petalGold" },
  { x: 1160, y: 244, s: 1.2, tone: "petalGold" },
  { x: 1290, y: 245, s: 1.4, tone: "petalWhite" },
  { x: 1318, y: 244, s: 1.1, tone: "petalGold" },
] as const;
const PETAL_ANGLES = [0, 72, 144, 216, 288] as const;

/* ---------- Sky ---------- */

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

/** A glowing morning sun with slowly turning rays. */
function Sun() {
  return (
    <svg className={styles.sun} viewBox="0 0 120 120" focusable="false">
      <circle className={styles.sunGlow} cx="60" cy="60" r="58" />
      <circle className={styles.sunRays} cx="60" cy="60" r="44" />
      <circle className={styles.sunCore} cx="60" cy="60" r="24" />
    </svg>
  );
}

/** Full-width sky: sun, wish lanterns, clouds and birds cross the whole section. */
function Sky() {
  return (
    <div className={styles.sky} aria-hidden="true">
      <Sun />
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

/* ---------- Trees ---------- */

function Blobs({ items, className }: { items: readonly Blob[]; className: string }) {
  return (
    <g className={className}>
      {items.map(([x, y, rx, ry]) => (
        <ellipse key={`${x},${y}`} cx={x} cy={y} rx={rx} ry={ry ?? rx} />
      ))}
    </g>
  );
}

/** A broad oak: forked trunk, three layers of foliage that sway and rustle in the wind. */
function Oak() {
  return (
    <>
      <ellipse className={styles.treeShadow} cx="0" cy="2" rx="46" ry="6" />
      <path
        className={styles.trunk}
        d="M-17 2C-12 -22 -10 -52 -9 -82L-10 -100L-34 -128L-29 -132L-8 -112L-5 -160H5L6 -110L28 -138L33 -134L10 -98L10 -80C11 -52 13 -22 19 2Z"
      />
      <path className={styles.bark} d="M-4 -4C-4 -30 -3 -60 -3 -90M5 -4C5 -30 4 -60 4 -88" />
      <g className={styles.canopy}>
        <Blobs items={OAK_LEAVES.dark} className={styles.leavesDark} />
        <g className={styles.rustle}>
          <Blobs items={OAK_LEAVES.mid} className={styles.leavesMid} />
        </g>
        <Blobs items={OAK_LEAVES.light} className={styles.leavesLight} />
      </g>
    </>
  );
}

/** A slender birch with pale bark and a light, airy crown. */
function Birch() {
  return (
    <>
      <ellipse className={styles.treeShadow} cx="0" cy="2" rx="22" ry="4" />
      <path className={styles.birchTrunk} d="M-5 2L-3 -90L-16 -128L-13 -130L-2 -110L-1 -150L3 -150L4 -108L16 -134L19 -131L5 -92L6 2Z" />
      <path className={styles.birchMark} d="M-4 -20H2M-3 -48H3M-4 -70H2" />
      <g className={styles.canopy}>
        <Blobs items={BIRCH_LEAVES.dark} className={styles.leavesDark} />
        <g className={styles.rustle}>
          <Blobs items={BIRCH_LEAVES.mid} className={styles.leavesMid} />
        </g>
        <Blobs items={BIRCH_LEAVES.light} className={styles.leavesLight} />
      </g>
    </>
  );
}

/** A round blossom tree: a short curved trunk and a crown dotted with golden flowers. */
function Blossom() {
  return (
    <>
      <ellipse className={styles.treeShadow} cx="0" cy="2" rx="34" ry="5" />
      <path className={styles.trunk} d="M-8 2C-6 -20 -5 -40 -4 -60L-18 -90L-14 -93L-2 -76L0 -110H5L4 -76L18 -98L22 -95L6 -58C7 -38 8 -18 12 2Z" />
      <g className={styles.canopy}>
        <Blobs items={BLOSSOM_LEAVES.dark} className={styles.leavesDark} />
        <g className={styles.rustle}>
          <Blobs items={BLOSSOM_LEAVES.mid} className={styles.leavesMid} />
        </g>
        <Blobs items={BLOSSOM_LEAVES.light} className={styles.blossoms} />
      </g>
    </>
  );
}

const TREE_BY_KIND = { oak: Oak, birch: Birch, blossom: Blossom } as const;

/** A small wild flower that nods in the breeze. */
function Flower({ tone }: { tone: "petalGold" | "petalWhite" }) {
  return (
    <g className={styles.flower}>
      <path className={styles.stem} d="M0 0Q-2 -8 0 -16" />
      <path className={styles.flowerLeaf} d="M-1 -6Q-7 -10 -10 -8Q-6 -3 -1 -6Z" />
      <g transform="translate(0 -16)">
        {PETAL_ANGLES.map((r) => (
          <ellipse key={r} className={styles[tone]} transform={`rotate(${r})`} cx="0" cy="-4" rx="2.6" ry="4" />
        ))}
        <circle className={styles.flowerCore} r="2" />
      </g>
    </g>
  );
}

/* ---------- Valley ---------- */

/**
 * Bottom: a misty valley that always spans 100% of the width. The centre 1440x300 view is
 * never cropped; mountains, forest, hills and lake keep going past it to fill wider screens.
 */
function Valley() {
  return (
    <svg className={styles.landscape} viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <defs>
        <g id="why-treeline">
          {TREELINE.map(([x, s]) => (
            <ellipse key={x} cx={x} cy={-30 * s} rx={34 * s} ry={36 * s} />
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
        <use key={`fb-${t}`} href="#why-treeline" className={styles.forestBack} transform={`translate(${t} 200)`} />
      ))}
      {TILES.map((t) => (
        <path key={`hill-${t}`} className={styles.hill} transform={`translate(${t} 0)`} d="M0 215Q180 190 360 215T720 215V300H0Z" />
      ))}

      {/* A few trees framing the valley, swaying in the breeze */}
      <g className={styles.trees}>
        {TREES.map(({ kind, x, s }) => {
          const Tree = TREE_BY_KIND[kind];
          return (
            <g key={x} transform={`translate(${x} 240) scale(${s})`}>
              <Tree />
            </g>
          );
        })}
      </g>

      {/* Wild flowers */}
      <g className={styles.flowers}>
        {FLOWERS.map(({ x, y, s, tone }) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <Flower tone={tone} />
          </g>
        ))}
      </g>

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

      {/* Lake with lotus flowers */}
      {TILES.map((t) => (
        <path key={`lakebase-${t}`} className={styles.lakeBase} transform={`translate(${t} 0)`} d={LAKE} />
      ))}
      {TILES.map((t) => (
        <path key={`lake-${t}`} className={styles.lake} transform={`translate(${t} 0)`} d={LAKE} />
      ))}
      <rect className={styles.lakeDeep} x="-1440" y="276" width="4320" height="24" />
      <g className={styles.shimmers}>
        {SHIMMER_TILES.map((t) => (
          <path key={t} transform={`translate(${t} 0)`} d="M40 262h60M200 272h70M300 258h40M420 280h50" />
        ))}
      </g>
      {LOTUSES.map(({ x, y }) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className={styles.lotus}>
            <ellipse className={styles.lotusPad} cx="0" cy="0" rx="18" ry="4" />
            {LOTUS_PETALS.map((r) => (
              <path key={r} className={styles.lotusPetal} transform={`rotate(${r})`} d="M0 0Q-7 -8 0 -20Q7 -8 0 0Z" />
            ))}
          </g>
        </g>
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

/** A butterfly whose wings beat; hover it to make it flutter faster. */
function Butterfly() {
  return (
    <svg className={styles.butterfly} viewBox="0 0 40 32" focusable="false">
      <g className={styles.wings}>
        <path className={styles.wingUpper} d="M20 14C16 2 4 0 2 8C0 15 10 19 20 16Z" />
        <path className={styles.wingUpper} d="M20 14C24 2 36 0 38 8C40 15 30 19 20 16Z" />
        <path className={styles.wingLower} d="M20 16C12 18 6 24 10 29C14 32 19 25 20 18Z" />
        <path className={styles.wingLower} d="M20 16C28 18 34 24 30 29C26 32 21 25 20 18Z" />
        <circle className={styles.wingSpot} cx="10" cy="8" r="2.2" />
        <circle className={styles.wingSpot} cx="30" cy="8" r="2.2" />
      </g>
      <path className={styles.feeler} d="M20 12Q17 6 14 5M20 12Q23 6 26 5" />
      <ellipse className={styles.butterflyBody} cx="20" cy="18" rx="1.6" ry="7" />
    </svg>
  );
}

/** Butterflies travel from flower to flower across the valley. */
function Meadow() {
  return (
    <div className={styles.meadow} aria-hidden="true">
      {range(5).map((i) => (
        <Butterfly key={i} />
      ))}
    </div>
  );
}

export default function WhyChooseUs() {
  return (
    <section className={`section ${styles.section}`} aria-labelledby="why-choose-us-heading">
      <Sky />

      <div className={`container ${styles.content}`}>
        <header className={styles.header}>
          <span className={styles.eyebrow}>
            <Leaf size={16} aria-hidden="true" />
            Why SamaChitta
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
        </header>

        <div className={styles.grid}>
          {reasons.map(({ icon: Icon, title, description }, i) => (
            <article key={title} className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.badge}>
                  <Icon size={24} aria-hidden="true" />
                </span>
                <span className={styles.index} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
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
      <Meadow />
    </section>
  );
}