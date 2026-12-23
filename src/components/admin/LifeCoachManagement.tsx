"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Flower2,
  Globe2,
  Leaf,
  Plus,
  Search,
  SlidersHorizontal,
  Sprout,
  UserCheck,
  Users,
  UserX,
  Wind,
  X,
  type LucideIcon,
} from "lucide-react";
import CoachAssignmentManagement from "./CoachAssignmentManagement";
import CoachProfile from "./LifeCoach/CoachProfile";
import {
  Avatar,
  ErrorNotice,
  STATUS_FILTERS,
  Toast,
  isWorkingToday,
  useCoachData,
  type StatusFilter,
} from "./LifeCoach/coach-shared";
import { CoachFormDrawer } from "./LifeCoachCreation";
import Image from "next/image";
import { getCountryOptions, getTimezoneOptions } from "@/lib/country-timezone";
import styles from "./LifeCoachManagement.module.css";

const MAX_TAGS = 3;
const TOP_TAGS = 6;

/** One breathing cycle = 10s. Keep in sync with the `breathe` keyframes in the CSS. */
const BREATH_STEPS = [
  { label: "Breathe in", ms: 4000 },
  { label: "Hold gently", ms: 2000 },
  { label: "Breathe out", ms: 4000 },
] as const;

/* ------------------------------ Scene data ------------------------------ */

const LEAF_X = [90, 310, 560, 790, 1030];
const BIRD_Y = [62, 104, 38];
const SPARKS: Array<[number, number]> = [[830, 270], [880, 215], [1075, 250], [770, 318], [1130, 190], [700, 240]];
const WAVES: Array<[number, number]> = [[70, 336], [290, 352], [520, 342], [690, 366], [1090, 346], [420, 374]];
const LAKE_LOTUSES: Array<[number, number, number]> = [[640, 352, 1], [770, 374, 0.8], [1110, 366, 1.1], [210, 356, 0.9], [420, 378, 1]];
const PINES: Array<[number, number, number]> = [[1122, 304, 1], [1168, 310, 0.75], [68, 306, 0.9], [112, 311, 0.65], [600, 299, 0.55]];

const REEDS: Array<[number, number, number]> = [[340, 204, 64], [356, 208, 52], [588, 203, 58], [604, 207, 70]];
const BAMBOO: Array<[number, number]> = [[978, 150], [1004, 172], [1032, 138]];
const GRASS = [70, 230, 300, 650, 830, 910, 1150];
const POND_LOTUSES: Array<[number, number, number]> = [[418, 192, 1], [500, 199, 0.8], [540, 189, 0.7]];
const GROUND_SPARKS: Array<[number, number]> = [[250, 120], [620, 96], [880, 140], [1100, 108]];

/* ------------------------------ Scene parts ------------------------------ */

function Lotus({ className }: { className?: string }) {
  return (
    <g className={className}>
      <ellipse className={styles.petalBack} cx="0" cy="-10" rx="5" ry="12" transform="rotate(-62)" />
      <ellipse className={styles.petalBack} cx="0" cy="-10" rx="5" ry="12" transform="rotate(62)" />
      <ellipse className={styles.petalMid} cx="0" cy="-11" rx="5" ry="13" transform="rotate(-32)" />
      <ellipse className={styles.petalMid} cx="0" cy="-11" rx="5" ry="13" transform="rotate(32)" />
      <ellipse className={styles.petalFront} cx="0" cy="-12" rx="5.5" ry="14" />
      <circle className={styles.lotusCore} cx="0" cy="-3" r="3" />
    </g>
  );
}

function FloatingLotus({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse className={styles.pad} cx="0" cy="3" rx="24" ry="6" />
      <Lotus className={styles.bloom} />
    </g>
  );
}

function CloudShape() {
  return (
    <>
      <ellipse className={styles.cloudShade} cx="0" cy="12" rx="48" ry="11" />
      <rect className={styles.cloudBody} x="-46" y="0" width="92" height="14" rx="7" />
      <circle className={styles.cloudBody} cx="-20" cy="2" r="15" />
      <circle className={styles.cloudBody} cx="4" cy="-8" r="20" />
      <circle className={styles.cloudBody} cx="26" cy="3" r="13" />
    </>
  );
}

function Pine() {
  return (
    <g className={styles.sway}>
      <rect className={styles.trunk} x="-4" y="-24" width="8" height="24" />
      <path className={styles.pineDark} d="M-30 -18 L0 -72 L30 -18Z" />
      <path className={styles.pine} d="M-25 -46 L0 -98 L25 -46Z" />
      <path className={styles.pineDark} d="M-19 -74 L0 -122 L19 -74Z" />
    </g>
  );
}

function Butterfly() {
  return (
    <>
      <ellipse className={styles.wing} cx="-5" cy="-2" rx="5" ry="8" />
      <ellipse className={styles.wing} cx="5" cy="-2" rx="5" ry="8" />
      <line className={styles.butterflyBody} x1="0" y1="-8" x2="0" y2="6" />
    </>
  );
}

/** Hero backdrop: sun, clouds, mountains, lake, a meditating figure on a rock, lotus, birds and falling leaves. */
function HeroScene() {
  return (
    <svg
      className={styles.heroScene}
      viewBox="0 0 1200 400"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="lcm-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.lakeTop} />
          <stop offset="1" className={styles.lakeBottom} />
        </linearGradient>
        <radialGradient id="lcm-sun-glow">
          <stop offset="0" className={styles.glowCore} />
          <stop offset="1" className={styles.glowEdge} />
        </radialGradient>
      </defs>

      <g transform="translate(1010 95)">
        <circle className={styles.sunHalo} r="92" fill="url(#lcm-sun-glow)" />
        <g className={styles.sunRays}>
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="0" y1="-46" x2="0" y2="-60" transform={`rotate(${i * 30})`} />
          ))}
        </g>
        <circle className={styles.sun} r="32" />
      </g>

      <g className={styles.cloudA}>
        <g transform="translate(170 64)"><CloudShape /></g>
      </g>
      <g className={styles.cloudB}>
        <g transform="translate(560 40) scale(0.8)"><CloudShape /></g>
      </g>
      <g className={styles.cloudC}>
        <g transform="translate(820 150) scale(0.6)"><CloudShape /></g>
      </g>

      <path
        className={styles.mountainFar}
        d="M0 270 L110 190 L190 240 L310 140 L430 250 L540 200 L640 265 L770 175 L890 255 L1010 215 L1120 255 L1200 230 V400 H0Z"
      />
      <path className={styles.snow} d="M285 160 L310 140 L335 162 L320 156 L310 166 L298 156Z" />
      <path className={styles.snow} d="M748 191 L770 175 L792 193 L780 188 L770 197 L758 188Z" />
      <path
        className={styles.mountainMid}
        d="M0 300 Q120 232 260 282 T520 272 T780 286 T1040 262 T1200 288 V400 H0Z"
      />

      <g>
        {PINES.map(([x, y, scale]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
            <Pine />
          </g>
        ))}
      </g>

      <rect y="310" width="1200" height="90" fill="url(#lcm-lake)" />
      <path className={styles.shore} d="M0 310 H1200" />

      <g className={styles.reflection}>
        <ellipse cx="1010" cy="326" rx="42" ry="3" />
        <ellipse cx="1010" cy="341" rx="30" ry="3" />
        <ellipse cx="1010" cy="356" rx="18" ry="3" />
      </g>

      <g className={styles.waves}>
        {WAVES.map(([x, y]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <path className={styles.wave} d="M0 0 q14 -6 28 0 t28 0 t28 0" />
          </g>
        ))}
      </g>

      <g transform="translate(960 352)">
        <ellipse className={styles.ripple} cx="0" cy="4" rx="100" ry="12" />
        <ellipse className={`${styles.ripple} ${styles.rippleLate}`} cx="0" cy="4" rx="100" ry="12" />
        <path className={styles.rockDark} d="M-88 0 Q-60 16 0 16 Q64 16 90 0 Q60 -8 0 -8 Q-60 -8 -88 0Z" />
        <path className={styles.rock} d="M-84 0 Q-72 -26 -32 -30 Q2 -36 36 -30 Q76 -24 86 0 Q40 8 0 8 Q-44 8 -84 0Z" />
        <ellipse className={styles.moss} cx="-8" cy="-30" rx="34" ry="5" />
      </g>

      <g transform="translate(960 324)">
        <g transform="translate(0 -54)">
          <circle className={styles.halo} r="44" />
          <circle className={styles.aura} r="52" />
          <circle className={`${styles.aura} ${styles.auraTwo}`} r="70" />
          <circle className={`${styles.aura} ${styles.auraThree}`} r="90" />
        </g>
        <g className={styles.figure}>
          <ellipse className={styles.robeDark} cx="0" cy="-6" rx="44" ry="11" />
          <path className={styles.robe} d="M-24 -8 Q-28 -52 0 -60 Q28 -52 24 -8Z" />
          <path className={styles.sash} d="M-18 -46 L16 -14" />
          <path className={styles.robeDark} d="M-20 -50 Q-36 -30 -27 -12 L-14 -14 Q-20 -30 -12 -46Z" />
          <path className={styles.robeDark} d="M20 -50 Q36 -30 27 -12 L14 -14 Q20 -30 12 -46Z" />
          <circle className={styles.skin} cx="-24" cy="-10" r="4" />
          <circle className={styles.skin} cx="24" cy="-10" r="4" />
          <circle className={styles.skin} cx="0" cy="-72" r="13" />
          <path className={styles.hair} d="M-13 -74 Q0 -92 13 -74 Q0 -82 -13 -74Z" />
          <circle className={styles.hair} cx="0" cy="-88" r="5" />
          <path className={styles.face} d="M-7 -72 q3 3 6 0 M1 -72 q3 3 6 0 M-3 -65 q3 2 6 0" />
          <circle className={styles.dot} cx="0" cy="-77" r="1.6" />
        </g>
      </g>

      <g className={styles.lotusRow}>
        {LAKE_LOTUSES.map(([x, y, scale]) => (
          <FloatingLotus key={x} x={x} y={y} scale={scale} />
        ))}
      </g>

      <g className={styles.birds}>
        {BIRD_Y.map((y) => (
          <g key={y} transform={`translate(0 ${y})`}>
            <g className={styles.bird}>
              <path className={styles.wings} d="M-9 0 Q-4 -8 0 0 Q4 -8 9 0" />
            </g>
          </g>
        ))}
      </g>

      <g className={styles.leaves}>
        {LEAF_X.map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path className={styles.leaf} d="M0 0 Q7 -5 12 2 Q6 8 0 0Z" />
          </g>
        ))}
      </g>

      <g className={styles.sparks}>
        {SPARKS.map(([x, y]) => (
          <circle key={x} className={styles.spark} cx={x} cy={y} r="2.2" />
        ))}
      </g>
    </svg>
  );
}

/** Page-bottom backdrop: layered hills, pond with lotus, reeds, a stone cairn, bamboo and butterflies. */
function GroundScene() {
  return (
    <svg
      className={styles.groundScene}
      viewBox="0 0 1200 220"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="lcm-pond" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.lakeTop} />
          <stop offset="1" className={styles.lakeBottom} />
        </linearGradient>
      </defs>

      <path className={styles.hillBack} d="M0 120 Q200 62 420 112 T800 102 T1200 92 V220 H0Z" />
      <path className={styles.hillMid} d="M0 152 Q250 104 520 148 T1000 132 T1200 142 V220 H0Z" />

      <g transform="translate(150 188)">
        <g className={styles.sway}>
          <path className={styles.trunk} d="M-7 0 L-4 -60 L4 -60 L7 0Z" />
          <circle className={styles.canopy} cx="0" cy="-88" r="38" />
          <circle className={styles.canopy} cx="-32" cy="-66" r="26" />
          <circle className={styles.canopy} cx="32" cy="-68" r="27" />
          <circle className={styles.canopyLight} cx="-8" cy="-98" r="22" />
          <circle className={styles.canopyLight} cx="22" cy="-72" r="14" />
        </g>
      </g>

      <path className={styles.hillFront} d="M0 188 Q300 154 600 184 T1200 172 V220 H0Z" />

      <ellipse cx="470" cy="197" rx="150" ry="20" fill="url(#lcm-pond)" />
      <ellipse className={styles.pondShine} cx="430" cy="191" rx="60" ry="5" />
      <ellipse className={styles.pondRipple} cx="470" cy="197" rx="120" ry="13" />
      <ellipse className={`${styles.pondRipple} ${styles.rippleLate}`} cx="470" cy="197" rx="120" ry="13" />

      <g className={styles.lotusRow}>
        {POND_LOTUSES.map(([x, y, scale]) => (
          <FloatingLotus key={x} x={x} y={y} scale={scale} />
        ))}
      </g>

      {REEDS.map(([x, y, h]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className={styles.reed}>
            <line className={styles.reedStem} x1="0" y1="0" x2="0" y2={-h} />
            <ellipse className={styles.cattail} cx="0" cy={-h - 2} rx="3.2" ry="10" />
          </g>
        </g>
      ))}

      <g transform="translate(740 212)">
        <ellipse className={styles.stoneDark} cx="0" cy="3" rx="40" ry="9" />
        <ellipse className={styles.stone} cx="0" cy="-4" rx="34" ry="12" />
        <ellipse className={styles.stoneAlt} cx="0" cy="-18" rx="26" ry="10" />
        <g className={styles.cairnTop}>
          <ellipse className={styles.stone} cx="0" cy="-30" rx="19" ry="8" />
          <ellipse className={styles.stoneAlt} cx="0" cy="-40" rx="11" ry="6" />
          <ellipse className={styles.stoneShine} cx="-4" cy="-42" rx="5" ry="2" />
        </g>
      </g>

      {BAMBOO.map(([x, h]) => (
        <g key={x} transform={`translate(${x} 222)`}>
          <g className={styles.bamboo}>
            <line className={styles.stalk} x1="0" y1="0" x2="0" y2={-h} />
            {[0.3, 0.55, 0.8].map((p) => (
              <rect key={p} className={styles.node} x="-5" y={-h * p} width="10" height="3" rx="1.5" />
            ))}
            <ellipse className={styles.bambooLeaf} cx="13" cy={-h + 6} rx="14" ry="4" transform={`rotate(-28 13 ${-h + 6})`} />
            <ellipse className={styles.bambooLeaf} cx="-13" cy={-h + 16} rx="14" ry="4" transform={`rotate(28 -13 ${-h + 16})`} />
          </g>
        </g>
      ))}

      {GRASS.map((x) => (
        <g key={x} transform={`translate(${x} 219)`}>
          <g className={styles.grass}>
            <path className={styles.blade} d="M0 0 Q-6 -18 -13 -30 M0 0 Q0 -24 3 -38 M0 0 Q7 -16 15 -28" />
          </g>
        </g>
      ))}

      <g className={styles.butterflies}>
        <g transform="translate(520 130)"><g className={styles.butterfly}><Butterfly /></g></g>
        <g transform="translate(800 110)"><g className={styles.butterfly}><Butterfly /></g></g>
      </g>

      <g className={styles.sparks}>
        {GROUND_SPARKS.map(([x, y]) => (
          <circle key={x} className={styles.spark} cx={x} cy={y} r="2.2" />
        ))}
      </g>
    </svg>
  );
}

/* ------------------------------ Small UI ------------------------------ */

/** Counts up to `value` (instantly when the user prefers reduced motion). */
function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduce ? 0 : 800;
    const begin = performance.now();
    const start = from.current;
    let raf = 0;

    const tick = (now: number) => {
      const t = duration === 0 ? 1 : Math.min(Math.max((now - begin) / duration, 0), 1);
      const next = Math.round(start + (value - start) * (1 - Math.pow(1 - t, 3)));
      from.current = next;
      setShown(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <>{shown}</>;
}

function MeditationLoader({ label }: { label: string }) {
  return (
    <div className={styles.loader} role="status">
      <svg className={styles.loaderArt} viewBox="0 0 160 120" aria-hidden="true" focusable="false">
        <circle className={styles.loaderRing} cx="80" cy="82" r="22" />
        <circle className={`${styles.loaderRing} ${styles.loaderRingTwo}`} cx="80" cy="82" r="22" />
        <circle className={`${styles.loaderRing} ${styles.loaderRingThree}`} cx="80" cy="82" r="22" />
        <g transform="translate(80 84) scale(1.7)">
          <Lotus className={styles.loaderLotus} />
        </g>
      </svg>
      <p>{label}</p>
    </div>
  );
}

/* -------------------------------- Page -------------------------------- */

export default function LifeCoachManagement() {
  const { coaches, courses, assignments, analytics, loading, error, setError, reload } = useCoachData();

  const [showAdd, setShowAdd] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedCoachId, setSelectedCoachId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [tag, setTag] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [country, setCountry] = useState("");
  const [timezone, setTimezone] = useState("");

  const [breathing, setBreathing] = useState(false);
  const [breathStep, setBreathStep] = useState(0);

  useEffect(() => {
    if (!breathing) return;
    const timer = setTimeout(() => setBreathStep((step) => (step + 1) % BREATH_STEPS.length), BREATH_STEPS[breathStep].ms);
    return () => clearTimeout(timer);
  }, [breathing, breathStep]);

  const toggleBreathing = () => {
    setBreathStep(0);
    setBreathing((current) => !current);
  };

  const countryOptions = useMemo(() => getCountryOptions(), []);
  const timezoneOptions = useMemo(() => (country ? getTimezoneOptions(country) : []), [country]);

  const activeByCoach = useMemo(() => {
    const counts = new Map<string, number>();
    assignments.forEach((a) => {
      if (a.assignmentStatus === "ACTIVE") counts.set(a.coach.id, (counts.get(a.coach.id) ?? 0) + 1);
    });
    return counts;
  }, [assignments]);

  const statusCounts = useMemo<Record<StatusFilter, number>>(
    () => ({
      ALL: coaches.length,
      ACTIVE: coaches.filter((coach) => coach.status === "ACTIVE").length,
      INACTIVE: coaches.filter((coach) => coach.status === "INACTIVE").length,
    }),
    [coaches]
  );

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    coaches.forEach((coach) => coach.specializations.forEach((item) => counts.set(item, (counts.get(item) ?? 0) + 1)));
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_TAGS)
      .map(([item]) => item);
  }, [coaches]);

  const filteredCoaches = useMemo(() => {
    const query = search.trim().toLowerCase();
    return coaches.filter(
      (coach) =>
        (status === "ALL" || coach.status === status) &&
        (!tag || coach.specializations.includes(tag)) &&
        (!country || coach.user.countryCode === country) &&
        (!timezone || coach.user.timezone === timezone) &&
        (!query ||
          coach.user.name.toLowerCase().includes(query) ||
          coach.user.email.toLowerCase().includes(query) ||
          coach.designation.toLowerCase().includes(query))
    );
  }, [coaches, search, status, tag, country, timezone]);

  const locationFilters = (country ? 1 : 0) + (timezone ? 1 : 0);
  const hasFilters = Boolean(search || tag || locationFilters || status !== "ALL");

  const resetFilters = () => {
    setSearch("");
    setStatus("ALL");
    setTag("");
    setCountry("");
    setTimezone("");
  };

  const closeAdd = useCallback(() => setShowAdd(false), []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  const handleSaved = (message: string) => {
    setShowAdd(false);
    setNotice(message);
    void reload();
  };

  const stats: Array<{ icon: LucideIcon; label: string; value: number; hint?: string; tone: "leaf" | "sun" | "water" }> = [
    { icon: Users, label: "Life coaches", value: analytics.totalCoaches, hint: `${analytics.activeCoaches} active`, tone: "leaf" },
    { icon: UserCheck, label: "Students with a coach", value: analytics.totalAssignedStudents, tone: "water" },
    { icon: UserX, label: "Waiting for a coach", value: analytics.studentsWithoutCoach, tone: "sun" },
    { icon: ClipboardList, label: "Active assignments", value: analytics.totalActiveAssignments, tone: "leaf" },
    { icon: CheckCircle2, label: "Completed", value: analytics.completedAssignments, tone: "water" },
  ];

  if (selectedCoachId) {
    return <CoachProfile coachId={selectedCoachId} onBack={() => setSelectedCoachId(null)} />;
  }

  return (
    <section className={styles.page} aria-labelledby="life-coach-mgmt-heading">
      <div className={styles.ambient} aria-hidden="true">
        <Leaf size={38} className={styles.driftA} />
        <Flower2 size={46} className={styles.driftB} />
        <Sprout size={34} className={styles.driftC} />
        <Wind size={40} className={styles.driftD} />
        <Leaf size={30} className={styles.driftE} />
      </div>

      <header className={styles.hero} data-breathing={breathing}>
        <HeroScene />

        <div className={styles.heroContent}>
          <span className={styles.eyebrow}>
            <Flower2 size={14} aria-hidden="true" />
            Mentor circle
          </span>
          <h2 id="life-coach-mgmt-heading" className={styles.heading}>
            Life Coaches
          </h2>
          <p className={styles.subheading}>Match every student with the mentor who will guide their practice.</p>

          <div className={styles.heroActions}>
            <button type="button" className={styles.primaryBtn} onClick={() => setShowAdd(true)}>
              <Plus size={16} aria-hidden="true" />
              <span>Add Life Coach</span>
            </button>
            <button type="button" className={styles.glassBtn} aria-pressed={breathing} onClick={toggleBreathing}>
              <Wind size={16} aria-hidden="true" />
              <span>{breathing ? "Stop breathing guide" : "Breathe with me"}</span>
            </button>
          </div>
        </div>

        {breathing && (
          <div className={styles.breathChip} aria-hidden="true">
            <span className={styles.breathDot} />
            <strong>{BREATH_STEPS[breathStep].label}</strong>
          </div>
        )}
      </header>

      <div className={styles.stats}>
        {stats.map(({ icon: Icon, label, value, hint, tone }) => (
          <div key={label} className={styles.stat}>
            <span className={styles.statIcon} data-tone={tone}>
              <Icon size={18} aria-hidden="true" />
            </span>
            <div>
              <strong className={styles.statValue}>
                <CountUp value={value} />
              </strong>
              <span className={styles.statLabel}>{label}</span>
              {hint && <span className={styles.statHint}>{hint}</span>}
            </div>
          </div>
        ))}
      </div>

      {error && !showAdd && <ErrorNotice message={error} onClose={() => setError(null)} />}

      {loading ? (
        <MeditationLoader label="Gathering your mentor circle..." />
      ) : (
        <>
          <div className={styles.toolbar}>
            <div className={styles.searchWrap}>
              <Search size={16} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search by name, email or designation"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`${styles.input} ${styles.searchInput}`}
                aria-label="Search coaches"
              />
              {search && (
                <button type="button" className={styles.clearBtn} aria-label="Clear search" onClick={() => setSearch("")}>
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className={styles.tabs} role="group" aria-label="Filter by status">
              {STATUS_FILTERS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  className={styles.tab}
                  data-active={status === id}
                  aria-pressed={status === id}
                  onClick={() => setStatus(id)}
                >
                  {label}
                  <span className={styles.tabCount}>{statusCounts[id]}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              className={styles.iconBtn}
              data-active={showFilters}
              aria-pressed={showFilters}
              aria-label="Toggle location filters"
              onClick={() => setShowFilters((current) => !current)}
            >
              <SlidersHorizontal size={18} aria-hidden="true" />
              {locationFilters > 0 && <span className={styles.filterDot}>{locationFilters}</span>}
            </button>
          </div>

          {showFilters && (
            <div className={styles.filterRow}>
              <select
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  setTimezone("");
                }}
                className={styles.input}
                aria-label="Filter coaches by country"
              >
                <option value="">All countries</option>
                {countryOptions.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.flag} {option.name}
                  </option>
                ))}
              </select>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className={styles.input}
                aria-label="Filter coaches by time zone"
                disabled={!country}
              >
                <option value="">All time zones</option>
                {timezoneOptions.map((zone) => (
                  <option key={zone.value} value={zone.value}>
                    {zone.label} ({zone.value})
                  </option>
                ))}
              </select>
            </div>
          )}

          {topTags.length > 0 && (
            <div className={styles.tagFilters} role="group" aria-label="Filter by specialization">
              {topTags.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={styles.tagChip}
                  data-active={tag === item}
                  aria-pressed={tag === item}
                  onClick={() => setTag((current) => (current === item ? "" : item))}
                >
                  <Leaf size={13} aria-hidden="true" />
                  {item}
                </button>
              ))}
            </div>
          )}

          <div className={styles.resultsBar} aria-live="polite">
            <span>
              Showing {filteredCoaches.length} of {coaches.length} coaches
            </span>
            {hasFilters && (
              <button type="button" className={styles.linkBtn} onClick={resetFilters}>
                Clear filters
              </button>
            )}
          </div>

          {filteredCoaches.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon}>
                <Flower2 size={30} aria-hidden="true" />
              </span>
              <h3>{coaches.length === 0 ? "Your mentor circle is empty" : "No coaches match these filters"}</h3>
              <p>
                {coaches.length === 0
                  ? "Add your first life coach so students can be matched with a mentor."
                  : "Try a different search or clear the filters to see everyone."}
              </p>
              {coaches.length === 0 ? (
                <button type="button" className={styles.primaryBtn} onClick={() => setShowAdd(true)}>
                  <Plus size={16} aria-hidden="true" />
                  <span>Add Life Coach</span>
                </button>
              ) : (
                <button type="button" className={styles.glassBtn} onClick={resetFilters}>
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <ul className={styles.grid}>
              {filteredCoaches.map((coach) => {
                const tags = coach.specializations.slice(0, MAX_TAGS);
                const hiddenTags = coach.specializations.length - tags.length;

                return (
                  <li key={coach.id}>
                    <article className={styles.card} data-status={coach.status}>
                      <Flower2 size={110} className={styles.cardBloom} aria-hidden="true" />

                      <div className={styles.cardTop}>
                        <span className={styles.avatarWrap}>
                          {coach.profileImage ? (
                            <Image
                              src={coach.profileImage}
                              alt={coach.user.name}
                              width={56}
                              height={56}
                              unoptimized
                              className={styles.coachPhoto}
                            />
                          ) : (
                            <Avatar name={coach.user.name} size="lg" />
                          )}
                        </span>
                        <span className={styles.statusBadge} data-status={coach.status}>
                          {coach.status === "ACTIVE" ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <div>
                        <h3 className={styles.cardName}>
                          <button type="button" className={styles.cardLink} onClick={() => setSelectedCoachId(coach.id)}>
                            {coach.user.name}
                          </button>
                        </h3>
                        <p className={styles.cardRole}>{coach.designation}</p>
                      </div>

                      {coach.shortBio && <p className={styles.cardBio}>{coach.shortBio}</p>}

                      {tags.length > 0 && (
                        <div className={styles.tagRow}>
                          {tags.map((item) => (
                            <span key={item} className={styles.tag}>
                              {item}
                            </span>
                          ))}
                          {hiddenTags > 0 && <span className={styles.tagMore}>+{hiddenTags}</span>}
                        </div>
                      )}

                      <ul className={styles.cardMeta}>
                        <li>
                          <Award size={15} aria-hidden="true" />
                          <span>{coach.experienceYears} yrs</span>
                        </li>
                        <li>
                          <Users size={15} aria-hidden="true" />
                          <span>{activeByCoach.get(coach.id) ?? 0} students</span>
                        </li>
                        <li>
                          <BookOpen size={15} aria-hidden="true" />
                          <span>{coach.courses.length} courses</span>
                        </li>
                      </ul>

                      <div className={styles.cardFoot}>
                        <span className={styles.cardZone}>
                          <Globe2 size={14} aria-hidden="true" />
                          <span>{coach.user.timezone}</span>
                        </span>
                        {isWorkingToday(coach) && (
                          <span className={styles.todayBadge}>
                            <CalendarCheck size={14} aria-hidden="true" />
                            Works today
                          </span>
                        )}
                      </div>

                      <span className={styles.cardCta} aria-hidden="true">
                        View profile &amp; schedule
                        <ArrowUpRight size={16} />
                      </span>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <CoachAssignmentManagement />

      {showAdd && <CoachFormDrawer courses={courses} onClose={closeAdd} onSaved={handleSaved} />}
      {notice && <Toast message={notice} onClose={dismissNotice} />}

      <GroundScene />
    </section>
  );
}