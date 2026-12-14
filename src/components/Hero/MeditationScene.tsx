import styles from "./MeditationScene.module.css";

const AURA = [78, 112, 146];

// Sparks that drift upward around the figure.
const SPARKS = [
  [78, 330], [112, 240], [96, 160], [160, 112],
  [246, 108], [306, 168], [292, 250], [326, 330],
];

// Energy points along the body, from crown to base.
const CHAKRAS = [132, 176, 218, 252, 286, 318, 346];

const STAR = "M0-9C1-3 3-1 9 0C3 1 1 3 0 9C-1 3-3 1-9 0C-3-1-1-3 0-9Z";

export default function MeditationScene({ practice }: { practice: string }) {
  return (
    <svg
      className={styles.scene}
      data-practice={practice}
      viewBox="0 0 400 500"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Animated illustration of a person meditating and manifesting"
    >
      <rect className={styles.sky} width="400" height="500" />

      {AURA.map((r) => (
        <circle key={r} className={styles.aura} cx="200" cy="240" r={r} />
      ))}
      <circle className={styles.breath} cx="200" cy="240" r="100" />

      <g className={styles.rays}>
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d="M200 92V66" transform={`rotate(${i * 22.5} 200 240)`} />
        ))}
      </g>

      <ellipse className={styles.shadow} cx="200" cy="426" rx="118" ry="12" />

      <g className={styles.figure}>
        <ellipse className={styles.cushion} cx="200" cy="394" rx="132" ry="24" />

        <path className={styles.hair} d="M160 178C154 122 180 112 200 112S246 122 240 178C246 206 232 220 220 214H180C168 220 154 206 160 178Z" />
        <circle className={styles.hair} cx="200" cy="112" r="17" />
        <path className={styles.neck} d="M188 186H212V218H188Z" />

        <path className={styles.body} d="M200 208C160 208 146 230 150 262L164 350H236L250 262C254 230 240 208 200 208Z" />

        <circle className={styles.skin} cx="200" cy="164" r="31" />
        <path className={styles.hair} d="M168 164C166 128 190 128 204 130C222 132 236 144 232 166C216 160 204 150 200 140C194 154 184 162 168 164Z" />
        <path className={styles.face} d="M182 168q6 5 12 0M206 168q6 5 12 0M192 182q8 6 16 0" />

        <path className={styles.sleeve} d="M162 232C136 262 130 284 126 308" />
        <path className={styles.sleeve} d="M238 232C264 262 270 284 274 308" />
        <path className={styles.arm} d="M126 308Q116 332 104 346" />
        <path className={styles.arm} d="M274 308Q284 332 296 346" />

        <path className={styles.legs} d="M200 334C158 340 120 342 90 362C68 380 88 398 122 396C160 394 190 384 200 380C210 384 240 394 278 396C312 398 332 380 310 362C280 342 242 340 200 334Z" />
        <path className={styles.fold} d="M132 388C170 384 214 366 252 362M268 388C242 386 222 380 204 372" />

        {/* Hands resting on the knees */}
        <circle className={styles.skin} cx="102" cy="351" r="11" />
        <circle className={styles.skin} cx="298" cy="351" r="11" />

        {CHAKRAS.map((cy) => (
          <circle key={cy} className={styles.chakra} cx="200" cy={cy} r="4.5" />
        ))}
      </g>

      {/* The manifested intention above the head */}
      <g transform="translate(200 62)">
        <g className={styles.intention}>
          <circle r="22" />
          <path d={STAR} />
        </g>
      </g>

      {SPARKS.map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path className={styles.spark} d={STAR} />
        </g>
      ))}
    </svg>
  );
}