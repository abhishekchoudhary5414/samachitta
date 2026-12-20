"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  BookOpen,
  DollarSign,
  Flower2,
  GraduationCap,
  Layers,
  PenLine,
  Percent,
  Receipt,
  Tag,
  TrendingUp,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { formatUsd } from "@/lib/payment";
import type { AdminCourseRow } from "./AdminCourses";
import styles from "./AdminOverview.module.css";

type Scope = "ALL" | "PUBLISHED" | "DRAFT";

interface Slice {
  label: string;
  count: number;
  pct: number;
}

const TONE_COUNT = 6;
const tone = (i: number) => styles[`tone${i % TONE_COUNT}`];

const hasDiscount = (c: AdminCourseRow) => !!c.discountPriceUsd && c.discountPriceUsd < c.priceUsd;
const effectivePrice = (c: AdminCourseRow) => (hasDiscount(c) ? (c.discountPriceUsd as number) : c.priceUsd);
const percentOff = (c: AdminCourseRow) =>
  c.priceUsd > 0 ? Math.round((1 - effectivePrice(c) / c.priceUsd) * 100) : 0;

const SCOPES: { value: Scope; label: string; Icon: LucideIcon }[] = [
  { value: "ALL", label: "All", Icon: Layers },
  { value: "PUBLISHED", label: "Published", Icon: BadgeCheck },
  { value: "DRAFT", label: "Drafts", Icon: PenLine },
];

const PRICE_BUCKETS = [
  { label: "Free", test: (p: number) => p <= 0 },
  { label: "$1–50", test: (p: number) => p > 0 && p <= 50 },
  { label: "$51–100", test: (p: number) => p > 50 && p <= 100 },
  { label: "$101–200", test: (p: number) => p > 100 && p <= 200 },
  { label: "$201–500", test: (p: number) => p > 200 && p <= 500 },
  { label: "$500+", test: (p: number) => p > 500 },
];

const RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const BIRDS = [0, 1, 2];
const PETAL_ANGLES = [-55, -28, 0, 28, 55];
const PETAL_PATH = "M0 0 C-12 -16 -12 -40 0 -56 C12 -40 12 -16 0 0Z";
const BIRD_PATH = "M0 0 Q8 -9 16 0 Q24 -9 32 0";
const MOUNTAIN_FAR = "M0 250 L180 150 L300 210 L470 110 L620 220 L780 140 L940 230 L1080 130 L1200 230 V360 H0Z";
const MOUNTAIN_NEAR = "M0 290 L220 200 L380 260 L560 190 L760 270 L960 200 L1200 270 V360 H0Z";

const COLUMN_W = 360;
const COLUMN_H = 190;
const COLUMN_BASE = 34;
const COLUMN_TOP = 24;

/** Groups rows by a label and returns slices sorted by size. */
function toSlices(labels: string[]): Slice[] {
  const counts = new Map<string, number>();
  labels.forEach((label) => counts.set(label, (counts.get(label) ?? 0) + 1));
  const total = labels.length;
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count, pct: (count / total) * 100 }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

function RingArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true" focusable="false">
      <circle cx="40" cy="40" r="38" strokeDasharray="2 5" />
      <circle cx="40" cy="40" r="28" />
      <circle cx="40" cy="40" r="18" />
      <circle cx="40" cy="40" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}

function EmptyChart({ text = "No course data yet." }: { text?: string }) {
  return (
    <div className={styles.empty}>
      <RingArt className={styles.emptyArt} />
      <p>{text}</p>
    </div>
  );
}

function StatCard({
  label,
  target,
  format,
  Icon,
  featured,
}: {
  label: string;
  target: number;
  format: (n: number) => string;
  Icon: LucideIcon;
  featured?: boolean;
}) {
  const value = useCountUp(target);
  return (
    <div className={`${styles.statCard} ${featured ? styles.featured : ""}`}>
      <span className={styles.statIcon}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <div className={styles.statBody}>
        <dt className={styles.statLabel}>{label}</dt>
        <dd className={styles.statValue}>{format(value)}</dd>
      </div>
      <RingArt className={styles.statArt} />
    </div>
  );
}

/** Horizontal bar drawn in SVG so no inline styles are needed. */
function Bar({ segments }: { segments: { width: number; start?: number; className: string }[] }) {
  return (
    <svg className={styles.barSvg} viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect width="100" height="6" rx="3" className={styles.barBg} />
      {segments.map(({ width, start = 0, className }) => (
        <rect key={className} x={start} width={Math.max(width, 0)} height="6" rx="3" className={className} />
      ))}
    </svg>
  );
}

function Donut({
  arcs,
  total,
  unit,
  label,
  active,
  onActive,
}: {
  arcs: { key: string; pct: number; className: string; title: string }[];
  total: string;
  unit: string;
  label: string;
  active: number | null;
  onActive: (index: number | null) => void;
}) {
  const gap = arcs.length > 1 ? 1.2 : 0;
  let cursor = 0;
  return (
    <div className={styles.donut}>
      <svg className={styles.donutSvg} viewBox="0 0 120 120" fill="none" role="img" aria-label={label}>
        <circle className={styles.donutTrack} cx="60" cy="60" r="48" />
        {arcs.map((arc, i) => {
          const length = Math.max(arc.pct - gap, 0.5);
          const start = cursor + gap / 2;
          cursor += arc.pct;
          const state = active === null ? "" : active === i ? styles.segmentActive : styles.segmentDim;
          return (
            <circle
              key={arc.key}
              className={`${styles.segment} ${arc.className} ${state}`}
              cx="60"
              cy="60"
              r="48"
              pathLength={100}
              strokeDasharray={`${length} ${100 - length}`}
              strokeDashoffset={-start}
              onMouseEnter={() => onActive(i)}
              onMouseLeave={() => onActive(null)}
            >
              <title>{arc.title}</title>
            </circle>
          );
        })}
      </svg>
      <div className={styles.donutCenter}>
        <strong>{total}</strong>
        <span>{unit}</span>
      </div>
    </div>
  );
}

function SkyScene() {
  return (
    <svg className={styles.fill} viewBox="0 0 1200 360" preserveAspectRatio="xMidYMin slice" focusable="false">
      <path d={MOUNTAIN_FAR} className={styles.mountainFar} />
      <path d={MOUNTAIN_NEAR} className={styles.mountainNear} />
      <g transform="translate(1000 120)">
        <g className={styles.rays}>
          {RAY_ANGLES.map((angle) => (
            <line key={angle} x1="0" y1="-64" x2="0" y2="-88" transform={`rotate(${angle})`} className={styles.ray} />
          ))}
        </g>
        <circle r="68" className={styles.sunGlow} />
        <circle r="44" className={styles.sun} />
      </g>
      <g className={styles.cloudSlow}>
        <ellipse cx="300" cy="90" rx="72" ry="20" className={styles.cloud} />
        <ellipse cx="350" cy="78" rx="46" ry="20" className={styles.cloud} />
        <ellipse cx="258" cy="98" rx="40" ry="14" className={styles.cloudShade} />
      </g>
      <g className={styles.cloudFast}>
        <ellipse cx="700" cy="60" rx="58" ry="17" className={styles.cloud} />
        <ellipse cx="736" cy="48" rx="36" ry="17" className={styles.cloud} />
      </g>
      {BIRDS.map((i) => (
        <path
          key={i}
          d={BIRD_PATH}
          transform={`translate(${520 + i * 54} ${130 + (i % 2) * 24})`}
          className={`${styles.bird} ${styles[`birdDelay${i}`]}`}
        />
      ))}
      <circle cx="140" cy="60" r="3" className={styles.sparkle} />
      <circle cx="860" cy="170" r="3" className={styles.sparkleLate} />
    </svg>
  );
}

function GroundScene() {
  return (
    <>
      <svg className={styles.fill} viewBox="0 0 1200 200" preserveAspectRatio="none" focusable="false">
        <path className={styles.hillBack} d="M0 100 C200 40 380 50 560 100 C740 150 900 50 1060 70 C1130 80 1170 70 1200 60 V200 H0Z" />
        <path className={styles.hillFront} d="M0 146 C160 112 340 120 520 148 C700 176 880 112 1060 132 C1130 140 1170 134 1200 128 V200 H0Z" />
        <path className={styles.water} d="M0 178 C220 168 420 190 620 178 C820 166 1000 188 1200 176 V200 H0Z" />
        <path className={styles.wave} d="M0 186 C150 180 300 192 450 186 S750 180 900 186 S1100 190 1200 184" />
      </svg>
      <svg className={styles.fill} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax meet" focusable="false">
        <g transform="translate(110 0)">
          <rect x="-6" y="118" width="12" height="82" rx="4" className={styles.trunk} />
          <g className={styles.sway}>
            <circle cx="0" cy="98" r="40" className={styles.canopyDark} />
            <circle cx="-22" cy="120" r="28" className={styles.canopyLight} />
            <circle cx="24" cy="120" r="26" className={styles.canopyLight} />
          </g>
        </g>
        <g transform="translate(1090 20)">
          <rect x="-5" y="108" width="10" height="72" rx="4" className={styles.trunk} />
          <g className={styles.swayReverse}>
            <circle cx="0" cy="90" r="34" className={styles.canopyLight} />
            <circle cx="-18" cy="110" r="24" className={styles.canopyDark} />
          </g>
        </g>
        <g transform="translate(900 210)">
          <ellipse cx="0" cy="0" rx="34" ry="11" className={styles.rock} />
          <ellipse cx="0" cy="-14" rx="24" ry="9" className={styles.rockDark} />
          <ellipse cx="0" cy="-26" rx="14" ry="7" className={styles.rock} />
        </g>
        <ellipse cx="320" cy="208" rx="28" ry="10" className={styles.rock} />
        <g transform="translate(600 198)">
          <ellipse cx="0" cy="6" rx="170" ry="13" className={styles.pond} />
          <circle cx="-110" cy="5" r="13" className={styles.pad} />
          <circle cx="116" cy="7" r="11" className={styles.pad} />
          <g className={styles.lotus}>
            {PETAL_ANGLES.map((angle) => (
              <path
                key={angle}
                d={PETAL_PATH}
                transform={`rotate(${angle})`}
                className={angle === 0 ? styles.petalCenter : styles.petal}
              />
            ))}
          </g>
        </g>
        <circle cx="440" cy="140" r="3" className={styles.firefly} />
        <circle cx="780" cy="120" r="3" className={styles.fireflyLate} />
      </svg>
    </>
  );
}

const formatNumber = (n: number) => n.toLocaleString("en-US");

export default function AdminOverview({
  stats,
  courses = [],
}: {
  stats: {
    totalCustomers: number;
    totalCourses: number;
    totalRevenueCents: number;
    totalEnrollments: number;
  };
  courses?: AdminCourseRow[];
}) {
  const [scope, setScope] = useState<Scope>("ALL");
  const [activeLevel, setActiveLevel] = useState<number | null>(null);
  const [activeGauge, setActiveGauge] = useState<number | null>(null);

  const publishedCount = useMemo(() => courses.filter((c) => c.isPublished).length, [courses]);
  const draftCount = courses.length - publishedCount;
  const scopeCounts: Record<Scope, number> = { ALL: courses.length, PUBLISHED: publishedCount, DRAFT: draftCount };

  const scoped = useMemo(
    () =>
      courses.filter((c) => (scope === "ALL" ? true : scope === "PUBLISHED" ? c.isPublished : !c.isPublished)),
    [courses, scope]
  );

  const categoryRows = useMemo(() => {
    const map = new Map<string, { published: number; draft: number }>();
    scoped.forEach((c) => {
      const entry = map.get(c.categoryName) ?? { published: 0, draft: 0 };
      if (c.isPublished) entry.published += 1;
      else entry.draft += 1;
      map.set(c.categoryName, entry);
    });
    return [...map.entries()]
      .map(([label, v]) => ({ label, ...v, total: v.published + v.draft }))
      .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
  }, [scoped]);

  const levels = useMemo(() => toSlices(scoped.map((c) => c.level)), [scoped]);

  const buckets = useMemo(
    () => PRICE_BUCKETS.map((b) => ({ label: b.label, count: scoped.filter((c) => b.test(effectivePrice(c))).length })),
    [scoped]
  );

  const topPriced = useMemo(
    () => [...scoped].sort((a, b) => effectivePrice(b) - effectivePrice(a)).slice(0, 5),
    [scoped]
  );

  const pricing = useMemo(() => {
    const discounted = scoped.filter(hasDiscount);
    const avgPrice = scoped.length ? scoped.reduce((s, c) => s + effectivePrice(c), 0) / scoped.length : 0;
    const avgOff = discounted.length ? discounted.reduce((s, c) => s + percentOff(c), 0) / discounted.length : 0;
    return { discounted: discounted.length, avgPrice, avgOff };
  }, [scoped]);

  const noData = scoped.length === 0;

  const maxCategory = Math.max(1, ...categoryRows.map((r) => r.total));
  const maxBucket = Math.max(1, ...buckets.map((b) => b.count));
  const maxTop = Math.max(1, topPriced[0] ? effectivePrice(topPriced[0]) : 0);
  const livePct = courses.length ? (publishedCount / courses.length) * 100 : 0;

  const changeScope = (value: Scope) => setScope(value);

  const averages = [
    {
      label: "Revenue per enrollment",
      Icon: Receipt,
      value: stats.totalEnrollments > 0 ? formatUsd(Math.round(stats.totalRevenueCents / stats.totalEnrollments)) : "—",
    },
    {
      label: "Enrollments per course",
      Icon: Layers,
      value: stats.totalCourses > 0 ? (stats.totalEnrollments / stats.totalCourses).toFixed(1) : "—",
    },
    {
      label: "Enrollments per customer",
      Icon: UserCheck,
      value: stats.totalCustomers > 0 ? (stats.totalEnrollments / stats.totalCustomers).toFixed(1) : "—",
    },
  ];

  const pricingFacts = [
    { label: "Average price", Icon: TrendingUp, value: scoped.length ? formatUsd(Math.round(pricing.avgPrice)) : "—" },
    { label: "Courses on discount", Icon: Tag, value: formatNumber(pricing.discounted) },
    { label: "Average discount", Icon: Percent, value: pricing.discounted ? `${Math.round(pricing.avgOff)}%` : "—" },
  ];

  return (
    <section className={styles.panel}>
      <div className={styles.sky} aria-hidden="true">
        <SkyScene />
      </div>

      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.headerText}>
            <span className={styles.eyebrow}>
              <Flower2 size={16} aria-hidden="true" />
              Your Mindful Dashboard
            </span>
            <p className={styles.subtitle}>
              A calm view of your students, courses and earnings. Choose what the charts show below.
            </p>
          </div>
          <div className={styles.segmented} role="group" aria-label="Show courses">
            {SCOPES.map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={scope === value}
                onClick={() => changeScope(value)}
                className={`${styles.segBtn} ${scope === value ? styles.segActive : ""}`}
              >
                <Icon size={15} aria-hidden="true" />
                {label}
                <span className={styles.segCount}>{scopeCounts[value]}</span>
              </button>
            ))}
          </div>
        </header>

        <section aria-labelledby="overview-metrics">
          <h2 id="overview-metrics" className={styles.srOnly}>
            Key metrics
          </h2>
          <dl className={styles.statsGrid}>
            <StatCard label="Total customers" target={stats.totalCustomers} format={formatNumber} Icon={Users} />
            <StatCard label="Total courses" target={stats.totalCourses} format={formatNumber} Icon={BookOpen} />
            <StatCard label="Total revenue (USD)" target={stats.totalRevenueCents} format={formatUsd} Icon={DollarSign} featured />
            <StatCard label="Total enrollments" target={stats.totalEnrollments} format={formatNumber} Icon={GraduationCap} />
          </dl>
        </section>

        <div className={styles.chartsGrid}>
          <section className={styles.chartCard} aria-labelledby="overview-categories">
            <div className={styles.cardHead}>
              <h2 id="overview-categories" className={styles.cardTitle}>
                Courses by category
              </h2>
              <p className={styles.cardMeta}>Course distribution by category</p>
            </div>
            {noData ? (
              <EmptyChart />
            ) : (
              <>
                <ul className={styles.barList}>
                  {categoryRows.map((row) => (
                    <li key={row.label}>
                      <div className={styles.barRow}>
                        <span className={styles.barLabelRow}>
                          <span className={styles.barName}>{row.label}</span>
                          <span className={styles.barValue}>
                            <strong>{formatNumber(row.total)}</strong>
                            <span className={styles.barPct}>
                              {row.published} live · {row.draft} draft
                            </span>
                          </span>
                        </span>
                        <Bar
                          segments={[
                            { width: (row.published / maxCategory) * 100, className: styles.barPub },
                            {
                              width: (row.draft / maxCategory) * 100,
                              start: (row.published / maxCategory) * 100,
                              className: styles.barDraft,
                            },
                          ]}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
                <p className={styles.keyRow}>
                  <span className={styles.key}>
                    <span className={styles.dotPub} /> Published
                  </span>
                  <span className={styles.key}>
                    <span className={styles.dotDraft} /> Draft
                  </span>
                </p>
              </>
            )}
          </section>

          <section className={styles.chartCard} aria-labelledby="overview-levels">
            <div className={styles.cardHead}>
              <h2 id="overview-levels" className={styles.cardTitle}>
                Courses by level
              </h2>
            </div>
            {levels.length === 0 ? (
              <EmptyChart />
            ) : (
              <div className={styles.donutLayout}>
                <Donut
                  arcs={levels.map((l, i) => ({
                    key: l.label,
                    pct: l.pct,
                    className: tone(i),
                    title: `${l.label}: ${l.count} (${Math.round(l.pct)}%)`,
                  }))}
                  total={formatNumber(scoped.length)}
                  unit={scoped.length === 1 ? "course" : "courses"}
                  label={`Courses by level: ${levels.map((l) => `${l.label} ${l.count}`).join(", ")}`}
                  active={activeLevel}
                  onActive={setActiveLevel}
                />
                <ul className={styles.legend}>
                  {levels.map((lvl, i) => (
                    <li
                      key={lvl.label}
                      tabIndex={0}
                      onMouseEnter={() => setActiveLevel(i)}
                      onMouseLeave={() => setActiveLevel(null)}
                      onFocus={() => setActiveLevel(i)}
                      onBlur={() => setActiveLevel(null)}
                      className={`${styles.legendItem} ${tone(i)} ${activeLevel === i ? styles.legendActive : ""}`}
                    >
                      <span className={styles.swatch} aria-hidden="true" />
                      <span className={styles.legendName}>{lvl.label}</span>
                      <span className={styles.legendCount}>{formatNumber(lvl.count)}</span>
                      <span className={styles.legendPct}>{Math.round(lvl.pct)}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        <div className={styles.chartsGrid}>
          <section className={styles.chartCard} aria-labelledby="overview-prices">
            <div className={styles.cardHead}>
              <h2 id="overview-prices" className={styles.cardTitle}>
                Price distribution
              </h2>
              <p className={styles.cardMeta}>Courses per price range (after discount)</p>
            </div>
            {noData ? (
              <EmptyChart />
            ) : (
              <svg
                className={styles.columnSvg}
                viewBox={`0 0 ${COLUMN_W} ${COLUMN_H}`}
                role="img"
                aria-label={`Price distribution: ${buckets.map((b) => `${b.label} ${b.count}`).join(", ")}`}
              >
                <line x1="0" x2={COLUMN_W} y1={COLUMN_H - COLUMN_BASE} y2={COLUMN_H - COLUMN_BASE} className={styles.axis} />
                {buckets.map((b, i) => {
                  const slot = COLUMN_W / buckets.length;
                  const barW = slot * 0.6;
                  const h = (b.count / maxBucket) * (COLUMN_H - COLUMN_BASE - COLUMN_TOP);
                  const x = i * slot + (slot - barW) / 2;
                  const y = COLUMN_H - COLUMN_BASE - h;
                  return (
                    <g key={b.label} className={styles.columnGroup}>
                      <title>{`${b.label}: ${b.count} ${b.count === 1 ? "course" : "courses"}`}</title>
                      <rect x={x} y={COLUMN_H - COLUMN_BASE - Math.max(h, 2)} width={barW} height={Math.max(h, 2)} rx="6" className={styles.column} />
                      <text x={x + barW / 2} y={y - 6} textAnchor="middle" className={styles.columnValue}>
                        {b.count}
                      </text>
                      <text x={x + barW / 2} y={COLUMN_H - 12} textAnchor="middle" className={styles.columnLabel}>
                        {b.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </section>

          <section className={styles.chartCard} aria-labelledby="overview-live">
            <div className={styles.cardHead}>
              <h2 id="overview-live" className={styles.cardTitle}>
                Publishing health
              </h2>
            </div>
            {courses.length === 0 ? (
              <EmptyChart />
            ) : (
              <div className={styles.donutLayout}>
                <Donut
                  arcs={[
                    { key: "live", pct: livePct, className: styles.toneLive, title: `Published: ${publishedCount}` },
                    { key: "draft", pct: 100 - livePct, className: styles.toneDraft, title: `Drafts: ${draftCount}` },
                  ].filter((a) => a.pct > 0)}
                  total={`${Math.round(livePct)}%`}
                  unit="published"
                  label={`${publishedCount} of ${courses.length} courses are published`}
                  active={activeGauge}
                  onActive={setActiveGauge}
                />
                <ul className={styles.legend}>
                  <li className={`${styles.legendItem} ${styles.toneLive}`}>
                    <span className={styles.swatch} aria-hidden="true" />
                    <span className={styles.legendName}>Published</span>
                    <span className={styles.legendCount}>{publishedCount}</span>
                  </li>
                  <li className={`${styles.legendItem} ${styles.toneDraft}`}>
                    <span className={styles.swatch} aria-hidden="true" />
                    <span className={styles.legendName}>Drafts</span>
                    <span className={styles.legendCount}>{draftCount}</span>
                  </li>
                </ul>
              </div>
            )}
          </section>
        </div>

        <div className={styles.chartsGrid}>
          <section className={styles.chartCard} aria-labelledby="overview-top">
            <div className={styles.cardHead}>
              <h2 id="overview-top" className={styles.cardTitle}>
                Top priced courses
              </h2>
              <p className={styles.cardMeta}>Top {topPriced.length || 5} by current price</p>
            </div>
            {noData ? (
              <EmptyChart />
            ) : (
              <ol className={styles.rankList}>
                {topPriced.map((c, i) => (
                  <li key={c.id} className={styles.rankRow}>
                    <span className={styles.rankIndex}>{i + 1}</span>
                    <div className={styles.rankBody}>
                      <div className={styles.barLabelRow}>
                        <span className={styles.barName}>{c.title}</span>
                        <strong className={styles.rankPrice}>{formatUsd(effectivePrice(c))}</strong>
                      </div>
                      <Bar segments={[{ width: (effectivePrice(c) / maxTop) * 100, className: styles.barPub }]} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className={styles.chartCard} aria-labelledby="overview-averages">
            <div className={styles.cardHead}>
              <h2 id="overview-averages" className={styles.cardTitle}>
                Averages at a glance
              </h2>
              <p className={styles.cardMeta}>From totals and the courses shown</p>
            </div>
            <dl className={styles.insights}>
              {[...averages, ...pricingFacts].map(({ label, value, Icon }) => (
                <div key={label} className={styles.insight}>
                  <span className={styles.insightIcon}>
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <div className={styles.statBody}>
                    <dt className={styles.insightLabel}>{label}</dt>
                    <dd className={styles.insightValue}>{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>

      <div className={styles.ground} aria-hidden="true">
        <GroundScene />
      </div>
    </section>
  );
}