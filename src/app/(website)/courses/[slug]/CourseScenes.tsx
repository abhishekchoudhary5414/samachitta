import styles from "./courseDetail.module.css";

/* ---------- Procedural helpers (deterministic, so server output is stable) ---------- */
const rng = (seed: number) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

/** Jagged mountain ridgeline built from layered noise. */
function ridgePoints(seed: number, base: number, amp: number, step: number, rough: number) {
  const r = rng(seed);
  const pts: string[] = [];
  for (let x = 0; x <= 1440; x += step) {
    const t = x / 1440;
    const mass = 0.5 + 0.28 * Math.sin(t * 7.1 + seed) + 0.22 * Math.sin(t * 15.3 + seed * 2.3);
    const y = base - amp * mass - (r() - 0.5) * amp * rough;
    pts.push(`${x} ${y.toFixed(1)}`);
  }
  return pts;
}
const ridgeFill = (pts: string[], bottom: number) => `M${pts.join("L")}V${bottom}H0Z`;

/** Conifer treeline silhouette: a row of spiky tops between x0 and x1. */
function treeline(seed: number, base: number, hMin: number, hMax: number, step: number, x0 = -20, x1 = 1460) {
  const r = rng(seed);
  let d = `M${x0} ${base}`;
  for (let x = x0; x < x1; x += step) {
    const h = hMin + (hMax - hMin) * r();
    d += `L${x + step * 0.5} ${(base - h).toFixed(1)}L${x + step} ${(base - h * 0.22).toFixed(1)}`;
  }
  return `${d}V${base + 80}H${x0}Z`;
}

/** Seamless wave line, 4 periods wide so a layer can slide by exactly two. */
const waveLine = (base: number, amp: number) =>
  `M0 ${base}Q180 ${base - amp} 360 ${base}` +
  Array.from({ length: 7 }, (_, i) => `T${720 + i * 360} ${base}`).join("");

/** Irregular stone: origin at its base centre. */
const stonePath = (w: number, h: number) =>
  `M${-w} 0Q${-w * 1.05} ${-h * 0.8} ${-w * 0.6} ${-h}Q0 ${-h * 1.2} ${w * 0.6} ${-h}Q${w * 1.05} ${-h * 0.8} ${w} 0Q0 ${h * 0.4} ${-w} 0Z`;

const PETAL = "M0 0C-9 -10 -9 -26 0 -38C9 -26 9 -10 0 0Z";
const PETAL_SHORT = "M0 0C-8 -8 -8 -21 0 -30C8 -21 8 -8 0 0Z";
const PETAL_ANGLES = [-62, -32, 0, 32, 62] as const;

/* ---------- Scene data ---------- */
const LAKE_Y = 262;

const FAR = ridgePoints(3, 190, 120, 20, 0.35);
const MID = ridgePoints(8, 222, 85, 16, 0.5);
const NEAR = ridgePoints(15, 248, 50, 14, 0.6);
const FAR_D = ridgeFill(FAR, 300);
const MID_D = ridgeFill(MID, 300);
const NEAR_D = ridgeFill(NEAR, 300);
const FOREST_BACK = treeline(21, 258, 16, 40, 12);
const FOREST_LEFT = treeline(33, 282, 46, 104, 22, -30, 400);
const FOREST_RIGHT = treeline(47, 282, 40, 96, 22, 1050, 1470);

const MEADOW_FAR = ridgeFill(ridgePoints(31, 138, 58, 20, 0.3), 240);
const MEADOW_MID = ridgeFill(ridgePoints(37, 172, 42, 16, 0.4), 240);
const MEADOW_TREES = treeline(41, 178, 10, 30, 10);

const CLOUDS = [
  { x: 120, y: 90, s: 1.3 },
  { x: 620, y: 200, s: 0.9 },
  { x: 1250, y: 80, s: 1.1 },
] as const;
const CLOUD_PUFFS = [
  [0, 0, 90, 24], [-52, -10, 52, 22], [30, -18, 62, 26], [84, 2, 58, 18],
] as const;
const RAY_ANGLES = [-42, -26, -10, 6, 22, 38] as const;
const BIRDS = [
  { x: 240, y: 150, s: 1 },
  { x: 290, y: 176, s: 0.7 },
  { x: 205, y: 182, s: 0.6 },
] as const;
const MOTES = [
  [300, 200, 2], [520, 320, 1.6], [760, 140, 2.4], [1100, 330, 1.8],
  [1290, 210, 2.2], [180, 360, 1.5], [940, 420, 1.6],
] as const;
const STREAKS = [
  { y: 268, rx: 60 }, { y: 276, rx: 48 }, { y: 285, rx: 70 }, { y: 294, rx: 38 },
  { y: 303, rx: 62 }, { y: 313, rx: 44 }, { y: 324, rx: 56 }, { y: 336, rx: 36 },
] as const;
const LOTUSES = [
  { x: 440, y: 300, s: 0.85 },
  { x: 1010, y: 308, s: 0.8 },
  { x: 1210, y: 316, s: 0.9 },
  { x: 270, y: 322, s: 1 },
] as const;
const GRASS = Array.from({ length: 70 }, (_, i) => ({
  x: 8 + i * 20.5,
  h: 22 + ((i * 11) % 7) * 7,
  lean: ((i * 5) % 9) - 4,
}));
const BOKEH = [[260, 120, 5], [560, 80, 3.5], [880, 110, 4.5], [1180, 90, 3], [1330, 140, 5]] as const;

/* ---------- Building blocks ---------- */
function Stone({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className={styles.stone} fill="url(#hl-rock)" d={stonePath(w, h)} />
      <ellipse className={styles.stoneHi} cx={-w * 0.3} cy={-h * 0.78} rx={w * 0.42} ry={h * 0.17} />
    </g>
  );
}

/** Rock island with a balanced stone cairn. Origin is the waterline, centre. */
function Island() {
  return (
    <g>
      <path className={styles.rock} fill="url(#hl-rock)" d="M-84 0L-70 -20L-42 -32L8 -36L46 -28L80 -12L92 0Z" />
      <path className={styles.rockHi} d="M-42 -32L8 -36L46 -28L20 -26L-20 -24Z" />
      <g transform="translate(0 -30)">
        <Stone x={0} y={0} w={36} h={17} />
        <Stone x={2} y={-14} w={26} h={13} />
        <Stone x={-1} y={-25} w={18} h={10} />
        <Stone x={1} y={-34} w={10} h={7.5} />
      </g>
    </g>
  );
}

function Lotus({ x, y, s, alt }: { x: number; y: number; s: number; alt: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={`${styles.lotus} ${alt ? styles.lotusAlt : ""}`}>
        <ellipse className={styles.padShadow} cy="6" rx="42" ry="8" />
        <ellipse className={styles.pad} fill="url(#hl-pad)" cy="2" rx="35" ry="7.5" />
        {PETAL_ANGLES.map((a) => (
          <path key={a} className={styles.petalBack} fill="url(#hl-petal)" transform={`translate(0 -2) rotate(${a})`} d={PETAL} />
        ))}
        {[-40, -13, 13, 40].map((a) => (
          <path key={a} className={styles.petalFront} fill="url(#hl-petal)" transform={`translate(0 -2) rotate(${a})`} d={PETAL_SHORT} />
        ))}
        <circle className={styles.lotusCore} cy="-10" r="3.5" />
      </g>
    </g>
  );
}

/* ---------- Scenes ---------- */

/** Hero sky: a glowing sun with soft light shafts, blurred clouds, birds and drifting light motes. */
export function HeroSky() {
  return (
    <svg className={styles.heroSky} viewBox="0 0 1440 600" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="hs-glow">
          <stop offset="0" className={styles.sGlow0} />
          <stop offset="0.35" className={styles.sGlow1} />
          <stop offset="1" className={styles.sGlow2} />
        </radialGradient>
        <radialGradient id="hs-core">
          <stop offset="0" className={styles.sCore0} />
          <stop offset="0.55" className={styles.sCore0} />
          <stop offset="1" className={styles.sCore1} />
        </radialGradient>
        <linearGradient id="hs-ray" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.sRay0} />
          <stop offset="1" className={styles.sRay1} />
        </linearGradient>
        <filter id="hs-cloud" x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>

      <g transform="translate(1010 170)">
        <g className={styles.sun}>
          <circle r="520" fill="url(#hs-glow)" />
          <g className={styles.rays}>
            {RAY_ANGLES.map((a) => (
              <path key={a} className={styles.ray} transform={`rotate(${a})`} d="M0 0L-46 780L46 780Z" fill="url(#hs-ray)" />
            ))}
          </g>
          <circle r="42" fill="url(#hs-core)" />
        </g>
      </g>

      <g className={styles.clouds}>
        {CLOUDS.map(({ x, y, s }) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <g className={styles.cloudDrift} filter="url(#hs-cloud)">
              {CLOUD_PUFFS.map(([cx, cy, rx, ry]) => (
                <ellipse key={cx} className={styles.cloudShade} cx={cx + 6} cy={cy + 10} rx={rx} ry={ry} />
              ))}
              {CLOUD_PUFFS.map(([cx, cy, rx, ry]) => (
                <ellipse key={cx} className={styles.cloud} cx={cx} cy={cy} rx={rx} ry={ry} />
              ))}
            </g>
          </g>
        ))}
      </g>

      <g className={styles.birds}>
        {BIRDS.map(({ x, y, s }) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <g className={styles.birdFly}>
              <path className={styles.bird} d="M-9 0Q-4.5 -6 0 0Q4.5 -6 9 0" />
            </g>
          </g>
        ))}
      </g>

      <g className={styles.motes}>
        {MOTES.map(([x, y, r]) => (
          <circle key={x} className={styles.mote} cx={x} cy={y} r={r} />
        ))}
      </g>
    </svg>
  );
}

/** Hero bottom: layered misty mountains, forest, a still lake with reflections, a stone cairn and lotuses. */
export function HeroLandscape() {
  return (
    <svg className={styles.heroLandscape} viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="hl-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.sFar0} />
          <stop offset="1" className={styles.sFar1} />
        </linearGradient>
        <linearGradient id="hl-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.sMid0} />
          <stop offset="1" className={styles.sMid1} />
        </linearGradient>
        <linearGradient id="hl-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.sNear0} />
          <stop offset="1" className={styles.sNear1} />
        </linearGradient>
        <linearGradient id="hl-forest" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.sForest0} />
          <stop offset="1" className={styles.sForest1} />
        </linearGradient>
        <linearGradient id="hl-lit" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" className={styles.sLitNone} />
          <stop offset="0.55" className={styles.sLitNone} />
          <stop offset="0.72" className={styles.sLitStrong} />
          <stop offset="1" className={styles.sLitNone} />
        </linearGradient>
        <linearGradient id="hl-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.sLake0} />
          <stop offset="0.45" className={styles.sLake1} />
          <stop offset="1" className={styles.sLake2} />
        </linearGradient>
        <linearGradient id="hl-rock" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className={styles.sRock0} />
          <stop offset="1" className={styles.sRock1} />
        </linearGradient>
        <linearGradient id="hl-pad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.sPad0} />
          <stop offset="1" className={styles.sPad1} />
        </linearGradient>
        <linearGradient id="hl-petal" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" className={styles.sPetal1} />
          <stop offset="1" className={styles.sPetal0} />
        </linearGradient>
        <linearGradient id="hl-mist" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" className={styles.sMist0} />
          <stop offset="0.5" className={styles.sMist1} />
          <stop offset="1" className={styles.sMist0} />
        </linearGradient>
        <linearGradient id="hl-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.sFade0} />
          <stop offset="1" className={styles.sFade1} />
        </linearGradient>
        <radialGradient id="hl-halo">
          <stop offset="0" className={styles.sGlow0} />
          <stop offset="1" className={styles.sGlow2} />
        </radialGradient>
        <filter id="hl-soft" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
        <clipPath id="hl-lake-clip">
          <rect x="0" y={LAKE_Y} width="1440" height="120" />
        </clipPath>
      </defs>

      {/* Mountains with aerial perspective and warm light on the sun side */}
      <path d={FAR_D} fill="url(#hl-far)" />
      <path d={FAR_D} fill="url(#hl-lit)" />
      <path d={MID_D} fill="url(#hl-mid)" />
      <path d={MID_D} fill="url(#hl-lit)" />
      <ellipse className={styles.mistBand} cx="420" cy="238" rx="520" ry="22" fill="url(#hl-mist)" />
      <path d={NEAR_D} fill="url(#hl-near)" />
      <path d={FOREST_BACK} fill="url(#hl-forest)" />
      <ellipse className={`${styles.mistBand} ${styles.mistAlt}`} cx="1040" cy="252" rx="560" ry="18" fill="url(#hl-mist)" />

      {/* Lake */}
      <rect x="0" y={LAKE_Y} width="1440" height="100" fill="url(#hl-lake)" />
      <g clipPath="url(#hl-lake-clip)">
        <g className={styles.reflection} filter="url(#hl-soft)" transform={`translate(0 ${LAKE_Y * 2}) scale(1 -1)`}>
          <path d={FAR_D} fill="url(#hl-far)" />
          <path d={MID_D} fill="url(#hl-mid)" />
          <path d={NEAR_D} fill="url(#hl-near)" />
          <path d={FOREST_BACK} fill="url(#hl-forest)" />
        </g>
      </g>
      <g className={styles.streaks}>
        {STREAKS.map(({ y, rx }) => (
          <ellipse key={y} className={styles.streak} cx="1010" cy={y} rx={rx} ry="1.6" />
        ))}
      </g>

      {/* Island, cairn and its reflection */}
      <g transform="translate(720 276)">
        <circle className={styles.halo} cy="-60" r="110" fill="url(#hl-halo)" />
        <g className={styles.reflection} filter="url(#hl-soft)" transform="scale(1 -1)">
          <Island />
        </g>
        <ellipse className={styles.ripple} cy="2" rx="104" ry="9" />
        <ellipse className={`${styles.ripple} ${styles.rippleLate}`} cy="2" rx="104" ry="9" />
        <Island />
      </g>

      {/* Water surface */}
      <path className={styles.sheen} d={waveLine(292, 6)} />
      <path className={`${styles.sheen} ${styles.sheenSlow}`} d={waveLine(312, 5)} />
      {LOTUSES.map((lotus, i) => (
        <Lotus key={lotus.x} {...lotus} alt={i % 2 === 0} />
      ))}
      <path className={`${styles.sheen} ${styles.sheenFast}`} d={waveLine(334, 4)} />

      {/* Framing conifers */}
      <path d={FOREST_LEFT} fill="url(#hl-forest)" />
      <path d={FOREST_RIGHT} fill="url(#hl-forest)" />
      <rect x="0" y="300" width="1440" height="61" fill="url(#hl-fade)" />
    </svg>
  );
}

/** Closing band: sunrise behind soft hills, a treeline and swaying grass. */
export function Meadow() {
  return (
    <svg className={styles.meadow} viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="hm-glow">
          <stop offset="0" className={styles.sGlow0} />
          <stop offset="0.4" className={styles.sGlow1} />
          <stop offset="1" className={styles.sGlow2} />
        </radialGradient>
        <radialGradient id="hm-core">
          <stop offset="0" className={styles.sCore0} />
          <stop offset="0.6" className={styles.sCore0} />
          <stop offset="1" className={styles.sCore1} />
        </radialGradient>
        <linearGradient id="hm-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.sFar0} />
          <stop offset="1" className={styles.sFar1} />
        </linearGradient>
        <linearGradient id="hm-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.sMid0} />
          <stop offset="1" className={styles.sMid1} />
        </linearGradient>
        <linearGradient id="hm-forest" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.sForest0} />
          <stop offset="1" className={styles.sForest1} />
        </linearGradient>
        <linearGradient id="hm-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.sGround0} />
          <stop offset="1" className={styles.sGround1} />
        </linearGradient>
        <linearGradient id="hm-grass" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" className={styles.sGrass0} />
          <stop offset="1" className={styles.sGrass1} />
        </linearGradient>
        <linearGradient id="hm-mist" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" className={styles.sMist0} />
          <stop offset="0.5" className={styles.sMist1} />
          <stop offset="1" className={styles.sMist0} />
        </linearGradient>
        <filter id="hm-bokeh" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>

      <g transform="translate(720 176)">
        <circle className={styles.dawnGlow} r="340" fill="url(#hm-glow)" />
        <circle r="40" fill="url(#hm-core)" />
      </g>
      <path d={MEADOW_FAR} fill="url(#hm-far)" />
      <path d={MEADOW_MID} fill="url(#hm-mid)" />
      <ellipse className={styles.mistBand} cx="500" cy="176" rx="560" ry="14" fill="url(#hm-mist)" />
      <path d={MEADOW_TREES} fill="url(#hm-forest)" />
      <path d="M0 206Q360 192 720 204T1440 198V240H0Z" fill="url(#hm-ground)" />

      <g className={styles.grass}>
        {GRASS.map(({ x, h, lean }) => (
          <g key={x} transform={`translate(${x} 212)`}>
            <path
              className={styles.blade}
              fill="url(#hm-grass)"
              d={`M-2.2 0Q-1.2 ${-h * 0.55} ${lean} ${-h}Q${lean * 0.5 + 1.4} ${-h * 0.5} 2.2 0Z`}
            />
          </g>
        ))}
      </g>

      <g filter="url(#hm-bokeh)">
        {BOKEH.map(([x, y, r]) => (
          <circle key={x} className={styles.bokeh} cx={x} cy={y} r={r} />
        ))}
      </g>
    </svg>
  );
}

/** Shown on the enroll card when a course has no image. */
export function LotusEmblem() {
  return (
    <svg className={styles.emblem} viewBox="-44 -44 88 52" aria-hidden="true" focusable="false">
      <g className={styles.emblemPetals}>
        {PETAL_ANGLES.map((a) => (
          <path key={a} className={styles.petal} transform={`rotate(${a})`} d={PETAL} />
        ))}
      </g>
      <circle className={styles.lotusCore} cy="-8" r="4" />
    </svg>
  );
}