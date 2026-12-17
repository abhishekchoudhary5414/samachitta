import styles from "./courseDetail.module.css";

/* ---------- Shared shapes ---------- */
const CLOUD = "M0 44Q-2 22 22 22Q28 0 54 6Q74 -8 92 12Q122 8 124 44Z";
const SPARKLE = "M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z";
const PETAL = "M0 0C-9 -10 -9 -26 0 -38C9 -26 9 -10 0 0Z";
const PETAL_ANGLES = [-62, -32, 0, 32, 62] as const;
const MANDALA_ANGLES = [0, 30, 60, 90, 120, 150] as const;

/** Seamless wave, 4 periods wide so a layer can slide by exactly two. */
const wave = (base: number, amp: number, bottom: number) =>
  `M0 ${base}Q180 ${base - amp} 360 ${base}` +
  Array.from({ length: 7 }, (_, i) => `T${720 + i * 360} ${base}`).join("") +
  `V${bottom}H0Z`;

const WAVE_BACK = wave(238, 28, 320);
const WAVE_MID = wave(258, 24, 320);
const WAVE_FRONT = wave(284, 22, 320);

/* ---------- Scene data ---------- */
const STARS = [
  [120, 60, 2], [260, 140, 1.5], [380, 40, 2.5], [520, 110, 1.5], [640, 50, 2],
  [760, 150, 1.5], [860, 70, 2.5], [980, 30, 1.5], [1060, 120, 2], [1220, 50, 2.5],
  [1330, 130, 1.5], [1400, 60, 2], [200, 230, 1.5], [700, 240, 2],
] as const;
const SPARKLES = [[300, 90], [900, 180], [1180, 40], [560, 220]] as const;
const WISPS = [
  { x: 100, y: 120, s: 1.1 },
  { x: 640, y: 70, s: 0.9 },
  { x: 1000, y: 200, s: 1 },
] as const;
const FALLING_PETALS = [220, 540, 860, 1240] as const;
const HILL_PINES = [
  { x: 180, s: 0.7 }, { x: 240, s: 0.5 }, { x: 300, s: 0.62 },
  { x: 900, s: 0.55 }, { x: 960, s: 0.7 }, { x: 1020, s: 0.5 }, { x: 1250, s: 0.65 },
] as const;
const LOTUSES = [
  { x: 280, y: 264, s: 0.85 },
  { x: 600, y: 270, s: 0.7 },
  { x: 930, y: 264, s: 0.8 },
  { x: 1230, y: 268, s: 0.75 },
] as const;
const FAR_PINES = Array.from({ length: 14 }, (_, i) => ({ x: 40 + i * 105, s: 0.5 + ((i * 3) % 5) * 0.08 }));
const NEAR_PINES = Array.from({ length: 10 }, (_, i) => ({ x: 20 + i * 158, s: 0.9 + ((i * 7) % 4) * 0.18 }));
const FIREFLIES = [[240, 110], [620, 180], [1000, 130], [1300, 160]] as const;

function Firefly({ x, y, slow }: { x: number; y: number; slow: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`${styles.firefly} ${slow ? styles.fireflySlow : ""}`}>
        <circle className={styles.fireflyGlow} r="12" />
        <circle className={styles.fireflyCore} r="2.5" />
      </g>
    </g>
  );
}

function Fireflies({ dy = 0 }: { dy?: number }) {
  return (
    <g>
      {FIREFLIES.map(([x, y], i) => (
        <Firefly key={x} x={x} y={y + dy} slow={i % 2 === 1} />
      ))}
    </g>
  );
}

function Pine({ x, y, s, className }: { x: number; y: number; s: number; className: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path className={className} d="M0 -88L22 -48H11L30 -14H-30L-11 -48H-22Z" />
    </g>
  );
}

function Lotus({ x, y, s, alt }: { x: number; y: number; s: number; alt: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={`${styles.lotus} ${alt ? styles.lotusAlt : ""}`}>
        <ellipse className={styles.pad} cx="0" cy="3" rx="32" ry="7" />
        {PETAL_ANGLES.map((a) => (
          <path key={a} className={styles.petal} transform={`rotate(${a})`} d={PETAL} />
        ))}
        <circle className={styles.lotusCore} cx="0" cy="-8" r="4" />
      </g>
    </g>
  );
}

/** A seated meditator with a softly pulsing aura. Origin sits on the ground. */
function Meditator({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle className={styles.aura} cy="-34" r="38" />
      <circle className={`${styles.aura} ${styles.auraLate}`} cy="-34" r="38" />
      <ellipse className={styles.legs} cy="-4" rx="28" ry="8" />
      <path className={styles.robe} d="M-13 -8Q-16 -38 0 -44Q16 -38 13 -8Z" />
      <path className={styles.arms} d="M-12 -32Q-23 -14 -7 -10M12 -32Q23 -14 7 -10" />
      <circle className={styles.head} cy="-53" r="8" />
    </g>
  );
}

/** Hero sky: turning mandala, twinkling stars, drifting mist and falling petals. */
export function HeroSky() {
  return (
    <svg className={styles.heroSky} viewBox="0 0 1440 600" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <g transform="translate(1130 270) scale(2.1)">
        <g className={styles.mandala}>
          {MANDALA_ANGLES.map((a) => (
            <ellipse key={a} rx="34" ry="90" transform={`rotate(${a})`} />
          ))}
          <circle r="96" />
          <circle r="60" />
        </g>
        <circle className={styles.dashRing} r="128" />
      </g>

      <g>
        {STARS.map(([x, y, r], i) => (
          <circle key={x} className={`${styles.star} ${styles[`star${i % 3}`] ?? ""}`} cx={x} cy={y} r={r} />
        ))}
      </g>

      <g className={styles.sparkles}>
        {SPARKLES.map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path className={styles.sparkle} d={SPARKLE} />
          </g>
        ))}
      </g>

      <g className={styles.wisps}>
        {WISPS.map(({ x, y, s }) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <path className={styles.wisp} d={CLOUD} />
          </g>
        ))}
      </g>

      <g className={styles.fallingPetals}>
        {FALLING_PETALS.map((x) => (
          <g key={x} transform={`translate(${x} 20) scale(0.5)`}>
            <path className={styles.fallPetal} d={PETAL} />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Hero bottom: misty hills, pines, a meditator, a lake with lotuses and fireflies. */
export function HeroLandscape() {
  return (
    <svg className={styles.heroLandscape} viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path className={styles.hillFar} d="M0 150Q180 70 360 120T720 90T1080 120T1440 70V320H0Z" />
      <path className={styles.hillMid} d="M0 200Q240 130 480 180T960 150T1440 175V320H0Z" />
      {HILL_PINES.map((p) => (
        <Pine key={p.x} {...p} y={175} className={styles.pineHill} />
      ))}
      <ellipse className={styles.mist} cx="400" cy="200" rx="420" ry="18" />
      <ellipse className={`${styles.mist} ${styles.mistAlt}`} cx="1050" cy="215" rx="460" ry="16" />
      <path className={styles.hillNear} d="M0 235Q300 190 620 222T1160 205T1440 225V320H0Z" />

      <Meditator x={820} y={214} s={0.95} />
      <Fireflies />

      <path className={styles.waveBack} d={WAVE_BACK} />
      <path className={styles.waveMid} d={WAVE_MID} />
      {LOTUSES.map((lotus, i) => (
        <Lotus key={lotus.x} {...lotus} alt={i % 2 === 0} />
      ))}
      <path className={styles.waveFront} d={WAVE_FRONT} />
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

/** Page end: a misty night forest with fireflies. */
export function Forest() {
  return (
    <svg className={styles.forest} viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path className={styles.ridge} d="M0 120Q240 70 520 110T1020 90T1440 70V220H0Z" />
      {FAR_PINES.map((p) => (
        <Pine key={p.x} {...p} y={150} className={styles.pineFar} />
      ))}
      <ellipse className={styles.mist} cx="480" cy="140" rx="460" ry="22" />
      <ellipse className={`${styles.mist} ${styles.mistAlt}`} cx="1050" cy="165" rx="480" ry="20" />
      {NEAR_PINES.map((p) => (
        <Pine key={p.x} {...p} y={206} className={styles.pineNear} />
      ))}
      <path className={styles.ground} d="M0 200Q360 188 720 200T1440 198V220H0Z" />
      <Fireflies dy={20} />
    </svg>
  );
}