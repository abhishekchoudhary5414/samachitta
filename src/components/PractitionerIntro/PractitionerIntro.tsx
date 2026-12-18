"use client";

import { memo, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Leaf, Sun, Wind, type LucideIcon } from "lucide-react";
import styles from "./PractitionerIntro.module.css";

type FocusKey = "stillness" | "clarity" | "intention";
type Tone = "toneGold" | "toneGreen" | "toneFoam";
type Lane = "laneFish" | "laneSchool" | "laneTurtle";
type Placement = { x: number; y: number; s: number };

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

/* ---------- Helpers ---------- */
const place = (x: number, y: number, s = 1) => `translate(${x} ${y})${s === 1 ? "" : ` scale(${s})`}`;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** A row of soft, rounded bumps: a distant tree line drawn as a single path. */
const bumps = (x: number, y: number, n: number, w: number, h: number) =>
  `M${x} ${y}${`q${w / 2} ${-h} ${w} 0`.repeat(n)}V${y + 8}H${x}Z`;

/* ---------- Shared shapes ---------- */
const CLOUD = "M0 44Q-2 22 22 22Q28 0 54 6Q74 -8 92 12Q122 8 124 44Z";
const STAR = "M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z";
const SNOW = "M0 0L-20 18L-8 13L0 22L9 12L20 15Z";
const LAKE_CLIP = "practitioner-lake-clip";

/* ---------- Portrait data ---------- */
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);
const PETALS = [-62, -32, 0, 32, 62] as const;
const GLINTS = [
  { y: 276, w: 72 },
  { y: 288, w: 52 },
  { y: 300, w: 32 },
] as const;
const SPARKS = [
  [112, 300],
  [212, 292],
  [160, 262],
  [228, 322],
] as const;

/* ---------- Landscape data ---------- */
const LAKE =
  "M330 428Q360 392 560 388Q760 382 900 388Q1070 392 1110 436Q1120 474 980 488Q720 504 480 490Q310 476 330 428Z";
const LAKE_DEEP = "M420 446Q720 428 1030 448Q990 480 720 488Q460 484 420 446Z";
const MOUNTAINS_FAR =
  "M0 330L140 190L240 270L380 130L520 270L640 210L760 300L900 170L1040 270L1180 150L1320 250L1440 190V440H0Z";
const MOUNTAINS_NEAR =
  "M0 380L120 300L220 350L360 270L500 360L700 330L860 390L980 320L1120 300L1260 360L1440 310V450H0Z";
const GROUND =
  "M0 440Q180 410 340 430Q400 478 520 490Q720 478 920 490Q1060 482 1110 435Q1260 410 1440 438V520H0Z";
const GROUND_FRONT = "M0 494Q360 482 720 506Q1080 482 1440 494V520H0Z";

const TREELINE = bumps(400, 398, 16, 40, 28);
const PORTRAIT_TREELINES = [bumps(0, 266, 4, 16, 18), bumps(256, 266, 4, 16, 18)] as const;

const PEAKS = [
  [380, 130],
  [900, 170],
  [1180, 150],
] as const;

const TREES: readonly (Placement & { kind: "oak" | "birch" })[] = [
  { kind: "oak", x: 40, y: 456, s: 1.7 },
  { kind: "birch", x: 128, y: 462, s: 1.45 },
  { kind: "birch", x: 352, y: 440, s: 0.9 },
  { kind: "oak", x: 1128, y: 442, s: 0.95 },
  { kind: "oak", x: 1250, y: 462, s: 1.5 },
  { kind: "birch", x: 1340, y: 458, s: 1.7 },
  { kind: "oak", x: 1424, y: 454, s: 1.25 },
];

/* Canopies are clusters of overlapping blobs in three tones: shadow, body and sunlit. */
const OAK_LEAVES = [
  ["leafDark", -32, -66, 24],
  ["leafDark", 32, -68, 24],
  ["leafDark", 0, -96, 32],
  ["leafDark", -8, -70, 30],
  ["leafDark", 16, -72, 26],
  ["leafMid", -24, -84, 19],
  ["leafMid", 22, -88, 20],
  ["leafMid", 0, -112, 20],
  ["leafLight", -14, -102, 11],
  ["leafLight", 14, -98, 10],
  ["leafLight", -28, -90, 8],
] as const;

const BIRCH_LEAVES = [
  ["leafDark", 0, -96, 20, 36],
  ["leafDark", -13, -80, 13, 22],
  ["leafDark", 13, -82, 13, 22],
  ["leafMid", -6, -104, 12, 24],
  ["leafMid", 9, -98, 11, 20],
  ["leafLight", -3, -112, 6, 12],
] as const;

const REEDS = [
  { x: 352, y: 452, h: 46 },
  { x: 368, y: 456, h: 60 },
  { x: 1092, y: 450, h: 52 },
  { x: 1108, y: 456, h: 40 },
] as const;

const TUFTS = [70, 170, 290, 400, 1090, 1160, 1300, 1390] as const;
const FLOWERS = [
  [150, 490],
  [330, 496],
  [1100, 492],
  [1300, 490],
] as const;
const FIREFLIES = [
  [300, 400],
  [460, 420],
  [620, 360],
  [880, 350],
  [1040, 400],
  [1200, 380],
] as const;

/* ---------- Sky data ---------- */
const SKY_CLOUDS: readonly Placement[] = [
  { x: 160, y: 70, s: 1 },
  { x: 760, y: 140, s: 0.8 },
  { x: 1240, y: 40, s: 0.6 },
];
const BIRDS = [
  { x: 90, y: 170 },
  { x: 150, y: 200 },
] as const;

/* ---------- Small building blocks ---------- */
function Fish({ x, y, s, tone }: Placement & { tone: Tone }) {
  return (
    <g transform={place(x, y, s)}>
      <g className={styles.fishWrap}>
        <path className={`${styles.tail} ${styles[tone]}`} d="M2 0L-13 -7V7Z" />
        <path className={`${styles.fish} ${styles[tone]}`} d="M0 0Q14 -10 30 0Q14 10 0 0Z" />
        <circle className={styles.eye} cx="23" cy="-1.5" r="1.6" />
      </g>
    </g>
  );
}

/** Moves its children back and forth along a lane and turns around at each end. */
function Swimmer({ x, y, lane, children }: { x: number; y: number; lane: Lane; children: ReactNode }) {
  return (
    <g transform={place(x, y)}>
      <g className={`${styles.swimmer} ${styles[lane]}`}>{children}</g>
    </g>
  );
}

function LeapFish({ x, y }: { x: number; y: number }) {
  return (
    <g transform={place(x, y)}>
      <g className={styles.leap}>
        <path className={`${styles.fish} ${styles.toneGold}`} d="M0 0Q8 -6 18 0Q8 6 0 0Z" />
        <path className={`${styles.tail} ${styles.toneGold}`} d="M1 0L-8 -4V4Z" />
      </g>
    </g>
  );
}

function Turtle() {
  return (
    <g className={styles.turtle}>
      <path className={styles.flipperBack} d="M-14 4Q-24 18 -36 20Q-32 8 -20 2Z" />
      <path className={styles.turtleLimb} d="M-26 0L-38 5L-24 5Z" />
      <path className={styles.shell} d="M-28 0Q-26 -24 0 -24Q26 -24 30 0Q0 9 -28 0Z" />
      <path className={styles.scutes} d="M-16 -5Q0 -15 16 -5M0 -22V1M-22 -2Q-14 -12 -9 -20M22 -2Q14 -12 9 -20" />
      <ellipse className={styles.turtleLimb} cx="38" cy="-2" rx="11" ry="7.5" />
      <circle className={styles.eye} cx="42" cy="-4" r="1.6" />
      <path className={styles.flipperFront} d="M12 3Q30 18 46 26Q28 30 6 7Z" />
    </g>
  );
}

function Lotus({ x, y, s }: Placement) {
  return (
    <g transform={place(x, y, s)}>
      <ellipse className={styles.pad} cx="0" cy="3" rx="32" ry="7" />
      <g className={styles.petals}>
        {PETALS.map((a) => (
          <path key={a} className={styles.petal} transform={`rotate(${a})`} d="M0 0C-9 -10 -9 -26 0 -38C9 -26 9 -10 0 0Z" />
        ))}
      </g>
      <circle className={styles.lotusCore} cx="0" cy="-8" r="4" />
    </g>
  );
}

/** A broad deciduous tree: tapered trunk with branches, then a layered, lumpy crown. */
function Oak({ x, y, s }: Placement) {
  return (
    <g transform={place(x, y, s)}>
      <path
        className={styles.trunk}
        d="M-9 0Q-4 -22 -6 -46L-24 -64L-19 -68L-4 -56L-2 -80H3L4 -58L19 -72L24 -67L7 -46Q5 -22 10 0Z"
      />
      <g className={styles.canopy}>
        {OAK_LEAVES.map(([tone, cx, cy, r]) => (
          <circle key={`${cx}${cy}`} className={styles[tone]} cx={cx} cy={cy} r={r} />
        ))}
      </g>
    </g>
  );
}

/** A slim birch: pale trunk with dark bark marks and a tall, oval crown. */
function Birch({ x, y, s }: Placement) {
  return (
    <g transform={place(x, y, s)}>
      <path className={styles.birchTrunk} d="M-5 0L-3 -92H3L5 0Z" />
      <path className={styles.birchMarks} d="M-4 -12h5M-3 -30h6M-3 -48h4M-2 -66h5M-1 -80h3" />
      <path className={styles.birchBranch} d="M0 -60L-14 -80M0 -70L12 -88" />
      <g className={styles.canopy}>
        {BIRCH_LEAVES.map(([tone, cx, cy, rx, ry]) => (
          <ellipse key={`${cx}${cy}`} className={styles[tone]} cx={cx} cy={cy} rx={rx} ry={ry} />
        ))}
      </g>
    </g>
  );
}

function Deer({ antlers = false }: { antlers?: boolean }) {
  return (
    <g>
      <path className={styles.legs} d="M-28 -32V0M-18 -30V0M20 -30V0M30 -32V0" />
      <ellipse className={styles.hide} cx="0" cy="-42" rx="38" ry="17" />
      <ellipse className={styles.rumpPatch} cx="-38" cy="-50" rx="4" ry="6" />
      {[-14, -2, 10].map((cx, i) => (
        <circle key={cx} className={styles.spot} cx={cx} cy={[-48, -52, -47][i]} r="2" />
      ))}
      <g className={styles.grazeHead}>
        <path className={styles.hide} d="M24 -48Q38 -70 44 -82L56 -76Q50 -56 40 -38Z" />
        <ellipse className={styles.hide} cx="56" cy="-80" rx="12" ry="7.5" transform="rotate(20 56 -80)" />
        <path className={styles.hide} d="M46 -84L40 -96L53 -88Z" />
        {antlers && <path className={styles.antler} d="M50 -86L46 -106M48 -97L40 -102M49 -92L57 -103" />}
        <circle className={styles.eye} cx="60" cy="-83" r="1.5" />
        <circle className={styles.eye} cx="67" cy="-78" r="1.5" />
      </g>
    </g>
  );
}

function Rabbit() {
  return (
    <g className={styles.hopper}>
      <ellipse className={styles.fur} cx="0" cy="-12" rx="17" ry="11" />
      <circle className={styles.fur} cx="-17" cy="-14" r="4.5" />
      <circle className={styles.fur} cx="16" cy="-21" r="8" />
      <ellipse className={styles.fur} cx="13" cy="-37" rx="3" ry="10" transform="rotate(-8 13 -37)" />
      <ellipse className={styles.fur} cx="21" cy="-36" rx="3" ry="10" transform="rotate(10 21 -36)" />
      <circle className={styles.eye} cx="20" cy="-23" r="1.4" />
    </g>
  );
}

function Butterfly({ x, y }: { x: number; y: number }) {
  return (
    <g transform={place(x, y)}>
      <g className={styles.meander}>
        <g className={styles.wings}>
          <ellipse cx="-5" cy="-3" rx="6" ry="8" transform="rotate(-20 -5 -3)" />
          <ellipse cx="5" cy="-3" rx="6" ry="8" transform="rotate(20 5 -3)" />
        </g>
      </g>
    </g>
  );
}

/* ---------- Scenes (static, so they are memoized and never re-render on focus change) ---------- */

/** The guide's portrait: a sunrise meditation on a rock in a mountain lake, responding to the chosen focus. */
const PortraitScene = memo(function PortraitScene() {
  return (
    <svg className={styles.scene} viewBox="0 0 320 400" aria-hidden="true" focusable="false">
      <g className={styles.sun}>
        <circle className={styles.sunGlow} cx="160" cy="120" r="78" />
        <g className={styles.rays}>
          {RAYS.map((a) => (
            <line key={a} className={styles.ray} x1="160" y1="68" x2="160" y2="54" transform={`rotate(${a} 160 120)`} />
          ))}
        </g>
        <circle className={styles.sunCore} cx="160" cy="120" r="32" />
      </g>

      <g transform={place(26, 62, 0.5)}>
        <path className={`${styles.cloud} ${styles.cloudSlow}`} d={CLOUD} />
      </g>
      <g transform={place(206, 96, 0.4)}>
        <path className={styles.cloud} d={CLOUD} />
      </g>

      <path className={styles.mountainFar} d="M0 258L64 176L112 224L184 150L262 226L320 190V400H0Z" />
      <path className={styles.snow} transform={place(184, 150)} d={SNOW} />
      <path className={styles.snow} transform={place(64, 176)} d={SNOW} />

      <g className={styles.treeline}>
        {PORTRAIT_TREELINES.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>

      <path className={styles.lake} d="M0 262H320V400H0Z" />
      <path className={styles.lakeDeep} d="M0 332Q160 318 320 332V400H0Z" />

      <g className={styles.glints}>
        {GLINTS.map(({ y, w }) => (
          <line key={y} className={styles.glint} x1={160 - w / 2} x2={160 + w / 2} y1={y} y2={y} />
        ))}
      </g>

      <LeapFish x={50} y={304} />

      <g className={styles.ripples}>
        {range(3).map((i) => (
          <ellipse key={i} cx="160" cy="334" rx="66" ry="8" />
        ))}
      </g>

      <g transform={place(160, 338, 0.6)}>
        <circle className={styles.aura} cx="0" cy="-36" r="74" />
        <path className={styles.rock} d="M-80 46Q-70 6 -20 0H24Q72 6 86 46Q40 58 0 58T-80 46Z" />
        <path className={styles.rockShade} d="M-70 42Q0 54 76 42Q70 54 0 58T-70 42Z" />
        <g className={styles.figure}>
          <path className={styles.legsSeated} d="M-52 4Q-30 -16 0 -16Q30 -16 52 4Q28 14 0 14Q-28 14 -52 4Z" />
          {/* Long hair falling behind the shoulders */}
          <path className={styles.hair} d="M-18 -66C-21 -92 21 -92 18 -66C23 -52 21 -36 15 -28L-15 -28C-21 -36 -23 -52 -18 -66Z" />
          <path className={styles.torso} d="M-22 -8Q-22 -46 0 -52Q22 -46 22 -8Q0 0 -22 -8Z" />
          <path className={styles.arm} d="M-18 -38Q-32 -20 -28 -4M18 -38Q32 -20 28 -4" />
          <circle className={styles.skin} cx="-28" cy="-3" r="4" />
          <circle className={styles.skin} cx="28" cy="-3" r="4" />
          <circle className={styles.skin} cx="0" cy="-66" r="14" />
          {/* Side-parted fringe and two strands framing the face */}
          <path className={styles.hair} d="M-15 -63C-18 -87 18 -91 15 -63C11 -72 5 -77 -2 -79C-6 -72 -11 -67 -15 -63Z" />
          <path className={styles.strand} d="M-14 -66Q-18 -48 -13 -34M14 -66Q18 -48 13 -34" />
        </g>
      </g>

      <g className={styles.sparks}>
        {SPARKS.map(([x, y]) => (
          <g key={x} transform={place(x, y)}>
            <path className={styles.spark} d={STAR} />
          </g>
        ))}
      </g>

      <Lotus x={58} y={372} s={0.8} />
      <Lotus x={264} y={380} s={0.7} />
    </svg>
  );
});

/** Top background: sun glow, drifting clouds and gliding birds. Scales with the page and is never cropped. */
const Sky = memo(function Sky() {
  return (
    <svg className={styles.sky} viewBox="0 0 1440 320" aria-hidden="true" focusable="false">
      <circle className={styles.skySun} cx="1180" cy="110" r="90" />
      <g className={styles.clouds}>
        {SKY_CLOUDS.map(({ x, y, s }) => (
          <g key={x} transform={place(x, y, s)}>
            <path className={`${styles.cloud} ${styles.skyCloud}`} d={CLOUD} />
          </g>
        ))}
      </g>
      <g className={styles.birds}>
        {BIRDS.map(({ x, y }) => (
          <g key={x} transform={place(x, y)}>
            <path className={styles.bird} d="M0 0Q9 -9 18 0Q27 -9 36 0" />
          </g>
        ))}
      </g>
    </svg>
  );
});

/** Bottom background: mountains, woodland, a lake with fish and a turtle, plus a deer, fawn and rabbit on the shore. */
const Landscape = memo(function Landscape() {
  return (
    <svg className={styles.landscape} viewBox="0 110 1440 410" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={LAKE_CLIP}>
          <path d={LAKE} />
        </clipPath>
      </defs>

      <path className={styles.mountainFar} d={MOUNTAINS_FAR} />
      {PEAKS.map(([x, y]) => (
        <path key={x} className={styles.snow} transform={place(x, y)} d={SNOW} />
      ))}
      <path className={styles.mountainNear} d={MOUNTAINS_NEAR} />

      <path className={styles.treeline} d={TREELINE} />

      <path className={styles.lake} d={LAKE} />
      <path className={styles.lakeDeep} d={LAKE_DEEP} />

      <g className={styles.glints}>
        <line className={styles.glint} x1="660" x2="780" y1="404" y2="404" />
        <line className={styles.glint} x1="690" x2="770" y1="418" y2="418" />
        <line className={styles.glint} x1="710" x2="760" y1="432" y2="432" />
      </g>

      <g className={styles.ripples}>
        {range(3).map((i) => (
          <ellipse key={i} cx="720" cy="452" rx="70" ry="9" />
        ))}
      </g>

      <g clipPath={`url(#${LAKE_CLIP})`}>
        <Lotus x={500} y={452} s={0.7} />
        <Lotus x={880} y={430} s={0.5} />
        <Lotus x={940} y={466} s={0.8} />

        <Swimmer x={560} y={436} lane="laneFish">
          <Fish x={0} y={0} s={1.3} tone="toneGold" />
          <Fish x={-40} y={14} s={1} tone="toneGold" />
        </Swimmer>
        <Swimmer x={900} y={414} lane="laneSchool">
          <Fish x={0} y={0} s={1.2} tone="toneFoam" />
          <Fish x={-38} y={12} s={1} tone="toneGreen" />
          <Fish x={-70} y={-6} s={0.9} tone="toneFoam" />
        </Swimmer>
        <Swimmer x={760} y={460} lane="laneTurtle">
          <Turtle />
        </Swimmer>
        <LeapFish x={640} y={440} />
      </g>

      <path className={styles.ground} d={GROUND} />

      <g className={styles.reeds}>
        {REEDS.map(({ x, y, h }) => (
          <g key={x} transform={place(x, y)}>
            <g className={styles.reed}>
              <path className={styles.reedStem} d={`M0 0Q-3 ${-h / 2} 2 ${-h}`} />
              <ellipse className={styles.reedTop} cx="2" cy={-h} rx="3" ry="8" />
            </g>
          </g>
        ))}
      </g>

      <g className={styles.trees}>
        {TREES.map(({ kind, ...t }) => (kind === "oak" ? <Oak key={t.x} {...t} /> : <Birch key={t.x} {...t} />))}
      </g>

      <path className={styles.groundFront} d={GROUND_FRONT} />

      <g className={styles.tufts}>
        {TUFTS.map((x) => (
          <g key={x} transform={place(x, 488)}>
            <path className={styles.tuft} d="M0 0Q-4 -14 -8 -20M0 0Q0 -16 2 -24M0 0Q4 -14 10 -18" />
          </g>
        ))}
        {FLOWERS.map(([x, y]) => (
          <g key={x} transform={place(x, y)}>
            <path className={styles.tuft} d="M0 0V-14" />
            <circle className={styles.flower} cx="0" cy="-16" r="3.5" />
          </g>
        ))}
      </g>

      <g transform={place(230, 478)}>
        <Deer antlers />
      </g>
      <g className={styles.fawn} transform={place(310, 482, 0.55)}>
        <Deer />
      </g>
      <g transform={place(1190, 480)}>
        <Rabbit />
      </g>

      <Butterfly x={200} y={380} />
      <Butterfly x={1170} y={370} />

      <g className={styles.fireflies}>
        {FIREFLIES.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3" />
        ))}
      </g>
    </svg>
  );
});

export default function PractitionerIntro() {
  const [focus, setFocus] = useState<FocusKey>("stillness");
  const active = focusAreas.find((f) => f.key === focus) ?? focusAreas[0];

  return (
    <section
      className={`section ${styles.section}`}
      data-focus={focus}
      aria-labelledby="practitioner-intro-heading"
    >
      <Sky />

      <div className={`container ${styles.grid}`}>
        <div className={styles.portraitWrap}>
          <figure className={styles.portrait}>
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
                  onPointerEnter={(e) => e.pointerType === "mouse" && setFocus(key)}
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

      <Landscape />
    </section>
  );
}