import styles from "./Waterfall.module.css";

// Moving streaks of white water on the upper and lower falls.
const STREAKS = [
    "M32 36C40 120 46 200 46 288",
    "M44 34C54 120 56 200 60 288",
    "M54 36C66 130 64 210 74 288",
    "M48 290C52 380 56 470 62 564",
    "M64 284C74 380 74 470 86 564",
    "M80 288C94 380 90 470 112 564",
];

// Foam where each fall lands: x, y, radius.
const FOAM = [
    [34, 290, 13], [54, 294, 18], [76, 290, 14], [90, 294, 9],
    [42, 568, 17], [68, 572, 24], [98, 570, 22], [126, 572, 15],
];

export default function Waterfall({ side }: { side: "left" | "right" }) {
    return (
        <svg className={`${styles.falls} ${styles[side]}`} viewBox="0 0 240 600" preserveAspectRatio="none">
            <path
                className={styles.rock}
                d="M0 18L58 32L70 92L96 128L90 232L130 262L142 302L134 382L176 418L168 508L218 556L240 600H0Z"
            />
            <path
                className={styles.rockShade}
                d="M0 120L22 160L14 260L34 300L20 420L40 480L26 600H0ZM96 128L90 232L72 190ZM142 302L134 382L112 340ZM176 418L168 508L142 470Z"
            />
            {/* Grass on the ledges */}
            <path
                className={styles.grass}
                d="M0 8Q30 0 62 34L48 32Q22 22 0 30ZM70 92Q90 100 98 130L80 112ZM90 236Q126 240 144 302L124 270L88 262ZM134 384Q168 392 178 422L158 414ZM168 510Q206 522 222 558L192 542Z"
            />

            <path className={styles.water} d="M22 32Q44 24 62 36C72 120 66 220 86 292H32C40 200 28 110 22 32Z" />
            <path className={styles.water} d="M34 286Q64 274 94 288C110 380 102 470 132 568H42C50 470 36 380 34 286Z" />

            {STREAKS.map((d) => (
                <path key={d} className={styles.streak} d={d} />
            ))}

            <ellipse className={styles.pool} cx="92" cy="584" rx="128" ry="22" />

            {FOAM.map(([cx, cy, r]) => (
                <circle key={`${cx}-${cy}`} className={styles.foam} cx={cx} cy={cy} r={r} />
            ))}
        </svg>
    );
}