import Clouds from "./Clouds";
import styles from "./HeroBackground.module.css";
import Waterfall from "./Waterfall";

// Each bird: horizontal position, vertical position and size inside the flock.
const BIRDS = [
    { x: 10, y: 34, scale: 1 },
    { x: 52, y: 14, scale: 0.8 },
    { x: 70, y: 50, scale: 0.65 },
    { x: 112, y: 30, scale: 0.55 },
];

const FLOCKS = ["flockNear", "flockFar"] as const;

type Point = readonly [x: number, y: number, radius: number];

// Foliage clumps of one broadleaf tree. The trunk base is at (0, 0).
const CANOPY: readonly Point[] = [
    [-62, -168, 38], [58, -176, 40], [-34, -214, 44], [32, -226, 46],
    [0, -262, 40], [-2, -190, 50], [-70, -212, 28], [72, -218, 28],
];

// Builds many small leaves as one path, so each shade costs a single DOM node.
// The golden angle spreads them evenly and gives the same result on every render.
function leaves(offset: number, lift: number) {
    return CANOPY.map(([cx, cy, radius], clump) =>
        Array.from({ length: 46 }, (_, i) => {
            const angle = i * 2.39996 + offset + clump;
            const distance = radius * Math.sqrt((i + 0.5) / 46);
            const x = (cx + Math.cos(angle) * distance - lift).toFixed(1);
            const y = (cy + Math.sin(angle) * distance - lift).toFixed(1);
            return `M${x} ${y}q5-8 11 0q-6 8-11 0Z`;
        }).join(""),
    ).join("");
}

const SHADES = [
    { name: "leafDark", d: leaves(0, -5) },
    { name: "leafMid", d: leaves(1.3, 2) },
    { name: "leafLight", d: leaves(2.9, 9) },
] as const;

function Broadleaf() {
    return (
        <>
            <path
                className={styles.trunk}
                d="M-13 0C-6-22-7-60-6-96C-8-122-30-140-58-166L-52-170C-32-154-16-146-6-136C-8-166-20-190-32-212L-26-215C-12-196-3-182 0-164C2-196 12-214 30-232L35-228C18-206 9-182 7-142C18-154 34-164 56-180L60-175C36-154 10-136 7-104C6-66 8-24 15 0Z"
            />
            {SHADES.map(({ name, d }) => (
                <path key={name} className={`${styles.foliage} ${styles[name]}`} d={d} />
            ))}
        </>
    );
}

function Pine() {
    return (
        <>
            <path className={styles.trunk} d="M-5 0L-2-60H2L5 0Z" />
            <path
                className={styles.leafDark}
                d="M0-210L22-168H11L32-126H18L42-84H24L50-36H-50L-24-84H-42L-18-126H-32L-11-168H-22Z"
            />
            <path className={styles.leafMid} d="M0-210L22-168H11L32-126H18L42-84H24L50-36H0Z" />
        </>
    );
}

interface TreeSpot {
    x: number;
    scale: number;
    kind: "broadleaf" | "pine";
}

const LEFT_TREES: readonly TreeSpot[] = [
    { x: 205, scale: 0.55, kind: "pine" },
    { x: 90, scale: 1.1, kind: "broadleaf" },
    { x: 190, scale: 0.68, kind: "broadleaf" },
    { x: 28, scale: 0.62, kind: "pine" },
];

const RIGHT_TREES: readonly TreeSpot[] = [
    { x: 55, scale: 0.55, kind: "pine" },
    { x: 170, scale: 1.1, kind: "broadleaf" },
    { x: 80, scale: 0.72, kind: "broadleaf" },
    { x: 232, scale: 0.65, kind: "pine" },
];

function Trees({ trees, className }: { trees: readonly TreeSpot[]; className: string }) {
    return (
        <svg className={`${styles.trees} ${className}`} viewBox="0 0 260 340">
            {trees.map(({ x, scale, kind }) => (
                // The outer group places the tree; the inner group sways in the wind.
                <g key={x} transform={`translate(${x} 340) scale(${scale})`}>
                    <g className={styles.tree}>{kind === "pine" ? <Pine /> : <Broadleaf />}</g>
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

            <Clouds />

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

            <svg className={styles.mountains} viewBox="0 0 1440 480" preserveAspectRatio="none">
                <g className={styles.rangeFar}>
                    <path d="M0 230L190 60L330 200L500 10L690 220L850 90L990 190L1170 25L1330 180L1440 110V480H0Z" />
                    <path className={styles.snow} d="M147 98L190 60L231 101L210 93L192 110L174 92Z" />
                    <path className={styles.snow} d="M454 62L500 10L547 62L524 52L503 76L482 54Z" />
                    <path className={styles.snow} d="M1122 69L1170 25L1215 71L1193 62L1172 84L1150 60Z" />
                </g>
                <path
                    className={styles.rangeMid}
                    d="M0 340L150 190L290 330L460 160L650 345L820 215L990 350L1190 170L1350 300L1440 250V480H0Z"
                />
                <path
                    className={styles.rangeNear}
                    d="M0 410C180 330 320 345 480 395S800 440 980 375S1280 330 1440 390V480H0Z"
                />
            </svg>

            <Trees trees={LEFT_TREES} className={styles.treesLeft} />
            <Trees trees={RIGHT_TREES} className={styles.treesRight} />

            <Waterfall side="left" />
            <Waterfall side="right" />
        </div>
    );
}