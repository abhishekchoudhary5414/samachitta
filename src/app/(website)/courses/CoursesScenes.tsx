import styles from "./courses.module.css";

type Spot = { x: number; y: number; s?: number };

/* Seamless wave: 20 segments x 90 units, shifted by 4 segments in CSS */
const waveFlow = (amplitude: number) =>
  `M0 0q45 ${-amplitude} 90 0${"t90 0".repeat(19)}V400H0Z`;

const place = ({ x, y, s = 1 }: Spot) => `translate(${x} ${y}) scale(${s})`;

/* ---------- Hero: sunrise over misty hills ---------- */

const CLOUDS: Spot[] = [
  { x: 150, y: 80, s: 1.3 },
  { x: 560, y: 46, s: 0.8 },
  { x: 1020, y: 120, s: 1.1 },
];

const BIRDS: Spot[] = [
  { x: 360, y: 170 },
  { x: 410, y: 195, s: 0.7 },
  { x: 1060, y: 150, s: 0.9 },
];

const PINES: Spot[] = [
  { x: 110, y: 500, s: 1.1 },
  { x: 230, y: 496, s: 0.8 },
  { x: 335, y: 506, s: 0.9 },
  { x: 560, y: 494, s: 0.8 },
  { x: 900, y: 462, s: 0.7 },
  { x: 1180, y: 492 },
  { x: 1290, y: 500, s: 1.2 },
  { x: 1385, y: 496, s: 0.8 },
];

const LEAVES: Spot[] = [
  { x: 300, y: 260 },
  { x: 1110, y: 240, s: 1.2 },
  { x: 520, y: 370, s: 0.8 },
  { x: 960, y: 390 },
];

export function HeroScene() {
  return (
    <svg
      className={`${styles.scene} ${styles.heroScene}`}
      viewBox="0 0 1440 640"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <g className={styles.clouds}>
        {CLOUDS.map((c, i) => (
          <g key={i} transform={place(c)}>
            <g className={styles.cloud}>
              <ellipse className={styles.cloudShade} cx="60" cy="46" rx="64" ry="18" />
              <ellipse className={styles.cloudBody} cx="60" cy="38" rx="60" ry="20" />
              <ellipse className={styles.cloudBody} cx="44" cy="24" rx="28" ry="20" />
              <ellipse className={styles.cloudBody} cx="82" cy="20" rx="32" ry="24" />
            </g>
          </g>
        ))}
      </g>

      <circle className={styles.sunGlow} cx="720" cy="430" r="300" />
      <circle className={styles.sunGlow} cx="720" cy="430" r="200" />
      <g className={styles.rings}>
        <circle className={styles.ring} cx="720" cy="430" r="120" />
        <circle className={styles.ring} cx="720" cy="430" r="120" />
        <circle className={styles.ring} cx="720" cy="430" r="120" />
      </g>
      <circle className={styles.sun} cx="720" cy="430" r="84" />

      <g className={styles.birds}>
        {BIRDS.map((b, i) => (
          <g key={i} transform={place(b)}>
            <path className={styles.bird} d="M0 0q8-9 16 0q8-9 16 0" />
          </g>
        ))}
      </g>

      <path
        className={styles.hillFar}
        d="M0 470C160 400 300 420 460 450S760 380 940 420S1240 400 1440 440V640H0Z"
      />
      <path
        className={styles.hillMid}
        d="M0 520C200 450 380 500 560 480S900 430 1100 470S1360 490 1440 470V640H0Z"
      />

      <g className={styles.pines}>
        {PINES.map((p, i) => (
          <g key={i} transform={place(p)}>
            <g className={styles.pine}>
              <rect className={styles.trunk} x="-4" y="-12" width="8" height="14" />
              <path
                className={styles.pineBody}
                d="M0-96L16-64H8L22-40H10L28-12H-28L-10-40H-22L-8-64H-16Z"
              />
            </g>
          </g>
        ))}
      </g>

      <path
        className={styles.hillNear}
        d="M0 590C240 540 460 575 720 560S1180 540 1440 585V640H0Z"
      />

      <g className={styles.leaves}>
        {LEAVES.map((l, i) => (
          <g key={i} transform={place(l)}>
            <path className={styles.leaf} d="M0 0C6-8 16-4 14 8C4 12-2 6 0 0Z" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/* ---------- Bottom: meditator on a rock in a lotus lake ---------- */

const LOTUSES: Spot[] = [
  { x: 300, y: 268 },
  { x: 520, y: 262, s: 0.9 },
  { x: 930, y: 252, s: 1.1 },
  { x: 1130, y: 270 },
  { x: 1255, y: 240, s: 0.8 },
];

const PETAL_ANGLES = [-56, 56, -28, 28, 0];

const STREAKS: Spot[] = [
  { x: 230, y: 210, s: 40 },
  { x: 400, y: 195, s: 46 },
  { x: 560, y: 215, s: 34 },
  { x: 900, y: 200, s: 54 },
  { x: 1040, y: 222, s: 36 },
];

const REEDS = [
  { x: 40, h: 120, d: -14 },
  { x: 85, h: 165, d: 10 },
  { x: 130, h: 105, d: 18 },
  { x: 440, h: 80, d: -8 },
  { x: 470, h: 100, d: 8 },
  { x: 975, h: 95, d: -9 },
  { x: 1005, h: 75, d: 7 },
  { x: 1315, h: 110, d: -16 },
  { x: 1355, h: 155, d: -8 },
  { x: 1400, h: 125, d: 14 },
];

export function LakeScene() {
  return (
    <svg
      className={`${styles.scene} ${styles.lakeScene}`}
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="lake-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.waterTop} />
          <stop offset="1" className={styles.waterBottom} />
        </linearGradient>
      </defs>

      <path
        className={styles.farShore}
        d="M0 130C200 90 380 120 560 105S960 80 1140 110S1380 120 1440 100V360H0Z"
      />
      <rect x="0" y="150" width="1440" height="210" fill="url(#lake-water)" />

      {STREAKS.map(({ x, y, s }, i) => (
        <ellipse key={i} className={styles.streak} cx={x} cy={y} rx={s} ry="2" />
      ))}

      <g transform="translate(0 168)">
        <path className={`${styles.wave} ${styles.waveBack}`} d={waveFlow(7)} />
      </g>

      <path
        className={styles.rock}
        d="M590 246C600 180 650 152 700 150C770 146 830 168 850 246Z"
      />
      <path
        className={styles.rockShade}
        d="M745 150C790 150 832 170 850 246H770C772 205 762 172 745 150Z"
      />

      <g transform="translate(725 152)">
        <circle className={styles.auraGlow} cx="0" cy="-44" r="78" />
        <circle className={styles.aura} cx="0" cy="-44" r="98" />
        <circle className={styles.aura} cx="0" cy="-44" r="124" />
        <g className={styles.figure}>
          <ellipse className={styles.legs} cx="0" cy="-6" rx="46" ry="12" />
          <path
            className={styles.robe}
            d="M-24-10C-22-52-12-66 0-66C12-66 22-52 24-10Z"
          />
          <path className={styles.arm} d="M-20-48C-34-30-34-16-26-10" />
          <path className={styles.arm} d="M20-48C34-30 34-16 26-10" />
          <circle className={styles.head} cx="0" cy="-76" r="10" />
        </g>
      </g>

      <g transform="translate(0 236)">
        <path className={`${styles.wave} ${styles.waveMid}`} d={waveFlow(9)} />
      </g>

      <g className={styles.ripples}>
        <ellipse className={styles.ripple} cx="720" cy="240" rx="150" ry="12" />
        <ellipse className={styles.ripple} cx="720" cy="240" rx="150" ry="12" />
        <ellipse className={styles.ripple} cx="720" cy="240" rx="150" ry="12" />
      </g>

      <g className={styles.lotuses}>
        {LOTUSES.map((l, i) => (
          <g key={i} transform={place(l)}>
            <g className={styles.lotus}>
              <ellipse className={styles.pad} cx="0" cy="0" rx="40" ry="9" />
              {PETAL_ANGLES.map((a) => (
                <ellipse
                  key={a}
                  className={styles.petal}
                  cx="0"
                  cy="-16"
                  rx="7"
                  ry="17"
                  transform={`rotate(${a})`}
                />
              ))}
              <circle className={styles.lotusCore} cx="0" cy="-10" r="5" />
            </g>
          </g>
        ))}
      </g>

      <g transform="translate(0 296)">
        <path className={`${styles.wave} ${styles.waveFront}`} d={waveFlow(11)} />
      </g>

      <g className={styles.reeds}>
        {REEDS.map(({ x, h, d }) => (
          <g key={x} transform={`translate(${x} 362)`}>
            <g className={styles.reed}>
              <line className={styles.stalk} x1="0" y1="0" x2={d} y2={-h} />
              <ellipse className={styles.cattail} cx={d} cy={-h + 14} rx="5" ry="14" />
            </g>
          </g>
        ))}
      </g>

      <path
        className={styles.shore}
        d="M0 346C300 332 600 354 900 342S1300 332 1440 346V360H0Z"
      />
    </svg>
  );
}