import styles from "./Register.module.css";

const f = (n: number) => +n.toFixed(1);

const SUN = { x: 1190, y: 120 };

const RAYS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  const r1 = 74;
  const r2 = i % 2 === 0 ? 118 : 100;
  return {
    x1: +(SUN.x + Math.cos(a) * r1).toFixed(1),
    y1: +(SUN.y + Math.sin(a) * r1).toFixed(1),
    x2: +(SUN.x + Math.cos(a) * r2).toFixed(1),
    y2: +(SUN.y + Math.sin(a) * r2).toFixed(1),
  };
});

/** Deterministic grass blades so server and client markup match. */
function blades(start: number, count: number, step: number, tall: number) {
  return Array.from({ length: count }, (_, i) => {
    const x = start + i * step;
    const h = tall + ((i * 37) % 28);
    const lean = ((i * 53) % 17) - 8;
    return {
      d: `M${x} 360 Q${x + lean * 0.4} ${360 - h * 0.55} ${x + lean} ${360 - h} Q${x + 7 + lean * 0.2} ${360 - h * 0.5} ${x + 8} 360 Z`,
      tone: i % 3,
    };
  });
}

function Cloud({ x, y, scale, variant }: { x: number; y: number; scale: number; variant: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={`${styles.cloud} ${variant}`}>
        <ellipse className={styles.cloudShade} cx="0" cy="14" rx="96" ry="18" />
        <ellipse className={styles.cloudBody} cx="-34" cy="0" rx="40" ry="24" />
        <ellipse className={styles.cloudBody} cx="8" cy="-14" rx="42" ry="30" />
        <ellipse className={styles.cloudBody} cx="50" cy="2" rx="38" ry="22" />
        <ellipse className={styles.cloudBody} cx="0" cy="8" rx="84" ry="16" />
      </g>
    </g>
  );
}

function Leaf({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={styles.leaf}>
        <path className={styles.leafBody} d="M0 0 C8 -12 22 -12 30 0 C22 12 8 12 0 0 Z" />
        <path className={styles.leafVein} d="M2 0 H27" />
      </g>
    </g>
  );
}

function Bird({ x, y, scale, variant }: { x: number; y: number; scale: number; variant: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={`${styles.bird} ${variant}`}>
        <path className={styles.birdWing} d="M0 0 Q10 -10 20 0 Q30 -10 40 0" />
      </g>
    </g>
  );
}

const CANOPY: [number, number, number][] = [
  [-50, -122, 32],
  [-22, -152, 38],
  [24, -156, 38],
  [54, -124, 32],
  [0, -124, 42],
  [-32, -100, 28],
  [34, -100, 28],
  [0, -178, 28],
];

function Tree({ x, y, scale, variant = "" }: { x: number; y: number; scale: number; variant?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path className={styles.trunk} d="M-18 4 C-10 -24 -8 -58 -6 -98 L6 -98 C8 -58 10 -24 20 4 Z" />
      <path className={styles.trunkShade} d="M2 -98 L6 -98 C8 -58 10 -24 20 4 L8 4 C6 -30 4 -62 2 -98 Z" />
      <path className={styles.branch} d="M-3 -72 C-26 -84 -40 -98 -52 -120" />
      <path className={styles.branch} d="M3 -80 C26 -92 40 -106 52 -124" />
      <path className={styles.branch} d="M0 -98 C0 -112 -2 -124 -2 -140" />
      <g className={`${styles.canopy} ${variant}`}>
        {CANOPY.map(([cx, cy, r], i) => (
          <circle key={`d${i}`} className={styles.leafDark} cx={cx} cy={cy} r={r} />
        ))}
        {CANOPY.map(([cx, cy, r], i) => (
          <circle key={`m${i}`} className={styles.leafMid} cx={cx - 6} cy={cy - 8} r={f(r * 0.68)} />
        ))}
        {CANOPY.map(([cx, cy, r], i) => (
          <circle key={`l${i}`} className={styles.leafLight} cx={cx - 12} cy={cy - 15} r={f(r * 0.32)} />
        ))}
      </g>
    </g>
  );
}

function Butterfly({ x, y, variant = "" }: { x: number; y: number; variant?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`${styles.butterfly} ${variant}`}>
        <g className={styles.wingL}>
          <path className={styles.wingFill} d="M0 0 C-12 -14 -22 -10 -16 0 C-22 8 -10 12 0 0 Z" />
          <circle className={styles.wingSpot} cx="-12" cy="-3" r="2" />
        </g>
        <g className={styles.wingR}>
          <path className={styles.wingFill} d="M0 0 C12 -14 22 -10 16 0 C22 8 10 12 0 0 Z" />
          <circle className={styles.wingSpot} cx="12" cy="-3" r="2" />
        </g>
        <path className={styles.butterflyBody} d="M0 -5 V6" />
      </g>
    </g>
  );
}

/* ---------- exported scenes ---------- */

/** Sun, drifting clouds, birds and falling leaves. Sits behind the section header. */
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
        <radialGradient id="nb-sun-glow">
          <stop offset="0" className={styles.stopSun} />
          <stop offset="1" className={styles.stopSunFade} />
        </radialGradient>
      </defs>

      <g>
        <circle cx={SUN.x} cy={SUN.y} r="190" fill="url(#nb-sun-glow)" className={styles.sunHalo} />
        <g className={styles.rays}>
          {RAYS.map((r, i) => (
            <line key={i} className={styles.ray} {...r} />
          ))}
        </g>
        <circle className={styles.sunCore} cx={SUN.x} cy={SUN.y} r="52" />
      </g>

      <Cloud x={980} y={70} scale={0.9} variant={styles.driftA} />
      <Cloud x={340} y={130} scale={1.1} variant={styles.driftB} />
      <Cloud x={720} y={230} scale={0.7} variant={styles.driftC} />
      <Cloud x={90} y={40} scale={0.6} variant={styles.driftC} />

      <g>
        <Bird x={860} y={150} scale={0.9} variant={styles.flyA} />
        <Bird x={910} y={176} scale={0.6} variant={styles.flyB} />
        <Bird x={820} y={190} scale={0.5} variant={styles.flyC} />
      </g>

      <g className={styles.leaves}>
        <Leaf x={120} y={-20} scale={0.9} />
        <Leaf x={420} y={-30} scale={0.7} />
        <Leaf x={700} y={-10} scale={1} />
        <Leaf x={1000} y={-40} scale={0.8} />
        <Leaf x={1300} y={-20} scale={0.7} />
        <Leaf x={260} y={-60} scale={0.6} />
      </g>
    </svg>
  );
}

const FLOWERS = Array.from({ length: 36 }, (_, i) => ({
  x: 20 + i * 40 + ((i * 17) % 14),
  y: 348 - ((i * 29) % 16),
  h: 22 + ((i * 13) % 22),
  tone: i % 3,
})).filter((p) => p.x < 870 || p.x > 1010);

const BLADES = blades(0, 80, 18, 26);

function Swan({ x, y, scale }: { x: number; y: number; scale: number }) {
  const neck = "M16 -4 C28 -6 30 -22 20 -28 C14 -32 22 -40 30 -36";
  return (
    <g transform={`translate(${x} ${y}) scale(${-scale} ${scale})`}>
      <ellipse className={styles.swanShadow} cx="0" cy="8" rx="28" ry="4" />
      <g className={styles.glide}>
        <path className={styles.swanBody} d="M-26 0 C-22 -12 8 -14 22 -4 C26 0 16 8 -6 8 C-18 8 -28 6 -26 0 Z" />
        <path className={styles.swanBody} d="M-26 0 L-34 -12 L-20 -6 Z" />
        <path className={styles.swanWing} d="M-14 -4 C-4 -12 10 -10 16 -3 C6 0 -6 2 -14 -4 Z" />
        <g className={styles.neckBob}>
          <path className={styles.swanNeckEdge} d={neck} />
          <path className={styles.swanNeck} d={neck} />
          <ellipse className={styles.swanBody} cx="31" cy="-36" rx="5" ry="3.6" />
          <path className={styles.swanBeak} d="M35 -36 L43 -34 L35 -33 Z" />
          <circle className={styles.eye} cx="31" cy="-37" r="0.9" />
        </g>
      </g>
    </g>
  );
}

/** Rolling meadow with a pond and swan, broadleaf trees, wildflowers and butterflies. */
export function MeadowScene() {
  return (
    <svg
      className={styles.meadow}
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="nb-pond" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.stopWater} />
          <stop offset="1" className={styles.stopDeep} />
        </linearGradient>
      </defs>

      {/* far hills + distant trees */}
      <path
        className={styles.hillFar}
        d="M0 210 C180 170 360 190 560 215 C760 240 900 190 1100 180 C1260 172 1360 195 1440 190 V360 H0 Z"
      />
      <Tree x={600} y={224} scale={0.42} />
      <Tree x={1010} y={202} scale={0.38} variant={styles.swayB} />
      <Tree x={1150} y={198} scale={0.48} />

      {/* middle hills */}
      <path
        className={styles.hillMid}
        d="M0 250 C200 215 380 235 600 255 C820 275 1000 225 1200 220 C1320 217 1400 232 1440 230 V360 H0 Z"
      />

      {/* pond */}
      <path
        className={styles.pond}
        d="M800 296 C840 270 1010 268 1070 292 C1104 306 1050 326 940 330 C850 330 770 314 800 296 Z"
      />
      <g transform="translate(935 300)">
        <ellipse className={styles.ripple} cx="0" cy="0" rx="40" ry="6" />
        <ellipse className={`${styles.ripple} ${styles.rippleB}`} cx="0" cy="0" rx="40" ry="6" />
      </g>
      <ellipse className={styles.pad} cx="850" cy="305" rx="16" ry="4" />
      <ellipse className={styles.pad} cx="1020" cy="296" rx="12" ry="3.4" />
      <ellipse className={styles.pad} cx="1000" cy="316" rx="14" ry="3.8" />
      <Swan x={935} y={302} scale={0.9} />

      {/* trees on the hills */}
      <Tree x={130} y={272} scale={1.2} />
      <Tree x={330} y={266} scale={0.7} variant={styles.swayB} />
      <Tree x={1330} y={252} scale={1.05} variant={styles.swayB} />
      <Tree x={1215} y={244} scale={0.62} />

      {/* foreground hill + stream */}
      <path
        className={styles.hillFront}
        d="M0 300 C240 275 460 305 720 310 C980 315 1200 280 1440 296 V360 H0 Z"
      />
      <path className={styles.stream} d="M930 316 C918 334 950 344 922 360 H986 C1004 344 978 332 990 316 Z" />

      <g className={styles.grass}>
        {BLADES.map((b, i) => (
          <g key={i} className={styles.blade}>
            <path className={[styles.grassA, styles.grassB, styles.grassC][b.tone]} d={b.d} />
          </g>
        ))}
      </g>

      <g className={styles.flowers}>
        {FLOWERS.map(({ x, y, h, tone }) => (
          <g key={x} className={styles.flower}>
            <path className={styles.stem} d={`M${x} ${y} Q${x + 4} ${f(y - h / 2)} ${x} ${y - h}`} />
            <circle className={[styles.petalA, styles.petalB, styles.petalC][tone]} cx={x} cy={y - h} r="5.4" />
            <circle className={styles.bloomHeart} cx={x} cy={y - h} r="2.1" />
          </g>
        ))}
      </g>

      <Butterfly x={420} y={228} />
      <Butterfly x={760} y={246} variant={styles.flutterB} />
      <Butterfly x={1180} y={270} variant={styles.flutterC} />
    </svg>
  );
}