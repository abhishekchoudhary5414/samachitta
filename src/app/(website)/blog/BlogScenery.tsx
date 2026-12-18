import styles from "./blog.module.css";

/** Decorative sky: sun, drifting clouds, birds and falling leaves. */
export function NatureScene() {
    return (
        <svg
            className={styles.sky}
            viewBox="0 0 1440 560"
            preserveAspectRatio="xMidYMin slice"
            aria-hidden="true"
            focusable="false"
        >
            <defs>
                <g id="blog-cloud">
                    <ellipse className={styles.cloudShade} cx="70" cy="44" rx="70" ry="16" />
                    <circle className={styles.cloud} cx="40" cy="30" r="22" />
                    <circle className={styles.cloud} cx="76" cy="20" r="28" />
                    <circle className={styles.cloud} cx="112" cy="32" r="20" />
                    <rect className={styles.cloud} x="26" y="30" width="100" height="16" rx="8" />
                </g>
            </defs>

            {/* Sun */}
            <g className={styles.sun}>
                <circle className={styles.sunGlow} cx="1190" cy="130" r="120" />
                <g className={styles.sunRays}>
                    {Array.from({ length: 12 }, (_, i) => (
                        <line
                            key={i}
                            className={styles.ray}
                            x1="1190"
                            y1="62"
                            x2="1190"
                            y2="44"
                            transform={`rotate(${i * 30} 1190 130)`}
                        />
                    ))}
                </g>
                <circle className={styles.sunCore} cx="1190" cy="130" r="42" />
            </g>

            {/* Clouds */}
            <use href="#blog-cloud" className={styles.cloudA} x="120" y="90" />
            <use href="#blog-cloud" className={styles.cloudB} x="700" y="170" />
            <use href="#blog-cloud" className={styles.cloudC} x="400" y="40" />

            {/* Birds */}
            <g className={styles.birds}>
                <path className={styles.bird} d="M0 0 q8 -9 16 0 q8 -9 16 0" />
                <path className={styles.bird} d="M44 14 q6 -7 12 0 q6 -7 12 0" />
                <path className={styles.bird} d="M-30 20 q5 -6 10 0 q5 -6 10 0" />
            </g>

            {/* Leaves */}
            <g>
                <ellipse className={styles.leaf} cx="220" cy="60" rx="7" ry="3.5" />
                <ellipse className={styles.leaf} cx="520" cy="30" rx="6" ry="3" />
                <ellipse className={styles.leaf} cx="860" cy="50" rx="8" ry="4" />
                <ellipse className={styles.leaf} cx="1050" cy="20" rx="6" ry="3" />
                <ellipse className={styles.leaf} cx="1330" cy="60" rx="7" ry="3.5" />
            </g>
        </svg>
    );
}

/** Decorative footer: hills, trees, a meditating figure on a rock, lotus and waves. */
export function LotusHorizon() {
    return (
        <svg
            className={styles.horizon}
            viewBox="0 0 1440 340"
            preserveAspectRatio="xMidYMax slice"
            aria-hidden="true"
            focusable="false"
        >
            <defs>
                <g id="blog-lotus">
                    <path className={styles.petalBack} d="M0 0 Q-14 -16 -26 -26 Q-6 -26 0 0Z" />
                    <path className={styles.petalBack} d="M0 0 Q14 -16 26 -26 Q6 -26 0 0Z" />
                    <path className={styles.petal} d="M0 0 Q-12 -18 0 -38 Q12 -18 0 0Z" />
                    <path className={styles.petal} d="M0 0 Q-16 -12 -34 -14 Q-14 -2 0 0Z" />
                    <path className={styles.petal} d="M0 0 Q16 -12 34 -14 Q14 -2 0 0Z" />
                    <circle className={styles.lotusHeart} cx="0" cy="-8" r="4" />
                </g>
            </defs>

            {/* Hills */}
            <path
                className={styles.hillFar}
                d="M0 190 Q180 110 380 170 T760 150 T1100 160 T1440 120 V340 H0Z"
            />
            <path
                className={styles.hillNear}
                d="M0 230 Q220 170 440 215 T860 200 T1200 210 T1440 185 V340 H0Z"
            />

            {/* Trees */}
            <g className={styles.treeLeft}>
                <rect className={styles.trunk} x="132" y="140" width="14" height="110" rx="5" />
                <circle className={styles.canopyDark} cx="139" cy="120" r="48" />
                <circle className={styles.canopy} cx="112" cy="146" r="32" />
                <circle className={styles.canopy} cx="168" cy="144" r="34" />
            </g>
            <g className={styles.treeLeftSmall}>
                <rect className={styles.trunk} x="238" y="190" width="9" height="60" rx="4" />
                <circle className={styles.canopy} cx="242" cy="178" r="26" />
            </g>
            <g className={styles.treeRight}>
                <rect className={styles.trunk} x="1288" y="130" width="14" height="120" rx="5" />
                <circle className={styles.canopyDark} cx="1295" cy="108" r="52" />
                <circle className={styles.canopy} cx="1264" cy="138" r="34" />
                <circle className={styles.canopy} cx="1328" cy="136" r="36" />
            </g>
            <g className={styles.treeRightSmall}>
                <rect className={styles.trunk} x="1196" y="188" width="9" height="62" rx="4" />
                <circle className={styles.canopy} cx="1200" cy="176" r="26" />
            </g>

            {/* Rock, lotus centerpiece and stones */}
            <ellipse className={styles.rockDark} cx="720" cy="262" rx="104" ry="20" />
            <ellipse className={styles.rock} cx="720" cy="252" rx="92" ry="16" />

            <g className={styles.centerpiece}>
                <circle className={styles.aura} cx="720" cy="190" r="88" />
                <g transform="translate(720 246) scale(2.6)">
                    <use href="#blog-lotus" />
                </g>
            </g>

            {/* Balanced zen stones */}
            <g className={styles.cairn}>
                <ellipse className={styles.rock} cx="636" cy="244" rx="28" ry="10" />
                <ellipse className={styles.rockDark} cx="636" cy="231" rx="20" ry="8" />
                <ellipse className={styles.rock} cx="636" cy="220" rx="14" ry="6" />
                <ellipse className={styles.rockDark} cx="636" cy="211" rx="8" ry="4" />
            </g>
            <g className={styles.cairnSmall}>
                <ellipse className={styles.rockDark} cx="806" cy="246" rx="22" ry="8" />
                <ellipse className={styles.rock} cx="806" cy="235" rx="15" ry="6" />
                <ellipse className={styles.rockDark} cx="806" cy="227" rx="9" ry="4" />
            </g>

            {/* Water */}
            <g className={styles.waveBack}>
                <path
                    className={styles.waterDeep}
                    d="M0 268 q90 -22 180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 V340 H0Z"
                />
                <path
                    className={styles.waterDeep}
                    transform="translate(1440 0)"
                    d="M0 268 q90 -22 180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 V340 H0Z"
                />
            </g>

            <use href="#blog-lotus" className={styles.lotusA} x="420" y="292" />
            <use href="#blog-lotus" className={styles.lotusB} x="1030" y="298" />
            <ellipse className={styles.pad} cx="520" cy="304" rx="22" ry="5" />
            <ellipse className={styles.pad} cx="940" cy="308" rx="18" ry="4" />

            <g className={styles.waveFront}>
                <path
                    className={styles.water}
                    d="M0 296 q90 -20 180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 V340 H0Z"
                />
                <path
                    className={styles.water}
                    transform="translate(1440 0)"
                    d="M0 296 q90 -20 180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 V340 H0Z"
                />
                <path
                    className={styles.foam}
                    d="M0 304 q90 -18 180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0"
                />
                <path
                    className={styles.foam}
                    transform="translate(1440 0)"
                    d="M0 304 q90 -18 180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0"
                />
            </g>
        </svg>
    );
}