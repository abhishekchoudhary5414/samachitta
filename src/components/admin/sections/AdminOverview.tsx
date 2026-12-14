import type { CSSProperties } from "react";
import {
  BookOpen,
  DollarSign,
  GraduationCap,
  Layers,
  Receipt,
  UserCheck,
  Users,
} from "lucide-react";
import { formatUsd } from "@/lib/payment";
import type { AdminCourseRow } from "./AdminCourses";
import styles from "./AdminOverview.module.css";

interface Slice {
  label: string;
  count: number;
  pct: number;
}

const TONE_COUNT = 6;
const formatNumber = (n: number) => n.toLocaleString("en-US");
const tone = (i: number) => styles[`tone${i % TONE_COUNT}`];

/** Groups rows by a label and returns slices sorted by size. */
function toSlices(labels: string[]): Slice[] {
  const counts = new Map<string, number>();
  labels.forEach((label) => counts.set(label, (counts.get(label) ?? 0) + 1));
  const total = labels.length;
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count, pct: (count / total) * 100 }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/** Faint decorative rings used behind cards and in empty states. */
function RingArt({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 80 80"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="40" cy="40" r="38" strokeDasharray="2 5" />
      <circle cx="40" cy="40" r="28" />
      <circle cx="40" cy="40" r="18" />
      <circle cx="40" cy="40" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}

function EmptyChart() {
  return (
    <div className={styles.empty}>
      <RingArt className={styles.emptyArt} />
      <p>No course data yet.</p>
    </div>
  );
}

/** Donut drawn with SVG circles; pathLength=100 lets dash values be percentages. */
function DonutChart({ slices, total }: { slices: Slice[]; total: number }) {
  const gap = slices.length > 1 ? 1.2 : 0;
  let cursor = 0;

  return (
    <div className={styles.donut}>
      <svg
        className={styles.donutSvg}
        viewBox="0 0 120 120"
        fill="none"
        role="img"
        aria-label={`Courses by level: ${slices
          .map((s) => `${s.label} ${s.count}`)
          .join(", ")}`}
      >
        <circle className={styles.donutTrack} cx="60" cy="60" r="48" />
        {slices.map((slice, i) => {
          const length = Math.max(slice.pct - gap, 0.5);
          const start = cursor + gap / 2;
          cursor += slice.pct;
          return (
            <circle
              key={slice.label}
              className={`${styles.segment} ${tone(i)}`}
              cx="60"
              cy="60"
              r="48"
              pathLength={100}
              strokeDasharray={`${length} ${100 - length}`}
              strokeDashoffset={-start}
            >
              <title>{`${slice.label}: ${slice.count} (${Math.round(slice.pct)}%)`}</title>
            </circle>
          );
        })}
      </svg>
      <div className={styles.donutCenter}>
        <strong>{formatNumber(total)}</strong>
        <span>{total === 1 ? "course" : "courses"}</span>
      </div>
    </div>
  );
}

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
  const categories = toSlices(courses.map((c) => c.categoryName));
  const levels = toSlices(courses.map((c) => c.level));
  const maxCategory = Math.max(1, ...categories.map((c) => c.count));

  const statCards = [
    { label: "Total customers", value: formatNumber(stats.totalCustomers), icon: Users },
    { label: "Total courses", value: formatNumber(stats.totalCourses), icon: BookOpen },
    {
      label: "Total revenue (USD)",
      value: formatUsd(stats.totalRevenueCents),
      icon: DollarSign,
      featured: true,
    },
    {
      label: "Total enrollments",
      value: formatNumber(stats.totalEnrollments),
      icon: GraduationCap,
    },
  ];

  const averages = [
    {
      label: "Revenue per enrollment",
      icon: Receipt,
      value:
        stats.totalEnrollments > 0
          ? formatUsd(Math.round(stats.totalRevenueCents / stats.totalEnrollments))
          : "—",
    },
    {
      label: "Enrollments per course",
      icon: Layers,
      value:
        stats.totalCourses > 0
          ? (stats.totalEnrollments / stats.totalCourses).toFixed(1)
          : "—",
    },
    {
      label: "Enrollments per customer",
      icon: UserCheck,
      value:
        stats.totalCustomers > 0
          ? (stats.totalEnrollments / stats.totalCustomers).toFixed(1)
          : "—",
    },
  ];

  return (
    <div className={styles.wrap}>
      <section aria-labelledby="overview-metrics">
        <h2 id="overview-metrics" className={styles.srOnly}>
          Key metrics
        </h2>
        <dl className={styles.statsGrid}>
          {statCards.map(({ label, value, icon: Icon, featured }) => (
            <div
              key={label}
              className={`${styles.statCard} ${featured ? styles.featured : ""}`}
            >
              <span className={styles.statIcon}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <div className={styles.statBody}>
                <dt className={styles.statLabel}>{label}</dt>
                <dd className={styles.statValue}>{value}</dd>
              </div>
              <RingArt className={styles.statArt} />
            </div>
          ))}
        </dl>
      </section>

      <div className={styles.chartsGrid}>
        <section className={styles.chartCard} aria-labelledby="overview-categories">
          <div className={styles.cardHead}>
            <h2 id="overview-categories" className={styles.cardTitle}>
              Courses by category
            </h2>
            {categories.length > 0 && (
              <p className={styles.cardMeta}>
                {categories.length} {categories.length === 1 ? "category" : "categories"}
              </p>
            )}
          </div>

          {categories.length === 0 ? (
            <EmptyChart />
          ) : (
            <ul className={styles.barList}>
              {categories.map((cat, i) => (
                <li key={cat.label} className={styles.barRow}>
                  <div className={styles.barLabelRow}>
                    <span className={styles.barName}>{cat.label}</span>
                    <span className={styles.barValue}>
                      <strong>{formatNumber(cat.count)}</strong>
                      <span className={styles.barPct}>{Math.round(cat.pct)}%</span>
                    </span>
                  </div>
                  <div className={styles.barTrack} aria-hidden="true">
                    <div
                      className={styles.barFill}
                      style={
                        {
                          "--value": Math.round((cat.count / maxCategory) * 100),
                          "--i": i,
                        } as CSSProperties
                      }
                    />
                  </div>
                </li>
              ))}
            </ul>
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
              <DonutChart slices={levels} total={courses.length} />
              <ul className={styles.legend}>
                {levels.map((lvl, i) => (
                  <li key={lvl.label} className={`${styles.legendItem} ${tone(i)}`}>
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

      <section className={styles.chartCard} aria-labelledby="overview-averages">
        <div className={styles.cardHead}>
          <h2 id="overview-averages" className={styles.cardTitle}>
            Averages at a glance
          </h2>
          <p className={styles.cardMeta}>Calculated from the totals above</p>
        </div>
        <dl className={styles.insights}>
          {averages.map(({ label, value, icon: Icon }) => (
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
  );
}