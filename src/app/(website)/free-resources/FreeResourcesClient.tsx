"use client";

import { useRouter } from "next/navigation";
import { ArrowUp, ArrowUpDown, Feather, Flower2, Leaf, Sparkles, Wind } from "lucide-react";
import styles from "./free-resources.module.css";

/* ------------------------------------------------------------------ */
/* Sort dropdown                                                        */
/* ------------------------------------------------------------------ */
const SORT_OPTIONS = [
  { value: "latest", label: "Latest resources" },
  { value: "popular", label: "Most popular" },
  { value: "downloads", label: "Most downloaded" },
  { value: "likes", label: "Most liked" },
  { value: "oldest", label: "Oldest resources" },
];

export function SortSelect({ sort, params }: { sort: string; params: Record<string, string> }) {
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
      <span className={styles.sortLabel}>Sort</span>
      <select value={sort} onChange={(e) => onChange(e.target.value)} className={styles.sortSelect}>
        {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Shared data                                                          */
/* ------------------------------------------------------------------ */
const s = styles;
const HERO_PINES_MID: [number, number, number][] = [[120, 470, 0.8], [330, 454, 0.7], [470, 442, 0.75], [640, 426, 0.65], [860, 480, 0.7], [980, 464, 0.8], [1180, 426, 0.7], [1300, 446, 0.8]];
const HERO_PINES_NEAR: [number, number, number][] = [[70, 612, 1.5], [190, 588, 1.1], [1250, 600, 1.5], [1360, 578, 1.2], [1310, 606, 1]];
const FOOT_TREELINE: [number, number, number][] = Array.from({ length: 26 }, (_, i) => [i * 58 + (i % 3) * 9, 320 + (i % 4) * 5, 0.5 + ((i * 7) % 5) * 0.06]);
const CANOPY_DARK: [number, number, number][] = [[120, 200, 60], [200, 170, 70], [270, 200, 55], [80, 170, 45], [160, 130, 60], [230, 120, 50], [300, 170, 40]];
const CANOPY_MID: [number, number, number][] = [[110, 180, 45], [190, 145, 52], [255, 170, 45], [150, 115, 40], [225, 100, 36], [70, 150, 30]];
const CANOPY_LIGHT: [number, number, number][] = [[120, 160, 28], [180, 120, 30], [240, 140, 26], [160, 95, 22], [210, 90, 20]];
const TUFTS: [number, number, number][] = Array.from({ length: 32 }, (_, i) => [i * 47 + (i % 4) * 8, 524 + (i % 3) * 12, 0.8 + (i % 5) * 0.14]);
const REEDS: [number, number, number][] = [[1196, 506, 1], [1214, 510, 1.2], [1232, 504, 0.9], [1250, 512, 1.1], [1268, 506, 1.3], [226, 444, 0.8], [242, 448, 1], [258, 442, 0.9]];
const WILDFLOWERS: [number, number][] = [[90, 536], [150, 548], [210, 530], [620, 548], [700, 540], [980, 552], [1100, 538], [1330, 540], [1400, 552]];

/* ------------------------------------------------------------------ */
/* Hero: dawn over the mountains                                        */
/* ------------------------------------------------------------------ */
export function HeroScene() {
  return (
    <div className={s.heroScene} aria-hidden="true">
      <svg className={s.svg} viewBox="0 0 1440 720" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="h-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className={s.stCloudShade} />
            <stop offset=".55" className={s.stCloud} />
            <stop offset="1" className={s.stLight} />
          </linearGradient>
          <radialGradient id="h-sun">
            <stop offset="0" className={s.stSun} stopOpacity=".9" />
            <stop offset=".3" className={s.stSun} stopOpacity=".25" />
            <stop offset="1" className={s.stSun} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="h-m1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className={s.stHaze2} />
            <stop offset="1" className={s.stCloud} />
          </linearGradient>
          <linearGradient id="h-m2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className={s.stHaze3} />
            <stop offset="1" className={s.stLight} />
          </linearGradient>
          <linearGradient id="h-near" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className={s.stMeadow} />
            <stop offset=".65" className={s.stLight} />
            <stop offset="1" className={s.stBg} />
          </linearGradient>
          <linearGradient id="h-mist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className={s.stBg} stopOpacity="0" />
            <stop offset=".5" className={s.stBg} stopOpacity=".8" />
            <stop offset="1" className={s.stBg} stopOpacity="0" />
          </linearGradient>
          <filter id="h-soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="7" /></filter>
          <g id="h-pine">
            <rect x="-3" y="-6" width="6" height="10" className={s.fTrunk} />
            <path d="M0 -92 L-22 -42 H22Z M0 -72 L-30 -18 H30Z M0 -50 L-38 -2 H38Z" className={s.pineBody} />
            <path d="M0 -92 L22 -42 H0Z M0 -72 L30 -18 H0Z M0 -50 L38 -2 H0Z" className={s.pineShade} />
          </g>
          <g id="h-bird">
            <path className={s.bird} d="M0 0 C-8 -10 -20 -10 -32 -2 C-20 -5 -10 -2 0 3Z" />
            <path className={s.bird} d="M0 0 C8 -10 20 -10 32 -2 C20 -5 10 -2 0 3Z" />
          </g>
        </defs>

        <rect width="1440" height="720" fill="url(#h-sky)" />

        {/* sun */}
        <circle cx="1130" cy="190" r="320" fill="url(#h-sun)" className={s.sunPulse} />
        <g transform="translate(1130 190)"><g className={s.rays}>
          {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 -76 L-7 -230 L7 -230Z" transform={`rotate(${i * 30})`} className={s.ray} />)}
        </g></g>
        <circle cx="1130" cy="190" r="52" className={s.fSun} />
        <circle cx="1130" cy="190" r="38" className={s.fBg} fillOpacity=".35" />

        {/* far mountains with snow + shaded faces */}
        <path d="M0 400 L110 330 L190 372 L300 270 L400 360 L520 300 L640 380 L760 290 L880 370 L1000 250 L1120 350 L1240 300 L1340 360 L1440 320 V720 H0Z" fill="url(#h-m1)" />
        <path d="M300 270 L400 360 L330 352 L318 316Z M1000 250 L1120 350 L1040 342 L1020 300Z M760 290 L880 370 L800 362 L778 330Z" className={s.fFg} fillOpacity=".12" />
        <path d="M300 270 L268 306 L284 300 L296 314 L306 298 L322 308Z M1000 250 L968 292 L986 286 L998 302 L1010 284 L1030 294Z M760 290 L736 318 L750 314 L760 326 L770 312 L784 320Z" className={s.fBg} fillOpacity=".92" />

        {/* clouds */}
        <g transform="translate(120 100)"><g className={`${s.cloud} ${s.driftA}`} filter="url(#h-soft)">
          <ellipse cx="70" cy="58" rx="86" ry="14" className={s.fShade} fillOpacity=".7" />
          <circle cx="40" cy="40" r="26" /><circle cx="78" cy="26" r="34" /><circle cx="118" cy="42" r="26" /><circle cx="90" cy="46" r="26" />
        </g></g>
        <g transform="translate(640 50)"><g className={`${s.cloud} ${s.driftB}`} filter="url(#h-soft)">
          <ellipse cx="60" cy="50" rx="74" ry="12" className={s.fShade} fillOpacity=".7" />
          <circle cx="36" cy="36" r="22" /><circle cx="68" cy="24" r="28" /><circle cx="100" cy="38" r="22" />
        </g></g>
        <g transform="translate(880 250)"><g className={`${s.cloud} ${s.driftC}`} filter="url(#h-soft)">
          <circle cx="30" cy="30" r="18" /><circle cx="58" cy="22" r="24" /><circle cx="88" cy="32" r="17" />
        </g></g>

        {/* mid ridge */}
        <path d="M0 480 C120 430 220 400 330 440 C440 480 520 420 640 410 C780 398 860 470 980 450 C1100 430 1180 400 1300 430 C1370 446 1410 440 1440 430 V720 H0Z" fill="url(#h-m2)" />
        <g className={s.pinesMid}>{HERO_PINES_MID.map(([x, y, k], i) => <use key={i} href="#h-pine" transform={`translate(${x} ${y}) scale(${k})`} />)}</g>

        {/* mist */}
        <rect className={s.mistA} x="-200" y="410" width="1840" height="150" fill="url(#h-mist)" />
        <rect className={s.mistB} x="-200" y="500" width="1840" height="140" fill="url(#h-mist)" />

        {/* near hill */}
        <path d="M0 600 C180 540 340 560 520 580 C720 600 900 540 1100 560 C1260 576 1370 560 1440 548 V720 H0Z" fill="url(#h-near)" />
        <g className={s.pinesNear}>{HERO_PINES_NEAR.map(([x, y, k], i) => <use key={i} href="#h-pine" transform={`translate(${x} ${y}) scale(${k})`} />)}</g>

        {/* birds */}
        <g className={s.flockA}>
          <g className={s.flap}><use href="#h-bird" transform="translate(320 170)" /></g>
          <g className={`${s.flap} ${s.flapB}`}><use href="#h-bird" transform="translate(380 140) scale(.8)" /></g>
          <g className={`${s.flap} ${s.flapC}`}><use href="#h-bird" transform="translate(430 188) scale(.65)" /></g>
        </g>
        <g className={s.flockB}><g className={s.flap}><use href="#h-bird" transform="translate(760 120) scale(.6)" /></g></g>
      </svg>

      <Leaf className={`${s.floatIcon} ${s.fi1}`} size={26} />
      <Flower2 className={`${s.floatIcon} ${s.fi2}`} size={30} />
      <Feather className={`${s.floatIcon} ${s.fi3}`} size={22} />
      <Sparkles className={`${s.floatIcon} ${s.fi4}`} size={20} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Footer: lake, forest, animals and a meditating monk                  */
/* ------------------------------------------------------------------ */
const LAKE = "M200 400 C300 350 520 340 720 345 C920 340 1140 350 1240 400 C1300 440 1200 500 960 510 C800 520 640 520 480 510 C260 500 150 450 200 400Z";

export function MeditationScene() {
  return (
    <section className={s.footScene} aria-label="Peaceful lake with animals">
      <div className={s.breath}>
        <span className={s.breathOrb}><Wind size={18} aria-hidden="true" /></span>
        <span className={s.breathText}>
          <span className={s.breathIn}>Breathe in…</span>
          <span className={s.breathOut}>Breathe out…</span>
        </span>
      </div>
      <a href="#resource-library" className={s.toTop}><ArrowUp size={16} aria-hidden="true" /> Back to resources</a>

      <svg className={s.svg} viewBox="0 0 1440 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="f-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className={s.stBg} />
            <stop offset=".5" className={s.stCloud} />
            <stop offset="1" className={s.stAccentSoft} />
          </linearGradient>
          <linearGradient id="f-m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className={s.stHaze2} /><stop offset="1" className={s.stHaze3} /></linearGradient>
          <linearGradient id="f-land1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className={s.stMeadow} /><stop offset="1" className={s.stMeadowDeep} /></linearGradient>
          <linearGradient id="f-land2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className={s.stMeadowDeep} /><stop offset="1" className={s.stSecondary} /></linearGradient>
          <linearGradient id="f-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className={s.stCloud} /><stop offset=".35" className={s.stWater} /><stop offset="1" className={s.stWaterDeep} /></linearGradient>
          <linearGradient id="f-bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" className={s.stBark} /><stop offset=".6" className={s.stBarkLight} /><stop offset="1" className={s.stBark} /></linearGradient>
          <linearGradient id="f-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className={s.stRock} /><stop offset="1" className={s.stRockDark} /></linearGradient>
          <linearGradient id="f-robe" x1="0" y1="0" x2="1" y2="1"><stop offset="0" className={s.stSaffronLight} /><stop offset="1" className={s.stSaffron} /></linearGradient>
          <linearGradient id="f-deer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className={s.stFawnDark} /><stop offset=".55" className={s.stFawn} /><stop offset="1" className={s.stFawnLight} /></linearGradient>
          <linearGradient id="f-rabbit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className={s.stFur} /><stop offset="1" className={s.stFurDark} /></linearGradient>
          <linearGradient id="f-swan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className={s.stBg} /><stop offset="1" className={s.stCloudShade} /></linearGradient>
          <linearGradient id="f-petal" x1="0" y1="1" x2="0" y2="0"><stop offset="0" className={s.stBg} /><stop offset="1" className={s.stPetal} /></linearGradient>
          <radialGradient id="f-aura"><stop offset="0" className={s.stSun} stopOpacity=".55" /><stop offset=".6" className={s.stSun} stopOpacity=".18" /><stop offset="1" className={s.stSun} stopOpacity="0" /></radialGradient>
          <radialGradient id="f-glow"><stop offset="0" className={s.stSun} stopOpacity=".9" /><stop offset="1" className={s.stSun} stopOpacity="0" /></radialGradient>
          <filter id="f-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4" /></filter>
          <filter id="f-soft2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2" /></filter>
          <clipPath id="f-lake"><path d={LAKE} /></clipPath>
          <g id="f-pine">
            <rect x="-3" y="-6" width="6" height="10" className={s.fTrunk} />
            <path d="M0 -92 L-22 -42 H22Z M0 -72 L-30 -18 H30Z M0 -50 L-38 -2 H38Z" className={s.pineBody} />
            <path d="M0 -92 L22 -42 H0Z M0 -72 L30 -18 H0Z M0 -50 L38 -2 H0Z" className={s.pineShade} />
          </g>
          <g id="f-tuft" className={s.tuftShape}>
            <path d="M0 0 C-2 -20 -8 -34 -14 -44" /><path d="M0 0 C0 -22 2 -38 4 -52" /><path d="M0 0 C3 -18 10 -30 18 -40" /><path d="M0 0 C-4 -12 -12 -20 -22 -26" />
          </g>
        </defs>

        <rect width="1440" height="560" fill="url(#f-sky)" />
        <circle cx="720" cy="250" r="300" fill="url(#f-glow)" opacity=".5" />
        <path d="M0 250 L120 190 L220 230 L340 160 L460 230 L580 190 L700 245 L820 175 L960 235 L1100 170 L1220 230 L1340 190 L1440 225 V420 H0Z" fill="url(#f-m)" />
        <path d="M340 160 L300 208 L322 200 L338 218 L352 196 L376 206Z M820 175 L784 216 L804 210 L820 226 L834 208 L856 216Z M1100 170 L1064 212 L1084 206 L1100 222 L1114 204 L1138 212Z" className={s.fBg} fillOpacity=".9" />
        <g className={s.treelineFar}>{FOOT_TREELINE.map(([x, y, k], i) => <use key={i} href="#f-pine" transform={`translate(${x} ${y}) scale(${k})`} />)}</g>
        <path d="M0 320 C240 290 480 330 720 320 C960 310 1200 290 1440 320 V560 H0Z" fill="url(#f-land1)" />

        {/* lake */}
        <path d={LAKE} fill="url(#f-water)" />
        <g clipPath="url(#f-lake)">
          <g filter="url(#f-soft)" opacity=".28" transform="translate(0 770) scale(1 -1)">
            <path d="M0 250 L120 190 L220 230 L340 160 L460 230 L580 190 L700 245 L820 175 L960 235 L1100 170 L1220 230 L1340 190 L1440 225 V420 H0Z" fill="url(#f-m)" />
          </g>
          <g className={s.shimmer}>
            {[[560, 372, 60], [700, 384, 90], [860, 372, 70], [1000, 392, 50], [620, 420, 80], [920, 430, 90], [780, 450, 60]].map(([x, y, w], i) => (
              <ellipse key={i} cx={x} cy={y} rx={w} ry="2.2" className={`${s.glint} ${i % 2 ? s.glintB : ""}`} />
            ))}
          </g>
          <g className={s.koi}><g className={s.patrolA}><g transform="translate(560 470)">
            <path d="M0 0 C10 -8 26 -8 38 0 C26 8 10 8 0 0Z" className={s.fKoi} /><path className={`${s.fKoi} ${s.tail}`} d="M0 0 L-12 -7 L-8 0 L-12 7Z" /><circle cx="30" cy="-2" r="1.4" className={s.fFg} />
          </g></g></g>
          <g className={s.koi}><g className={s.patrolB}><g transform="translate(860 392) scale(.8)">
            <path d="M0 0 C10 -8 26 -8 38 0 C26 8 10 8 0 0Z" className={s.fKoi} /><path className={`${s.fKoi} ${s.tail}`} d="M0 0 L-12 -7 L-8 0 L-12 7Z" /><circle cx="30" cy="-2" r="1.4" className={s.fFg} />
          </g></g></g>
        </g>
        <path d={LAKE} className={s.shoreLine} />

        {/* ancient tree + owl */}
        <path d="M150 440 C152 380 148 330 156 270 C158 240 150 215 140 190 L160 200 C170 230 176 250 178 280 C184 330 188 390 192 440Z" fill="url(#f-bark)" />
        <path d="M176 262 C200 244 230 230 262 222 L262 232 C232 240 204 254 180 276Z M156 284 C130 266 100 252 76 232 L84 224 C108 240 134 254 158 268Z" fill="url(#f-bark)" />
        <g className={s.canopy} filter="url(#f-soft2)">
          {CANOPY_DARK.map(([x, y, r], i) => <circle key={`d${i}`} cx={x} cy={y} r={r} className={s.fSecondary} />)}
          {CANOPY_MID.map(([x, y, r], i) => <circle key={`m${i}`} cx={x} cy={y} r={r} className={s.fPrimary} />)}
          {CANOPY_LIGHT.map(([x, y, r], i) => <circle key={`l${i}`} cx={x} cy={y} r={r} className={s.fAccent} fillOpacity=".6" />)}
        </g>
        {[[120, 230], [200, 250], [260, 240]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="5" ry="2.6" className={`${s.fallLeaf} ${i === 1 ? s.fallLeafB : i === 2 ? s.fallLeafC : ""}`} />)}

        <g className={s.owl} transform="translate(232 224)">
          <g className={s.owlBody}>
            <ellipse cy="-20" rx="14" ry="20" className={s.fFawnDark} />
            <ellipse cy="-16" rx="9" ry="13" className={s.fFawnLight} />
            <path d="M-12 -38 L-9 -48 L-3 -41Z M12 -38 L9 -48 L3 -41Z" className={s.fFawnDark} />
            <path d="M-14 -22 C-20 -14 -18 -4 -12 0 C-12 -10 -12 -16 -10 -22Z M14 -22 C20 -14 18 -4 12 0 C12 -10 12 -16 10 -22Z" className={s.fFg} fillOpacity=".35" />
            <circle cx="-6" cy="-30" r="6" className={s.fBg} /><circle cx="6" cy="-30" r="6" className={s.fBg} />
            <g className={s.blink}><circle cx="-6" cy="-30" r="3.4" className={s.fAccent} /><circle cx="6" cy="-30" r="3.4" className={s.fAccent} /><circle cx="-6" cy="-30" r="1.6" className={s.fFg} /><circle cx="6" cy="-30" r="1.6" className={s.fFg} /></g>
            <path d="M0 -27 L-3 -22 H3Z" className={s.fAccent} />
          </g>
          <path d="M-6 0 v4 M0 0 v4 M6 0 v4" className={s.strokeBark} />
        </g>

        {/* rock + meditating monk */}
        <g transform="translate(790 482)">
          <ellipse className={s.ripple} cx="0" cy="4" rx="130" ry="12" />
          <ellipse className={`${s.ripple} ${s.rippleB}`} cx="0" cy="4" rx="130" ry="12" />
          <ellipse cx="0" cy="12" rx="96" ry="9" className={s.fFg} fillOpacity=".12" />
          <path d="M-90 0 C-84 -30 -50 -46 0 -46 C50 -46 86 -30 90 0 C60 8 -60 8 -90 0Z" fill="url(#f-rock)" />
          <path d="M-40 -42 C-10 -50 40 -48 66 -34 C30 -40 -20 -38 -40 -42Z" className={s.fBg} fillOpacity=".25" />
          <circle cx="0" cy="-110" r="130" fill="url(#f-aura)" className={s.aura} />
          <g className={s.monk}>
            <path d="M-58 -46 C-50 -62 -20 -66 0 -64 C20 -66 50 -62 58 -46 C30 -36 -30 -36 -58 -46Z" fill="url(#f-robe)" />
            <path d="M-26 -60 C-28 -92 -20 -116 0 -118 C20 -116 28 -92 26 -60Z" fill="url(#f-robe)" />
            <path d="M-10 -116 C-2 -96 8 -84 22 -76 L26 -60 C14 -76 2 -90 -10 -116Z" className={s.fFg} fillOpacity=".14" />
            <path d="M-24 -104 C-38 -84 -34 -66 -14 -60 L-8 -66 C-24 -72 -24 -86 -16 -100Z M24 -104 C38 -84 34 -66 14 -60 L8 -66 C24 -72 24 -86 16 -100Z" fill="url(#f-robe)" />
            <path d="M-26 -58 C-14 -50 14 -50 26 -58" className={s.strokeRobe} />
            <ellipse cx="0" cy="-56" rx="11" ry="6" className={s.fSkin} />
            <rect x="-5" y="-122" width="10" height="9" className={s.fSkin} />
            <circle cx="0" cy="-133" r="15" className={s.fSkin} />
            <path d="M-15 -134 C-15 -152 15 -152 15 -134 C10 -142 -10 -142 -15 -134Z" className={s.fFg} />
            <circle cx="0" cy="-152" r="6" className={s.fFg} />
            <path d="M-8 -132 q3 3 6 0 M2 -132 q3 3 6 0" className={s.strokeFg} />
          </g>
        </g>

        {/* swans */}
        <g className={s.patrolC}><g transform="translate(560 420)">
          <ellipse cx="0" cy="8" rx="46" ry="4" className={s.rippleFlat} />
          <path d="M-36 0 C-30 -14 14 -18 36 -8 C44 -4 40 6 28 8 C6 12 -26 10 -36 0Z" fill="url(#f-swan)" />
          <path d="M-36 0 C-46 -6 -50 -10 -48 -14 C-40 -10 -34 -8 -30 -6Z" fill="url(#f-swan)" />
          <path d="M-20 -6 C-8 -18 14 -16 22 -8 C10 -10 -6 -6 -20 -6Z" className={s.fShade} fillOpacity=".7" />
          <path d="M28 -8 C40 -20 36 -36 42 -46" className={s.swanNeck} />
          <circle cx="44" cy="-50" r="5" className={s.fBg} /><path d="M48 -50 L58 -47 L48 -45Z" className={s.fAccent} /><circle cx="45" cy="-51" r="1" className={s.fFg} />
        </g></g>
        <g className={s.patrolD}><g transform="translate(1010 446) scale(.75)">
          <ellipse cx="0" cy="8" rx="46" ry="4" className={s.rippleFlat} />
          <path d="M-36 0 C-30 -14 14 -18 36 -8 C44 -4 40 6 28 8 C6 12 -26 10 -36 0Z" fill="url(#f-swan)" />
          <path d="M-36 0 C-46 -6 -50 -10 -48 -14 C-40 -10 -34 -8 -30 -6Z" fill="url(#f-swan)" />
          <path d="M28 -8 C40 -20 36 -36 42 -46" className={s.swanNeck} />
          <circle cx="44" cy="-50" r="5" className={s.fBg} /><path d="M48 -50 L58 -47 L48 -45Z" className={s.fAccent} />
        </g></g>

        {/* lotus */}
        {[[1010, 486, 1], [600, 498, 0.8]].map(([x, y, k], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
            <ellipse cx="-30" cy="6" rx="30" ry="6" className={s.fPrimary} /><ellipse cx="0" cy="0" rx="38" ry="8" className={s.fSecondary} /><ellipse cx="0" cy="-2" rx="30" ry="5" className={s.fPrimary} fillOpacity=".7" />
            <g className={s.bloom}>
              {[-60, -36, -12, 12, 36, 60].map((a) => <path key={a} d="M0 -2 C-10 -14 -8 -32 0 -42 C8 -32 10 -14 0 -2Z" transform={`rotate(${a} 0 -2)`} fill="url(#f-petal)" className={s.petal} />)}
              <path d="M0 -2 C-7 -12 -6 -26 0 -34 C6 -26 7 -12 0 -2Z" fill="url(#f-petal)" className={s.petal} />
              <circle cx="0" cy="-8" r="3" className={s.fSun} />
            </g>
          </g>
        ))}

        {/* foreground land */}
        <path d="M0 470 C200 440 360 470 560 500 C760 524 1000 524 1200 496 C1320 478 1400 470 1440 464 V560 H0Z" fill="url(#f-land2)" />

        {/* deer */}
        <g transform="translate(290 486) scale(.95)"><g className={s.deer}>
          <path d="M18 -48 L28 -48 L27 -6 L31 0 L20 0 L22 -8Z M104 -50 L113 -48 L113 -6 L118 0 L106 0 L106 -8Z" className={s.fFawnDark} />
          <path d="M-2 -72 C6 -94 48 -102 90 -94 C122 -90 136 -74 132 -58 C128 -44 112 -40 96 -42 C66 -38 30 -40 12 -44 C-4 -50 -8 -62 -2 -72Z" fill="url(#f-deer)" />
          <path d="M20 -44 C50 -38 90 -40 118 -46 C100 -36 50 -34 20 -44Z" className={s.fBg} fillOpacity=".35" />
          <path d="M6 -52 L20 -50 L20 -6 L24 0 L10 0 L12 -8 L8 -30Z M96 -50 L110 -48 L108 -6 L112 0 L98 0 L99 -8Z" className={s.fFawn} />
          <path d="M-2 -72 L-12 -84 L-4 -66Z" className={s.fBg} />
          {[[30, -78], [50, -84], [72, -84], [90, -78], [44, -66], [66, -70], [84, -66], [26, -62]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.4" className={s.fBg} fillOpacity=".55" />)}
          <g className={s.deerHead}>
            <path d="M104 -94 C124 -104 142 -84 150 -60 C156 -44 164 -34 170 -26 L156 -22 C146 -34 138 -46 132 -58 C124 -72 114 -76 104 -72Z" fill="url(#f-deer)" />
            <path d="M152 -36 C164 -42 182 -32 196 -22 C200 -18 198 -12 190 -12 C176 -12 160 -16 152 -26Z" fill="url(#f-deer)" />
            <path d="M154 -42 C146 -52 142 -58 146 -62 C154 -58 160 -50 160 -42Z" className={s.fFawnDark} />
            <path d="M156 -40 C150 -62 154 -78 148 -96 M152 -64 L140 -72 M150 -80 L158 -92 M148 -96 L142 -108" className={s.antler} />
            <circle cx="196" cy="-16" r="3.2" className={s.fFg} /><circle cx="170" cy="-28" r="1.8" className={s.fFg} />
          </g>
        </g></g>

        {/* rabbit */}
        <g transform="translate(1290 502)"><g className={s.rabbit}>
          <ellipse cx="0" cy="-14" rx="22" ry="14" fill="url(#f-rabbit)" />
          <ellipse cx="8" cy="-12" rx="14" ry="12" className={s.fFurDark} fillOpacity=".5" />
          <circle cx="-22" cy="-26" r="10" fill="url(#f-rabbit)" />
          <g className={s.ears}>
            <ellipse cx="-24" cy="-46" rx="4" ry="14" transform="rotate(-10 -24 -46)" fill="url(#f-rabbit)" />
            <ellipse cx="-17" cy="-45" rx="4" ry="14" transform="rotate(8 -17 -45)" fill="url(#f-rabbit)" />
            <ellipse cx="-24" cy="-46" rx="1.8" ry="9" transform="rotate(-10 -24 -46)" className={s.fAccent} fillOpacity=".5" />
          </g>
          <circle cx="-26" cy="-28" r="1.6" className={s.fFg} /><circle cx="-31" cy="-24" r="1.4" className={s.fFg} />
          <circle cx="24" cy="-16" r="6" className={s.fBg} />
          <path d="M-14 -4 v4 M-6 -2 v2" className={s.strokeFg} />
        </g></g>

        {/* reeds, tufts, wildflowers */}
        {REEDS.map(([x, y, k], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${k})`}><g className={`${s.reed} ${i % 2 ? s.reedB : ""}`}>
            <path d="M0 0 C2 -40 -2 -80 4 -110" className={s.reedStem} /><rect x="1" y="-100" width="7" height="22" rx="3.5" className={s.fTrunk} />
          </g></g>
        ))}
        {TUFTS.map(([x, y, k], i) => (
          <g key={i} className={`${s.tuft} ${i % 2 ? s.tuftB : ""}`}><use href="#f-tuft" transform={`translate(${x} ${y}) scale(${k})`} /></g>
        ))}
        {WILDFLOWERS.map(([x, y], i) => (
          <g key={i} className={s.tuft}><path d={`M${x} ${y} v-26`} className={s.reedStem} /><circle cx={x} cy={y - 28} r="5" className={i % 2 ? s.fBg : s.fAccent} /><circle cx={x} cy={y - 28} r="1.8" className={i % 2 ? s.fAccent : s.fBg} /></g>
        ))}

        {/* butterflies + fireflies */}
        <g className={s.flutterA}><g transform="translate(470 330)"><g className={s.wings}><ellipse cx="-6" cy="0" rx="7" ry="5" className={s.fAccent} /><ellipse cx="6" cy="0" rx="7" ry="5" className={s.fAccent} /></g></g></g>
        <g className={s.flutterB}><g transform="translate(980 340)"><g className={`${s.wings} ${s.wingsB}`}><ellipse cx="-6" cy="0" rx="7" ry="5" className={s.fPrimary} /><ellipse cx="6" cy="0" rx="7" ry="5" className={s.fPrimary} /></g></g></g>
        <g className={s.flutterC}><g transform="translate(1180 380) scale(.8)"><g className={s.wings}><ellipse cx="-6" cy="0" rx="7" ry="5" className={s.fSun} /><ellipse cx="6" cy="0" rx="7" ry="5" className={s.fSun} /></g></g></g>
        {[[380, 250], [540, 190], [930, 210], [1240, 260], [700, 280], [120, 330]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="5" fill="url(#f-glow)" className={`${s.spark} ${i % 3 === 1 ? s.sparkB : i % 3 === 2 ? s.sparkC : ""}`} />
        ))}
      </svg>
    </section>
  );
}