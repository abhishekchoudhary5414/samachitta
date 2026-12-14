import styles from "./HeroBackground.module.css";

// Each bird: horizontal position, vertical position and size inside the flock.
const BIRDS = [
  { x: 10, y: 34, scale: 1 },
  { x: 52, y: 14, scale: 0.8 },
  { x: 70, y: 50, scale: 0.65 },
  { x: 112, y: 30, scale: 0.55 },
];

const FLOCKS = ["flockNear", "flockFar"] as const;

const LEFT_TREES = [
  { x: 14, scale: 1 },
  { x: 74, scale: 0.72 },
  { x: 124, scale: 0.5 },
];

const RIGHT_TREES = [
  { x: 40, scale: 0.55 },
  { x: 90, scale: 0.78 },
  { x: 150, scale: 0.95 },
];

function Trees({ trees, className }: { trees: typeof LEFT_TREES; className: string }) {
  return (
    <svg className={`${styles.trees} ${className}`} viewBox="0 0 190 220">
      {trees.map(({ x, scale }) => (
        // The outer group places the tree; the inner group sways in the wind.
        <g key={x} transform={`translate(${x} 220) scale(${scale})`}>
          <g className={styles.tree}>
            <path className={styles.trunk} d="M-4 0L-2-48H2L4 0Z" />
            <path className={styles.leavesBack} d="M0-175L34-100H18L44-40H-44L-18-100H-34Z" />
            <path className={styles.leavesFront} d="M0-175L34-100H18L44-40H0Z" />
          </g>
        </g>
      ))}
    </svg>
  );
}

export default function HeroBackground() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.sunTrack}>
        <svg className={styles.sun} viewBox="-100 -100 200 200">
          <circle className={styles.glowOuter} r="98" />
          <circle className={styles.glowInner} r="70" />
          <circle className={styles.core} r="44" />
        </svg>
      </div>

      {FLOCKS.map((flock) => (
        <div key={flock} className={`${styles.flock} ${styles[flock]}`}>
          <svg className={styles.birds} viewBox="0 0 140 70">
            {BIRDS.map(({ x, y, scale }) => (
              <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
                <path className={styles.wings} d="M0 0Q6-9 12 0Q18-9 24 0" />
              </g>
            ))}
          </svg>
        </div>
      ))}

      <svg className={styles.mountains} viewBox="0 0 1440 320" preserveAspectRatio="none">
        <path
          className={styles.rangeFar}
          d="M0 190L170 80L300 165L470 40L640 170L790 90L960 180L1140 55L1300 150L1440 95V320H0Z"
        />
        <path
          className={styles.rangeMid}
          d="M0 230L130 165L290 240L440 140L620 235L800 170L980 250L1180 150L1320 215L1440 180V320H0Z"
        />
        <path
          className={styles.rangeNear}
          d="M0 275C180 215 320 225 480 265S800 300 980 255S1280 215 1440 260V320H0Z"
        />
      </svg>

      <Trees trees={LEFT_TREES} className={styles.treesLeft} />
      <Trees trees={RIGHT_TREES} className={styles.treesRight} />
    </div>
  );
}