"use client";

import { useRouter } from "next/navigation";
import { ArrowUpDown, Flower2, Leaf, Sparkles } from "lucide-react";
import styles from "./free-resources.module.css";

const OPTIONS = [
  { value: "latest", label: "Latest resources" },
  { value: "popular", label: "Most popular" },
  { value: "downloads", label: "Most downloaded" },
  { value: "likes", label: "Most liked" },
  { value: "oldest", label: "Oldest resources" },
];

type Props = { sort: string; params: Record<string, string> };

export function SortSelect({ sort, params }: Props) {
  const router = useRouter();

  const onChange = (value: string) => {
    const next = new URLSearchParams(params);
    if (value !== "latest") next.set("sort", value);
    const qs = next.toString();
    router.push(`/free-resources${qs ? `?${qs}` : ""}`, { scroll: false });
  };

  return (
    <label className={styles.sortWrap}>
      <ArrowUpDown size={16} aria-hidden="true" />
      <span className={styles.sortLabel}>Sort by</span>
      <select value={sort} onChange={(e) => onChange(e.target.value)} className={styles.sortSelect}>
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}

/** Animated sky, sun, clouds and hills. Sits behind the hero. */
export function HeroScene() {
  return (
    <div className={styles.heroScene} aria-hidden="true">
      <svg className={styles.svg} viewBox="0 0 1440 600" preserveAspectRatio="xMidYMax slice">
        <circle className={styles.sunGlow} cx="1180" cy="160" r="120" />
        <circle className={styles.sun} cx="1180" cy="160" r="58" />

        <g transform="translate(120 90)">
          <g className={`${styles.cloud} ${styles.drift}`}>
            <circle cx="40" cy="40" r="24" /><circle cx="76" cy="28" r="30" /><circle cx="114" cy="42" r="22" />
            <rect x="40" y="40" width="76" height="24" rx="12" />
          </g>
        </g>
        <g transform="translate(620 40)">
          <g className={`${styles.cloud} ${styles.cloudShade} ${styles.driftSlow}`}>
            <circle cx="36" cy="36" r="20" /><circle cx="68" cy="26" r="26" /><circle cx="100" cy="38" r="18" />
            <rect x="36" y="36" width="64" height="20" rx="10" />
          </g>
        </g>
        <g transform="translate(920 210)">
          <g className={`${styles.cloud} ${styles.driftRev}`}>
            <circle cx="30" cy="30" r="16" /><circle cx="56" cy="22" r="22" /><circle cx="84" cy="32" r="15" />
            <rect x="30" y="30" width="54" height="17" rx="8" />
          </g>
        </g>

        <g className={styles.birds}>
          <path className={styles.bird} d="M300 170 q14 -16 28 0 q14 -16 28 0" />
          <path className={`${styles.bird} ${styles.bird2}`} d="M380 120 q10 -12 20 0 q10 -12 20 0" />
        </g>

        <path className={styles.hillFar} d="M0 470 C180 380 340 420 520 440 C720 462 860 360 1060 400 C1220 430 1340 400 1440 380 V600 H0Z" />
        <path className={styles.hillMid} d="M0 520 C200 450 400 500 620 500 C860 500 1020 430 1220 470 C1330 490 1400 480 1440 470 V600 H0Z" />
        <path className={styles.hillNear} d="M0 570 C240 520 460 560 720 556 C980 552 1200 520 1440 556 V600 H0Z" />
      </svg>

      <Leaf className={`${styles.float} ${styles.f1}`} size={26} />
      <Flower2 className={`${styles.float} ${styles.f2}`} size={30} />
      <Leaf className={`${styles.float} ${styles.f3}`} size={22} />
      <Sparkles className={`${styles.float} ${styles.f4}`} size={20} />
    </div>
  );
}

/** Animated meditator beside a lake, tree and lotus. Sits at the bottom of the page. */
export function MeditationScene() {
  return (
    <div className={styles.footScene} aria-hidden="true">
      <svg className={styles.svg} viewBox="0 0 1440 380" preserveAspectRatio="xMidYMax slice">
        <path className={styles.hillFar} d="M0 200 C200 130 380 190 600 170 C840 150 1020 90 1240 150 C1340 176 1400 160 1440 150 V380 H0Z" />
        <path className={styles.hillMid} d="M0 250 C240 190 460 250 720 235 C980 220 1180 180 1440 230 V380 H0Z" />

        {/* tree */}
        <g transform="translate(150 0)">
          <rect className={styles.trunk} x="-9" y="170" width="18" height="120" rx="6" />
          <g className={styles.sway}>
            <circle className={styles.leafDark} cx="0" cy="140" r="56" />
            <circle className={styles.leafMid} cx="-38" cy="172" r="38" />
            <circle className={styles.leafMid} cx="40" cy="170" r="40" />
            <circle className={styles.leafLight} cx="8" cy="112" r="30" />
          </g>
        </g>

        {/* lake */}
        <rect className={styles.water} x="0" y="270" width="1440" height="110" />
        <g className={styles.waveA}><path className={styles.waveDeep} d="M-200 292 q60 -16 120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 V380 H-200Z" /></g>
        <g className={styles.waveB}><path className={styles.waveFoam} d="M-200 330 q60 -14 120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 V380 H-200Z" /></g>

        {/* rock + meditator */}
        <g transform="translate(720 0)">
          <ellipse className={styles.ripple} cx="0" cy="300" rx="150" ry="14" />
          <ellipse className={`${styles.ripple} ${styles.ripple2}`} cx="0" cy="300" rx="150" ry="14" />
          <path className={styles.rock} d="M-110 304 C-100 262 -60 244 0 244 C60 244 100 262 110 304Z" />
          <path className={styles.rockDark} d="M-30 304 C-20 270 20 262 60 270 C90 278 100 292 110 304Z" />
          <circle className={styles.aura} cx="0" cy="170" r="74" />
          <path className={styles.body} d="M-34 250 C-30 206 -22 188 0 188 C22 188 30 206 34 250Z" />
          <path className={styles.body} d="M-62 252 C-40 236 40 236 62 252 C40 262 -40 262 -62 252Z" />
          <circle className={styles.head} cx="0" cy="168" r="17" />
        </g>

        {/* lotus + pads */}
        <g transform="translate(1100 316)">
          <ellipse className={styles.pad} cx="0" cy="0" rx="42" ry="8" />
          <g className={styles.bloom}>
            <path className={styles.petal} d="M0 -2 C-10 -14 -8 -26 0 -34 C8 -26 10 -14 0 -2Z" />
            <path className={styles.petal} d="M-2 -2 C-18 -8 -26 -18 -26 -26 C-14 -24 -4 -14 -2 -2Z" />
            <path className={styles.petal} d="M2 -2 C18 -8 26 -18 26 -26 C14 -24 4 -14 2 -2Z" />
          </g>
        </g>
        <g transform="translate(1260 336)"><ellipse className={styles.pad} cx="0" cy="0" rx="30" ry="6" /></g>

        {/* fireflies */}
        <circle className={styles.spark} cx="380" cy="190" r="3" />
        <circle className={`${styles.spark} ${styles.spark2}`} cx="520" cy="130" r="2.5" />
        <circle className={`${styles.spark} ${styles.spark3}`} cx="930" cy="150" r="3" />
        <circle className={styles.spark} cx="1220" cy="190" r="2.5" />
      </svg>
    </div>
  );
}