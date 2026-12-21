import Link from "next/link";
import {
  ArrowRight, CircleCheck, Compass, Eye, Feather, Flower2, Heart, Leaf, Quote, Sparkles, Sprout, Target, Wind,
  type LucideIcon,
} from "lucide-react";
import styles from "./Introduction.module.css";

interface Item {
  Icon: LucideIcon;
  title: string;
  text: string;
}

const CHIPS = ["No experience needed", "A few minutes a day", "Online across the World"] as const;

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

/* ---------- Scene data (viewBox 1440 x 620) ---------- */
// Footpath that leads to the meditator. Milestones sit on it.
const PATH = "M400 620Q640 600 720 548";

const MARKERS = [
  { x: 510, y: 608, cls: styles.m1 },
  { x: 600, y: 592, cls: styles.m2 },
  { x: 670, y: 572, cls: styles.m3 },
] as const;

const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);
const DAISY_PETALS = [0, 45, 90, 135, 180, 225, 270, 315] as const;
const LOTUS_PETALS = [-60, 60, -30, 30, 0] as const; // outer petals first

// [x, y, kind, scale]
const FLOWERS = [
  [50, 548, "daisy", 1], [135, 574, "tulip", 1.1], [215, 552, "daisy", 0.9], [310, 580, "tulip", 1],
  [395, 556, "daisy", 1.1], [470, 584, "daisy", 0.9], [790, 588, "tulip", 1], [850, 562, "daisy", 0.9],
  [1215, 566, "tulip", 1], [1295, 590, "daisy", 1], [1355, 562, "tulip", 1.1], [1420, 586, "daisy", 0.9],
] as const;

const GRASS = Array.from({ length: 25 }, (_, i) => i * 60 + 20);

// [cx, cy, r] canopy blobs of the bodhi tree
const CANOPY = [[720, 310, 80], [640, 340, 60], [800, 340, 60], [585, 365, 44], [855, 365, 44], [680, 265, 56], [765, 265, 56]] as const;
const CANOPY_LIGHT = [[702, 282, 44], [782, 300, 38], [638, 338, 32], [818, 346, 30]] as const;
const HEARTS = [[560, 392], [598, 410], [650, 400], [790, 400], [842, 410], [880, 392]] as const;

const FIREFLIES = [[200, 470], [330, 490], [520, 500], [900, 500], [1100, 480], [1300, 470], [640, 430], [800, 420]] as const;
const FALLING = [[640, 300], [800, 300], [720, 340], [560, 330], [880, 330], [700, 250]] as const;

// Floating icons spread over the whole section (their positions live in the CSS).
const DRIFT = [Flower2, Leaf, Sparkles, Feather, Sprout, Flower2, Sparkles, Leaf] as const;

const MANDALA_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const STARS = [[330, 50], [470, 130], [560, 40], [880, 60], [980, 150], [1100, 70], [760, 200], [420, 230]] as const;
// [angle, scale] of the leaves that fan out from the corner foliage
const FAN = [[8, 0.9], [26, 1.15], [44, 0.95], [62, 1.1], [80, 0.8]] as const;
// [x, length] of the hanging vines
const VINES = [[60, 250], [125, 180], [190, 120]] as const;

const delay = (i: number) => styles[`d${i % 6}`];

/* ---------- Scene pieces ---------- */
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

function Bird({ x, y, i }: { x: number; y: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className={`${styles.bird} ${delay(i)}`} d="M0 0q7-8 14 0q7-8 14 0" />
    </g>
  );
}

function Butterfly({ x, y, alt }: { x: number; y: number; alt?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={alt ? styles.wanderB : styles.wanderA}>
        <g className={styles.wings}>
          <ellipse className={styles.wing} cx="-5" cy="-3" rx="6" ry="8" transform="rotate(-25 -5 -3)" />
          <ellipse className={styles.wing} cx="5" cy="-3" rx="6" ry="8" transform="rotate(25 5 -3)" />
        </g>
        <rect className={styles.bug} x="-1" y="-8" width="2" height="14" rx="1" />
      </g>
    </g>
  );
}

function Oak({ x, y, scale = 1, gold = false }: { x: number; y: number; scale?: number; gold?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={styles.tree}>
        <rect className={styles.trunk} x="-7" y="0" width="14" height="70" rx="5" />
        <circle className={gold ? styles.goldDark : styles.leafDark} cy="-16" r="42" />
        <circle className={gold ? styles.goldLight : styles.leafLight} cx="-26" cy="6" r="26" />
        <circle className={gold ? styles.goldLight : styles.leafLight} cx="26" cy="6" r="26" />
      </g>
    </g>
  );
}

function Pine({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={styles.tree}>
        <rect className={styles.trunk} x="-4" y="0" width="8" height="14" />
        <path className={styles.leafDark} d="M0-70L24-30H-24ZM0-48L32-4H-32ZM0-26L40 12H-40Z" />
      </g>
    </g>
  );
}

// The large central tree the meditator sits under.
function BodhiTree() {
  return (
    <g>
      <path
        className={styles.trunk}
        d="M688 548C700 530 706 470 702 420C700 395 698 380 694 366H746C742 380 740 395 738 420C734 470 740 530 752 548C735 554 705 554 688 548Z"
      />
      <g className={styles.branches}>
        <path d="M704 400Q660 390 630 350" />
        <path d="M736 400Q780 390 810 350" />
        <path d="M720 380Q714 350 712 330" />
      </g>
      <g className={styles.canopy}>
        {CANOPY.map(([cx, cy, r]) => (
          <circle key={`${cx}-${cy}`} className={styles.leafDark} cx={cx} cy={cy} r={r} />
        ))}
        {CANOPY_LIGHT.map(([cx, cy, r]) => (
          <circle key={`${cx}-${cy}`} className={styles.leafLight} cx={cx} cy={cy} r={r} />
        ))}
        {HEARTS.map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path className={`${styles.heart} ${delay(i)}`} d="M0 0C-5-6-13-1-8 6L0 15L8 6C13-1 5-6 0 0Z" />
          </g>
        ))}
      </g>
    </g>
  );
}

function Flower({ x, y, kind, s, i }: { x: number; y: number; kind: "daisy" | "tulip"; s: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={`${styles.flower} ${delay(i)}`}>
        <path className={styles.stem} d="M0 0Q-5-22 0-46" />
        <path className={styles.stemLeaf} d="M0-14Q-14-18-16-30Q-4-28 0-14Z" />
        {kind === "daisy" ? (
          <g transform="translate(0 -46)">
            {DAISY_PETALS.map((a) => (
              <ellipse key={a} className={styles.petal} cy="-8" rx="3.5" ry="8" transform={`rotate(${a})`} />
            ))}
            <circle className={styles.stamen} r="4.5" />
          </g>
        ) : (
          <path className={styles.tulip} transform="translate(0 -44)" d="M-9-20Q-10-4 0 0Q10-4 9-20L4-13L0-21L-4-13Z" />
        )}
      </g>
    </g>
  );
}

function Lotus({ x, y, i }: { x: number; y: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse className={styles.pad} cx="-28" cy="5" rx="22" ry="5" />
      <ellipse className={styles.pad} cx="30" cy="6" rx="18" ry="4.5" />
      <g className={`${styles.lotus} ${delay(i)}`}>
        {LOTUS_PETALS.map((a) => (
          <ellipse key={a} className={styles.petal} cy="-16" rx="7" ry="17" transform={`rotate(${a})`} />
        ))}
        <circle className={styles.stamen} cy="-12" r="4" />
      </g>
    </g>
  );
}

function Meditator() {
  return (
    <g transform="translate(720 536) scale(1.15)">
      {[0, 2, 4].map((i) => (
        <circle key={i} className={`${styles.breath} ${delay(i)}`} cy="-40" r="34" />
      ))}
      <circle className={styles.aura} cy="-40" r="58" />
      <ellipse className={styles.rock} cy="8" rx="48" ry="12" />
      <ellipse className={styles.rockDark} cy="12" rx="36" ry="7" />
      <g className={styles.figure}>
        <path className={styles.robe} d="M-30 0Q-34-12-12-14H12Q34-12 30 0Q0 8-30 0Z" />
        <path className={styles.robe} d="M-14-12Q-16-42-8-54H8Q16-42 14-12Z" />
        <ellipse className={styles.skin} cy="-12" rx="7" ry="4" />
        <circle className={styles.skin} cy="-66" r="11" />
        <path className={styles.hair} d="M-11-68A11 11 0 0 1 11-68Z" />
      </g>
    </g>
  );
}

/* ---------- Upper decoration ---------- */
// Slowly turning mandala that frames the heading like a halo.
function Mandala() {
  return (
    <svg className={styles.mandala} viewBox="-200 -200 400 400" aria-hidden="true" focusable="false">
      <circle className={styles.mRing} r="190" />
      <circle className={`${styles.mRing} ${styles.mDash}`} r="160" />
      <g className={styles.spinA}>
        {MANDALA_ANGLES.map((a) => (
          <ellipse key={a} className={styles.mPetal} cy="-125" rx="18" ry="50" transform={`rotate(${a})`} />
        ))}
      </g>
      <g className={styles.spinB}>
        {MANDALA_ANGLES.map((a) => (
          <ellipse key={a} className={styles.mPetal} cy="-80" rx="11" ry="30" transform={`rotate(${a + 15})`} />
        ))}
      </g>
      <circle className={styles.mRing} r="52" />
      <circle className={styles.mCore} r="34" />
    </svg>
  );
}

function Vine({ x, len, i }: { x: number; len: number; i: number }) {
  const leaves = Array.from({ length: Math.floor(len / 40) }, (_, k) => k);
  return (
    <g transform={`translate(${x} 0)`}>
      <g className={`${styles.vine} ${delay(i)}`}>
        <path className={styles.vineLine} d={`M0 0Q14 ${len * 0.35} 0 ${len * 0.6}T0 ${len}`} />
        {leaves.map((k) => {
          const side = k % 2 ? 1 : -1;
          const cy = 30 + k * 38;
          return (
            <ellipse
              key={k}
              className={k % 2 ? styles.leafLight : styles.leafDark}
              cx={side * 10}
              cy={cy}
              rx="13"
              ry="5"
              transform={`rotate(${side * 35} ${side * 10} ${cy})`}
            />
          );
        })}
        <circle className={styles.bud} cy={len} r="7" />
      </g>
    </g>
  );
}

// Leaves and hanging vines in the top corners.
function Foliage({ right = false }: { right?: boolean }) {
  return (
    <svg
      className={`${styles.foliage} ${right ? styles.foliageRight : ""}`}
      viewBox="0 0 240 340"
      aria-hidden="true"
      focusable="false"
    >
      {VINES.map(([x, len], i) => (
        <Vine key={x} x={x} len={len} i={i + (right ? 3 : 0)} />
      ))}
      <g className={styles.fan}>
        {FAN.map(([angle, s], i) => (
          <path
            key={angle}
            className={i % 2 ? styles.leafLight : styles.leafDark}
            d="M0 0Q45-26 120 0Q45 26 0 0Z"
            transform={`rotate(${angle}) scale(${s})`}
          />
        ))}
      </g>
    </svg>
  );
}

// Clouds, a flock of birds and twinkles across the top.
function Sky() {
  return (
    <svg className={styles.sky} viewBox="0 0 1440 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <Cloud x={460} y={90} className={styles.driftA} />
      <Cloud x={980} y={130} className={styles.driftB} />
      <Cloud x={730} y={30} className={styles.driftA} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Bird key={i} x={560 + i * 34} y={170 + Math.abs(i - 2) * 14} i={i} />
      ))}
      {STARS.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path className={`${styles.star} ${delay(i)}`} d="M0-7Q1-1 7 0Q1 1 0 7Q-1 1-7 0Q-1-1 0-7Z" />
        </g>
      ))}
    </svg>
  );
}

// Decorative landscape that fills the bottom of the section.
function Background() {
  return (
    <svg
      className={styles.bg}
      viewBox="0 0 1440 620"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="translate(980 270)">
        <g className={styles.sunWrap}>
          <circle className={styles.sunGlow} r="90" />
          <g className={styles.rays}>
            {RAYS.map((a) => (
              <line key={a} y1="-66" y2="-100" transform={`rotate(${a})`} />
            ))}
          </g>
          <circle className={styles.sun} r="46" />
        </g>
      </g>

      <Cloud x={280} y={120} className={styles.driftA} />
      <Cloud x={640} y={70} className={styles.driftB} />
      <Cloud x={1260} y={170} className={styles.driftA} />
      <Bird x={430} y={170} i={0} />
      <Bird x={480} y={146} i={2} />
      <Bird x={1180} y={110} i={4} />

      <path className={styles.mountain} d="M0 400L160 300L280 360L450 250L620 370L760 320L900 380L1080 270L1240 360L1360 310L1440 360V620H0Z" />
      <path className={styles.hillFar} d="M0 440Q200 370 420 420T820 400T1200 410T1440 390V620H0Z" />
      <ellipse className={`${styles.mist} ${styles.mistA}`} cx="300" cy="470" rx="300" ry="24" />
      <ellipse className={`${styles.mist} ${styles.mistB}`} cx="1150" cy="455" rx="280" ry="22" />
      <path className={styles.hill} d="M0 480Q240 430 480 465T900 455T1440 445V620H0Z" />

      <Pine x={110} y={506} scale={1.7} />
      <Oak x={260} y={423} scale={1.5} />
      <Oak x={1260} y={447} scale={1.3} gold />
      <Pine x={1380} y={507} scale={1.4} />

      <path className={styles.meadow} d="M0 540Q360 505 720 535T1440 520V620H0Z" />
      <ellipse className={styles.lake} cx="1040" cy="575" rx="165" ry="17" />
      <ellipse className={styles.lakeDeep} cx="1040" cy="580" rx="110" ry="9" />
      {[0, 3].map((i) => (
        <ellipse key={i} className={`${styles.ripple} ${delay(i)}`} cx="1040" cy="577" rx="50" ry="7" />
      ))}
      <Lotus x={990} y={580} i={0} />
      <Lotus x={1090} y={586} i={3} />

      <BodhiTree />

      <path className={styles.trail} d={PATH} />
      <path className={styles.steps} d={PATH} pathLength="100" />
      {MARKERS.map(({ x, y, cls }) => (
        <g key={cls} transform={`translate(${x} ${y})`}>
          <g className={`${styles.marker} ${cls}`}>
            <circle className={styles.pulse} r="14" />
            <circle className={styles.dot} r="12" />
            <circle className={styles.core} r="5" />
          </g>
        </g>
      ))}
      <circle className={styles.traveler} r="7" />

      <Meditator />

      {FLOWERS.map(([x, y, kind, s], i) => (
        <Flower key={x} x={x} y={y} kind={kind} s={s} i={i} />
      ))}

      <path className={styles.front} d="M0 600Q360 585 720 600T1440 592V620H0Z" />
      {GRASS.map((x, i) => (
        <g key={x} transform={`translate(${x} 606)`}>
          <path className={`${styles.grass} ${delay(i)}`} d="M0 0Q-5-16-10-26M0 0Q0-20 3-30M0 0Q5-16 12-24" />
        </g>
      ))}

      <Butterfly x={420} y={450} />
      <Butterfly x={880} y={480} alt />

      {FIREFLIES.map(([x, y], i) => (
        <circle key={x} className={`${styles.firefly} ${delay(i)}`} cx={x} cy={y} r="3.5" />
      ))}
      {FALLING.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path className={`${i % 2 ? styles.petalFall : styles.leaf} ${delay(i)}`} d="M0 0Q8-10 18 0Q8 10 0 0Z" />
        </g>
      ))}
    </svg>
  );
}

export default function Introduction() {
  return (
    <section className={`section ${styles.section}`} aria-labelledby="introduction-title">
      <Mandala />
      <Sky />
      <Foliage />
      <Foliage right />
      <ul className={styles.drift} aria-hidden="true">
        {DRIFT.map((Icon, i) => (
          <li key={i}><Icon size={32} strokeWidth={1.4} /></li>
        ))}
      </ul>
      <Background />

      <div className={`container ${styles.content}`}>
        <header className={styles.head}>
          <span className="sectionEyebrow">Our Philosophy</span>
          <h2 id="introduction-title" className={`sectionTitle ${styles.title}`}>
            Guided Meditation and Manifestation for a Life That{" "}
            <span className={styles.mark}>Feels Like Yours</span>
          </h2>
          <p className={styles.lead}>
            Busy days can leave you running on autopilot. Mindfulness gives you a way back to calm,
            clarity, and a sense of what you actually want.
          </p>
          <p className={styles.paragraph}>
            At SamaChitta, gentle guided meditation meets grounded mindset coaching. You’ll practice
            easing overwhelm, building emotional resilience, and setting intentions you can act on.
          </p>

          <ul className={styles.chips}>
            {CHIPS.map((chip) => (
              <li key={chip}><CircleCheck size={16} aria-hidden="true" />{chip}</li>
            ))}
          </ul>

          <div className={styles.actions}>
            <Link href="/courses" className={`btnPrimary ${styles.cta}`}>
              Explore Courses
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/about" className={`btnSecondary ${styles.cta}`}>
              Discover My Story
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </header>

        <h3 className={styles.subhead}>What You’ll Practice</h3>
        <ul className={styles.practices}>
          {PRACTICES.map(({ Icon, title, text }) => (
            <li key={title} className={styles.practice}>
              <span className={styles.badge}><Icon size={22} strokeWidth={1.6} aria-hidden="true" /></span>
              <h4>{title}</h4>
              <p>{text}</p>
            </li>
          ))}
        </ul>

        <div className={styles.extras}>
          <blockquote className={styles.quote}>
            <Quote size={26} aria-hidden="true" />
            <p>Manifestation here isn’t wishful thinking. It’s personal growth, one clear choice at a time.</p>
          </blockquote>

          <div className={styles.breathe}>
            <span className={`${styles.badge} ${styles.orb}`}>
              <Flower2 size={22} strokeWidth={1.6} aria-hidden="true" />
            </span>
            <div>
              <h4>Pause and breathe with us</h4>
              <p className={styles.cue} aria-hidden="true">
                <span className={styles.inhale}>Breathe in slowly…</span>
                <span className={styles.exhale}>Let it all go…</span>
              </p>
            </div>
          </div>
        </div>

        <h3 className={styles.subhead}>Your Path</h3>
        <ul className={styles.journey}>
          {PILLARS.map(({ Icon, title, text }, i) => (
            <li key={title} className={`${styles.step} ${styles[`p${i + 1}`]}`}>
              <span className={styles.badge}><Icon size={22} strokeWidth={1.6} aria-hidden="true" /></span>
              <h4>{title}</h4>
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