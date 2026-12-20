import styles from "./Register.module.css";

/* Everything here is deterministic (no Math.random) so server and client markup match. */

const SUN = { x: 1190, y: 120 };

/** Twelve lotus-style petals that slowly turn around the sun like a mandala. */
const MANDALA = Array.from({ length: 12 }, (_, i) => i * 30);

/** Soft light streaks instead of puffy clouds. */
function Streak({ x, y, w, variant }: { x: number; y: number; w: number; variant: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`${styles.streak} ${variant}`}>
        <path className={styles.streakLine} d={`M0 0 H${w}`} />
        <path className={styles.streakThin} d={`M${Math.round(w * 0.2)} 20 H${Math.round(w * 0.88)}`} />
      </g>
    </g>
  );
}

function Petal({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={styles.petalFall}>
        <path className={styles.petalBody} d="M0 0 C6 -10 16 -10 22 0 C16 10 6 10 0 0 Z" />
      </g>
    </g>
  );
}

/** Rising sun with breathing rings and a turning mandala, light streaks and drifting petals. Sits behind the header. */
export function SkyScene() {
  return (
    <svg
      className={styles.sky}
      viewBox="0 0 1440 420"
      preserveAspectRatio="xMaxYMin slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="ns-sun-glow">
          <stop offset="0" className={styles.stopSun} />
          <stop offset="1" className={styles.stopSunFade} />
        </radialGradient>
      </defs>

      <circle className={styles.halo} cx={SUN.x} cy={SUN.y} r="210" fill="url(#ns-sun-glow)" />

      <g transform={`translate(${SUN.x} ${SUN.y})`}>
        <circle className={styles.breath} cx="0" cy="0" r="58" />
        <circle className={`${styles.breath} ${styles.breathB}`} cx="0" cy="0" r="58" />
        <circle className={`${styles.breath} ${styles.breathC}`} cx="0" cy="0" r="58" />

        <g className={styles.mandala}>
          {MANDALA.map((a) => (
            <path
              key={a}
              className={styles.mandalaPetal}
              d="M0 -64 C11 -84 11 -106 0 -128 C-11 -106 -11 -84 0 -64 Z"
              transform={`rotate(${a})`}
            />
          ))}
        </g>

        <circle className={styles.sunCore} cx="0" cy="0" r="48" />
        <circle className={styles.sunInner} cx="0" cy="0" r="30" />
      </g>

      <Streak x={880} y={86} w={220} variant={styles.driftA} />
      <Streak x={300} y={150} w={280} variant={styles.driftB} />
      <Streak x={640} y={244} w={180} variant={styles.driftC} />
      <Streak x={40} y={60} w={160} variant={styles.driftC} />

      <g className={styles.petals}>
        <Petal x={140} y={-20} scale={0.9} />
        <Petal x={460} y={-30} scale={0.7} />
        <Petal x={720} y={-10} scale={1} />
        <Petal x={1010} y={-40} scale={0.8} />
        <Petal x={1310} y={-20} scale={0.7} />
        <Petal x={280} y={-60} scale={0.6} />
      </g>
    </svg>
  );
}

/* ---------- Lake scene ---------- */

const LOTUS_PETAL = "M0 0 C-11 -8 -12 -28 0 -40 C12 -28 11 -8 0 0 Z";
const BACK_ANGLES = [-64, -32, 0, 32, 64];
const FRONT_ANGLES = [-48, -16, 16, 48];

function Lotus({ x, y, scale, variant = "" }: { x: number; y: number; scale: number; variant?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse className={styles.pad} cx="0" cy="5" rx="36" ry="7" />
      <ellipse className={styles.padLight} cx="-6" cy="3" rx="20" ry="3.4" />
      <g className={`${styles.lotus} ${variant}`}>
        {BACK_ANGLES.map((a) => (
          <path key={`b${a}`} className={styles.petalBack} d={LOTUS_PETAL} transform={`rotate(${a})`} />
        ))}
        {FRONT_ANGLES.map((a) => (
          <path key={`f${a}`} className={styles.petalFront} d={LOTUS_PETAL} transform={`translate(0 2) rotate(${a}) scale(0.82)`} />
        ))}
        <circle className={styles.lotusHeart} cx="0" cy="-9" r="4.2" />
      </g>
    </g>
  );
}

/** A small balanced stone stack on the shore. */
function Cairn({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse className={styles.stoneShadow} cx="0" cy="2" rx="32" ry="4" />
      <ellipse className={styles.stoneA} cx="0" cy="-8" rx="27" ry="10" />
      <ellipse className={styles.stoneB} cx="3" cy="-24" rx="20" ry="8" />
      <ellipse className={styles.stoneA} cx="-1" cy="-37" rx="13" ry="6" />
      <ellipse className={styles.stoneB} cx="1" cy="-47" rx="7" ry="4.2" />
    </g>
  );
}

function reeds(start: number, count: number, step: number, tall: number) {
  return Array.from({ length: count }, (_, i) => {
    const x = start + i * step + ((i * 7) % 5);
    const h = tall + ((i * 37) % 44);
    const lean = ((i * 53) % 21) - 10;
    const tipX = x + lean;
    const tipY = 360 - h;
    return {
      key: `${start}-${i}`,
      d: `M${x} 360 Q${x + lean * 0.5} ${360 - h * 0.5} ${tipX} ${tipY}`,
      head: i % 3 === 0 ? { x: tipX, y: tipY + 9 } : null,
      tone: i % 2,
    };
  });
}

const REEDS_LEFT = reeds(8, 13, 16, 62);
const REEDS_RIGHT = reeds(1236, 13, 15, 56);

const SHIMMER = Array.from({ length: 16 }, (_, i) => ({
  x: 420 + ((i * 131) % 640),
  y: 276 + ((i * 29) % 70),
  w: 26 + ((i * 17) % 40),
}));

const FIREFLIES = Array.from({ length: 12 }, (_, i) => ({
  x: 90 + ((i * 113) % 1260),
  y: 178 + ((i * 47) % 130),
  r: +(2 + (i % 3) * 0.6).toFixed(1),
}));

/** Layered mountains, drifting mist, a lotus lake, shore stones, reeds and fireflies. */
export function LakeScene() {
  return (
    <svg
      className={styles.lake}
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="ns-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.stopWater} />
          <stop offset="1" className={styles.stopDeep} />
        </linearGradient>
      </defs>

      {/* mountains */}
      <path
        className={styles.mtFar}
        d="M0 215 L110 160 C130 148 150 150 165 165 L250 200 L380 120 C395 108 410 108 425 122 L560 205 L690 150 C705 140 720 142 735 155 L860 210 L1010 118 C1025 106 1040 108 1055 120 L1190 200 L1310 150 L1440 205 V280 H0 Z"
      />
      <path
        className={styles.mtMid}
        d="M0 245 L140 190 C155 180 170 182 182 192 L300 240 L450 165 C462 155 478 157 490 168 L640 245 L780 190 L920 250 L1070 175 C1082 165 1098 167 1110 178 L1250 245 L1360 205 L1440 235 V285 H0 Z"
      />

      {/* mist */}
      <g>
        <ellipse className={`${styles.mist} ${styles.mistA}`} cx="420" cy="228" rx="340" ry="12" />
        <ellipse className={`${styles.mist} ${styles.mistB}`} cx="1020" cy="250" rx="300" ry="10" />
        <ellipse className={`${styles.mist} ${styles.mistC}`} cx="760" cy="212" rx="220" ry="8" />
      </g>

      <path
        className={styles.hillNear}
        d="M0 262 C200 235 380 262 620 262 C860 262 1050 232 1250 244 C1340 250 1400 258 1440 256 V290 H0 Z"
      />

      {/* lake */}
      <path className={styles.water} d="M0 262 H1440 V360 H0 Z" />
      <g className={styles.shimmers}>
        {SHIMMER.map(({ x, y, w }, i) => (
          <path key={i} className={styles.shimmer} d={`M${x} ${y} h${w}`} />
        ))}
      </g>

      {/* shores */}
      <path className={styles.shore} d="M0 268 C120 258 230 288 310 326 C350 346 390 360 390 360 H0 Z" />
      <path className={styles.shore} d="M1440 262 C1330 256 1230 292 1150 328 C1110 348 1070 360 1070 360 H1440 Z" />

      <Cairn x={170} y={296} scale={1} />

      {/* lotus flowers */}
      <Lotus x={560} y={304} scale={1.05} />
      <Lotus x={730} y={322} scale={0.85} variant={styles.bobB} />
      <Lotus x={880} y={298} scale={1.15} variant={styles.bobC} />
      <Lotus x={650} y={288} scale={0.6} variant={styles.bobC} />
      <ellipse className={styles.pad} cx="1000" cy="326" rx="20" ry="4.4" />
      <ellipse className={styles.pad} cx="470" cy="330" rx="16" ry="3.8" />

      {/* reeds */}
      <g className={styles.reeds}>
        {[...REEDS_LEFT, ...REEDS_RIGHT].map(({ key, d, head, tone }) => (
          <g key={key} className={styles.reed}>
            <path className={tone ? styles.stemB : styles.stemA} d={d} />
            {head && <ellipse className={styles.cattail} cx={head.x} cy={head.y} rx="3.2" ry="10" />}
          </g>
        ))}
      </g>

      {/* fireflies */}
      <g className={styles.fireflies}>
        {FIREFLIES.map(({ x, y, r }, i) => (
          <circle key={i} className={styles.firefly} cx={x} cy={y} r={r} />
        ))}
      </g>
    </svg>
  );
}