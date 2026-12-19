"use client";

import { useState } from "react";
import {
    ArrowUp,
    BookOpenCheck,
    CalendarDays,
    ChevronDown,
    ChevronsDownUp,
    ChevronsUpDown,
    CreditCard,
    Handshake,
    KeyRound,
    Moon,
    Scale,
    ScrollText,
    type LucideIcon,
} from "lucide-react";
import styles from "./TermPageLayout.module.css";

const ICONS = {
    accept: Handshake,
    purpose: BookOpenCheck,
    account: KeyRound,
    payment: CreditCard,
} satisfies Record<string, LucideIcon>;

export type TermsIconKey = keyof typeof ICONS;

export interface TermsSection {
    title: string;
    icon: TermsIconKey;
    paragraphs: string[];
}

interface TermsPageLayoutProps {
    eyebrow: string;
    title: string;
    subtitle: string;
    lastUpdated: string;
    sections: TermsSection[];
}

const STARS = [
    { id: "s1", cx: 120, cy: 60 },
    { id: "s2", cx: 300, cy: 140 },
    { id: "s3", cx: 470, cy: 50 },
    { id: "s4", cx: 640, cy: 120 },
    { id: "s5", cx: 820, cy: 70 },
    { id: "s6", cx: 980, cy: 150 },
    { id: "s7", cx: 1320, cy: 90 },
    { id: "s8", cx: 1400, cy: 190 },
];

const PINES = [60, 190, 330, 520, 760, 980, 1180, 1300, 1400];
const LEAVES = ["l1", "l2", "l3", "l4", "l5"];
const STALKS = [
    { id: "k1", x: 90, height: 230, sway: "swayOne" },
    { id: "k2", x: 130, height: 190, sway: "swayTwo" },
    { id: "k3", x: 1310, height: 210, sway: "swayTwo" },
    { id: "k4", x: 1350, height: 240, sway: "swayOne" },
] as const;

const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function Pine({ x, index }: { x: number; index: number }) {
    const size = 0.8 + (index % 3) * 0.25;
    return (
        <g transform={`translate(${x} 330) scale(${size})`}>
            <g className={index % 2 ? styles.pineB : styles.pineA}>
                <path d="M0 -150 L-38 -70 L-18 -70 L-52 0 L52 0 L18 -70 L38 -70Z" className={styles.pine} />
            </g>
        </g>
    );
}

function NightScene() {
    return (
        <div className={styles.nightScene} aria-hidden="true">
            <svg className={styles.svg} viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" focusable="false">
                <g className={styles.stars}>
                    {STARS.map((star) => (
                        <circle key={star.id} cx={star.cx} cy={star.cy} r="2.5" className={styles.star} />
                    ))}
                </g>

                <line x1="900" y1="40" x2="840" y2="70" className={styles.shootingStar} />

                <circle cx="260" cy="110" r="90" className={styles.moonGlow} />
                <circle cx="260" cy="110" r="46" className={styles.moon} />
                <circle cx="278" cy="98" r="40" className={styles.moonShade} />

                <g className={styles.mistSlow}>
                    <ellipse cx="500" cy="250" rx="220" ry="20" className={styles.mist} />
                    <ellipse cx="780" cy="230" rx="160" ry="14" className={styles.mist} />
                </g>
                <g className={styles.mistFast}>
                    <ellipse cx="1050" cy="270" rx="240" ry="18" className={styles.mist} />
                </g>

                <path
                    className={styles.ridgeBack}
                    d="M0 360 L0 240 Q180 170 360 230 T720 220 T1080 230 T1440 200 L1440 360Z"
                />
                {PINES.map((x, index) => (
                    <Pine key={x} x={x} index={index} />
                ))}
                <path
                    className={styles.ridgeFront}
                    d="M0 360 L0 320 Q360 280 720 316 T1440 304 L1440 360Z"
                />
            </svg>
        </div>
    );
}

function Bamboo({ x, height, sway }: { x: number; height: number; sway: "swayOne" | "swayTwo" }) {
    const nodes = Array.from({ length: Math.floor(height / 50) }, (_, i) => i);
    return (
        <g transform={`translate(${x} 290)`}>
            <g className={`${styles.bamboo} ${styles[sway]}`}>
                <rect x="-5" y={-height} width="10" height={height} rx="4" className={styles.stalk} />
                {nodes.map((i) => (
                    <rect key={i} x="-7" y={-(i + 1) * 50} width="14" height="4" rx="2" className={styles.node} />
                ))}
                <ellipse cx="22" cy={-height + 30} rx="22" ry="6" transform={`rotate(-25 22 ${-height + 30})`} className={styles.bambooLeaf} />
                <ellipse cx="-22" cy={-height + 70} rx="22" ry="6" transform={`rotate(25 -22 ${-height + 70})`} className={styles.bambooLeaf} />
            </g>
        </g>
    );
}

function GardenScene() {
    return (
        <div className={styles.gardenScene} aria-hidden="true">
            <svg className={styles.svg} viewBox="0 0 1440 340" preserveAspectRatio="xMidYMax meet" focusable="false">
                <path className={styles.sand} d="M0 340 L0 270 Q360 230 720 256 T1440 250 L1440 340Z" />

                {[130, 190, 250, 310].map((rx, i) => (
                    <ellipse key={rx} cx="720" cy="296" rx={rx} ry={14 + i * 7} className={styles.rake} />
                ))}

                {STALKS.map((stalk) => (
                    <Bamboo key={stalk.id} x={stalk.x} height={stalk.height} sway={stalk.sway} />
                ))}

                <g transform="translate(1080 300)">
                    <rect x="-28" y="-6" width="56" height="12" rx="4" className={styles.stone} />
                    <rect x="-8" y="-70" width="16" height="64" className={styles.stoneDark} />
                    <rect x="-24" y="-102" width="48" height="32" rx="3" className={styles.stone} />
                    <rect x="-12" y="-96" width="24" height="20" rx="2" className={styles.lantern} />
                    <path d="M-36 -102 L0 -134 L36 -102Z" className={styles.stoneDark} />
                </g>

                <g className={styles.cairn}>
                    <ellipse cx="720" cy="292" rx="46" ry="16" className={styles.stoneDark} />
                    <ellipse cx="720" cy="270" rx="33" ry="12" className={styles.stone} />
                    <ellipse cx="720" cy="252" rx="21" ry="9" className={styles.stoneDark} />
                    <ellipse cx="720" cy="239" rx="11" ry="6" className={styles.stone} />
                </g>

                <g className={styles.leaves}>
                    {LEAVES.map((id) => (
                        <path key={id} d="M0 0 Q8 -8 16 0 Q8 8 0 0Z" className={styles.leaf} />
                    ))}
                </g>
            </svg>
        </div>
    );
}

export default function TermsPageLayout({
    eyebrow,
    title,
    subtitle,
    lastUpdated,
    sections,
}: TermsPageLayoutProps) {
    const [openIds, setOpenIds] = useState<string[]>(() => [slugify(sections[0]?.title ?? "")]);
    const [seenIds, setSeenIds] = useState<string[]>(() => [slugify(sections[0]?.title ?? "")]);

    const allIds = sections.map((section) => slugify(section.title));
    const allOpen = openIds.length === allIds.length;

    const toggle = (id: string) => {
        setOpenIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
        setSeenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    };

    const toggleAll = () => {
        setOpenIds(allOpen ? [] : allIds);
        setSeenIds(allIds);
    };

    return (
        <main className={styles.page}>
            <header className={styles.hero}>
                <NightScene />
                <div className={styles.heroContent}>
                    <span className={styles.eyebrow}>
                        <Moon size={16} />
                        {eyebrow}
                    </span>
                    <h1 className={styles.title}>{title}</h1>
                    <p className={styles.subtitle}>{subtitle}</p>
                    <span className={styles.updated}>
                        <CalendarDays size={16} />
                        Last updated {lastUpdated}
                    </span>
                </div>
            </header>

            <div className={styles.body}>
                <div className={styles.toolbar}>
                    <div className={styles.progress}>
                        <span className={styles.progressLabel}>
                            <ScrollText size={16} />
                            {seenIds.length} of {allIds.length} sections reviewed
                        </span>
                        <progress className={styles.track} value={seenIds.length} max={allIds.length} aria-label="Sections reviewed" />
                    </div>
                    <button type="button" className={styles.expandButton} onClick={toggleAll}>
                        {allOpen ? <ChevronsDownUp size={16} /> : <ChevronsUpDown size={16} />}
                        {allOpen ? "Collapse all" : "Expand all"}
                    </button>
                </div>

                <ol className={styles.timeline}>
                    {sections.map((section, index) => {
                        const id = slugify(section.title);
                        const isOpen = openIds.includes(id);
                        const Icon = ICONS[section.icon];
                        return (
                            <li key={id} className={styles.item}>
                                <span className={`${styles.badge} ${isOpen ? styles.badgeOpen : ""}`}>
                                    <Icon size={20} />
                                </span>
                                <div className={`${styles.card} ${isOpen ? styles.cardOpen : ""}`}>
                                    <button
                                        type="button"
                                        className={styles.trigger}
                                        onClick={() => toggle(id)}
                                        aria-expanded={isOpen}
                                        aria-controls={`panel-${id}`}
                                        id={`trigger-${id}`}
                                    >
                                        <span className={styles.triggerText}>
                                            <span className={styles.step}>Clause {String(index + 1).padStart(2, "0")}</span>
                                            <span className={styles.cardTitle}>{section.title}</span>
                                        </span>
                                        <ChevronDown size={20} className={styles.chevron} />
                                    </button>
                                    <div
                                        id={`panel-${id}`}
                                        role="region"
                                        aria-labelledby={`trigger-${id}`}
                                        className={`${styles.panel} ${isOpen ? styles.panelOpen : ""}`}
                                    >
                                        <div className={styles.panelInner}>
                                            {section.paragraphs.map((text) => (
                                                <p key={text} className={styles.text}>
                                                    {text}
                                                </p>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ol>

                <aside className={styles.note}>
                    <Scale size={22} className={styles.noteIcon} />
                    <p className={styles.noteText}>
                        By continuing to use SamaChitta, you confirm that you have read and accepted these terms.
                    </p>
                </aside>
            </div>

            <footer className={styles.footer}>
                <GardenScene />
             
            </footer>
        </main>
    );
}