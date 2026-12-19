import styles from "./checkout.module.css";

const WAVE = `M0 20 q90 -24 180 0${" t180 0".repeat(11)} V140 H0 Z`;
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);
const PETALS = [1060, 1180, 1300, 1380, 760, 300];
const MOTES = [
  { x: 520, y: 250 }, { x: 610, y: 215 }, { x: 840, y: 228 },
  { x: 930, y: 262 }, { x: 470, y: 296 }, { x: 1010, y: 300 },
];
const STONES = [
  { rx: 36, ry: 11, y: -10 }, { rx: 27, ry: 9, y: -28 },
  { rx: 19, ry: 7, y: -43 }, { rx: 11, ry: 5, y: -55 },
];
const BLOOM_BACK = [-72, -36, 0, 36, 72];
const BLOOM_FRONT = [-54, -18, 18, 54];
const PETAL = "M0 0 C-17 -22 -15 -60 0 -82 C15 -60 17 -22 0 0 Z";
const LOTUSES = [
  { x: 430, y: 338 }, { x: 990, y: 344 }, { x: 1130, y: 336 }, { x: 300, y: 350 },
];

function Lotus({ x, y, alt }: { x: number; y: number; alt: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`${styles.lotus} ${alt ? styles.bobB : styles.bobA}`}>
        <ellipse className={styles.pad} cx="0" cy="6" rx="26" ry="6" />
        <ellipse className={styles.petal} cx="0" cy="-10" rx="6" ry="15" transform="rotate(-48)" />
        <ellipse className={styles.petal} cx="0" cy="-10" rx="6" ry="15" transform="rotate(48)" />
        <ellipse className={styles.petal} cx="0" cy="-12" rx="6" ry="17" transform="rotate(-24)" />
        <ellipse className={styles.petal} cx="0" cy="-12" rx="6" ry="17" transform="rotate(24)" />
        <ellipse className={styles.petalCore} cx="0" cy="-13" rx="6" ry="18" />
      </g>
    </g>
  );
}

function Cairn({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse className={`${styles.ripple} ${styles.rippleB}`} cx="0" cy="-2" rx="44" ry="6" />
      <g className={styles.reflection}>
        {STONES.map(({ rx, ry, y: sy }) => <ellipse key={sy} cx="0" cy={-sy + 4} rx={rx} ry={ry} />)}
      </g>
      {STONES.map(({ rx, ry, y: sy }, i) => (
        <g key={sy} transform={`rotate(${i % 2 ? 3 : -3} 0 ${sy})`}>
          <ellipse className={styles.rockDark} cx="2" cy={sy + 2} rx={rx} ry={ry} />
          <ellipse className={styles.rock} cx="0" cy={sy} rx={rx} ry={ry} />
        </g>
      ))}
    </g>
  );
}

function Bloom() {
  return (
    <g transform="translate(720 348)">
      <ellipse className={styles.pad} cx="0" cy="2" rx="84" ry="12" />
      <circle className={styles.bloomGlow} cx="0" cy="-40" r="78" />
      <g className={styles.bloom}>
        {BLOOM_BACK.map((a) => (
          <g key={a} transform={`rotate(${a})`}><path className={`${styles.bloomPetal} ${styles.bloomBack}`} d={PETAL} /></g>
        ))}
        {BLOOM_FRONT.map((a) => (
          <g key={a} transform={`rotate(${a}) scale(0.82)`}><path className={`${styles.bloomPetal} ${styles.bloomFront}`} d={PETAL} /></g>
        ))}
        <circle className={styles.bloomCore} cx="0" cy="-12" r="9" />
      </g>
    </g>
  );
}

function Tree({ x, scale, alt }: { x: number; scale: number; alt?: boolean }) {
  return (
    <g transform={`translate(${x} 302) scale(${scale})`}>
      <g className={`${styles.tree} ${alt ? styles.treeAlt : ""}`}>
        <rect className={styles.trunk} x="-6" y="-90" width="12" height="90" rx="4" />
        <circle className={styles.canopyDark} cx="0" cy="-112" r="44" />
        <circle className={styles.canopy} cx="-26" cy="-88" r="30" />
        <circle className={styles.canopy} cx="28" cy="-90" r="32" />
      </g>
    </g>
  );
}

export default function CheckoutScenery() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <svg className={styles.sky} viewBox="0 0 1440 600" preserveAspectRatio="xMaxYMin slice" focusable="false">
        <defs>
          <radialGradient id="co-glow">
            <stop className={styles.glowIn} offset="0" />
            <stop className={styles.glowOut} offset="1" />
          </radialGradient>
          <g id="co-cloud">
            <ellipse className={styles.cloudShade} cx="62" cy="40" rx="62" ry="12" />
            <rect className={styles.cloud} x="12" y="26" width="108" height="18" rx="9" />
            <circle className={styles.cloud} cx="42" cy="26" r="20" />
            <circle className={styles.cloud} cx="74" cy="20" r="26" />
            <circle className={styles.cloud} cx="104" cy="30" r="16" />
          </g>
          <path id="co-bird" className={styles.bird} d="M0 0 q8 -9 16 0 q8 -9 16 0" />
        </defs>

        <g transform="translate(1250 140)">
          <circle className={styles.sunGlow} r="170" fill="url(#co-glow)" />
          <g className={styles.rays}>
            {RAYS.map((angle) => (
              <line key={angle} className={styles.ray} x1="0" y1="-66" x2="0" y2="-86" transform={`rotate(${angle})`} />
            ))}
          </g>
          <circle className={styles.sun} r="48" />
        </g>

        <g transform="translate(160 90) scale(1.4)"><use href="#co-cloud" className={`${styles.cloudWrap} ${styles.driftA}`} /></g>
        <g transform="translate(620 170)"><use href="#co-cloud" className={`${styles.cloudWrap} ${styles.driftB}`} /></g>
        <g transform="translate(980 60) scale(1.2)"><use href="#co-cloud" className={`${styles.cloudWrap} ${styles.driftC}`} /></g>

        <g transform="translate(1440 230)">
          <g className={styles.flock}>
            <use href="#co-bird" />
            <use href="#co-bird" transform="translate(44 -20) scale(0.8)" />
            <use href="#co-bird" transform="translate(78 10) scale(0.65)" />
          </g>
        </g>

        <g className={styles.petals}>
          {PETALS.map((x) => <ellipse key={x} cx={x} cy="-20" rx="5" ry="10" />)}
        </g>
      </svg>

      <svg className={styles.land} viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice" focusable="false">
        <g className={styles.depthFar}>
          <path className={styles.mountain} d="M-40 232 L170 112 L300 188 L470 96 L650 214 L800 140 L980 220 L1160 104 L1330 196 L1480 130 V400 H-40 Z" />
          <path className={styles.hillFar} d="M0 210 C200 140 380 190 560 205 S900 120 1100 175 S1350 200 1440 160 V400 H0 Z" />
          <ellipse className={`${styles.mist} ${styles.mistA}`} cx="360" cy="214" rx="240" ry="14" />
          <ellipse className={`${styles.mist} ${styles.mistB}`} cx="1080" cy="204" rx="260" ry="14" />
        </g>

        <g className={styles.depthMid}>
          <path className={styles.hillNear} d="M0 265 C220 215 420 258 640 242 S1040 205 1240 248 S1400 258 1440 236 V400 H0 Z" />
          <Tree x={138} scale={1} />
          <Tree x={1293} scale={0.88} alt />
          <rect className={styles.waterBase} x="0" y="306" width="1440" height="94" />
          <g transform="translate(0 296)"><path className={`${styles.wave} ${styles.waveBack}`} d={WAVE} /></g>
          <g transform="translate(0 326)"><path className={`${styles.wave} ${styles.waveFront}`} d={WAVE} /></g>
        </g>

        <g className={styles.depthNear}>
          <ellipse className={`${styles.ripple} ${styles.rippleA}`} cx="720" cy="350" rx="130" ry="12" />
          <ellipse className={`${styles.ripple} ${styles.rippleB}`} cx="720" cy="350" rx="130" ry="12" />
          <Cairn x={560} y={350} scale={1} />
          <Cairn x={890} y={352} scale={0.7} />
          <Bloom />

          {LOTUSES.map(({ x, y }, i) => <Lotus key={x} x={x} y={y} alt={i % 2 === 1} />)}
          <g className={styles.motes}>
            {MOTES.map(({ x, y }) => <circle key={x} cx={x} cy={y} r="2.6" />)}
          </g>
        </g>
      </svg>
    </div>
  );
}