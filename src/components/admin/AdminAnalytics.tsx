"use client";

import React, { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Eye,
  Globe,
  GraduationCap,
  Leaf,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Repeat,
  Search,
  ShoppingBag,
  Smartphone,
  Tablet,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import styles from "./AdminAnalytics.module.css";

/* ------------------------------------------------------------------ */
/* Types & constants                                                   */
/* ------------------------------------------------------------------ */

interface Visitor {
  visitorId: string;
  deviceCategory: string | null;
  browser: string | null;
  totalSessions: number;
  totalPageViews: number;
  totalClicks: number;
  lastVisitAt: string;
}

interface AnalyticsData {
  kpis: {
    totalVisitors: number;
    uniqueVisitors: number;
    activeVisitors: number;
    totalSessions: number;
    totalPageViews: number;
    totalClicks: number;
    returningVisitors: number;
    totalEnrollments: number;
    conversionRate: number;
    totalOrders: number;
    totalRevenueUsd: number;
  };
  trafficOverTime: Array<{ date: string; views: number; clicks: number }>;
  deviceDistribution: Array<{ name: string; value: number }>;
  topPages: Array<{ page: string; views: number }>;
  recentVisitors: Visitor[];
}

type Format = "number" | "percent" | "currency";
type Metric = "both" | "views" | "clicks";
type Slice = { name: string; value: number };

const RANGES = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "90d", label: "90 Days" },
] as const;

const METRICS: Array<{ value: Metric; label: string }> = [
  { value: "both", label: "Both" },
  { value: "views", label: "Views" },
  { value: "clicks", label: "Clicks" },
];

const PAGE_SIZES = [5, 10, 20];

/** Chart palette – only predefined global.css variables. */
const PALETTE = [
  "var(--primary)",
  "var(--secondary)",
  "var(--accent)",
  "var(--water)",
  "var(--water-deep)",
  "var(--sun)",
];

const KPIS: Array<{
  key: keyof AnalyticsData["kpis"];
  label: string;
  icon: LucideIcon;
  format: Format;
  live?: boolean;
}> = [
  { key: "uniqueVisitors", label: "Unique Visitors", icon: Users, format: "number" },
  { key: "activeVisitors", label: "Active Now (5m)", icon: Activity, format: "number", live: true },
  { key: "totalPageViews", label: "Page Views", icon: Eye, format: "number" },
  { key: "totalClicks", label: "Tracked Clicks", icon: MousePointerClick, format: "number" },
  { key: "totalEnrollments", label: "Enrollments", icon: GraduationCap, format: "number" },
  { key: "conversionRate", label: "Conversion Rate", icon: TrendingUp, format: "percent" },
  { key: "totalOrders", label: "Paid Orders", icon: ShoppingBag, format: "number" },
  { key: "totalRevenueUsd", label: "Revenue", icon: DollarSign, format: "currency" },
];

const SUN_RAYS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * 30 * Math.PI) / 180;
  const f = (n: number) => +n.toFixed(1);
  return {
    x1: f(Math.cos(a) * 48),
    y1: f(Math.sin(a) * 48),
    x2: f(Math.cos(a) * 70),
    y2: f(Math.sin(a) * 70),
  };
});

const WATER_PATH = "M250 302 C420 288 780 288 950 302 V360 H250Z";
const wavePath = (y: number) => `M150 ${y} q25 -10 50 0 ${"t50 0 ".repeat(18)}`;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const cx = (...c: Array<string | false | undefined>) => c.filter(Boolean).join(" ");

const formatValue = (v: number, f: Format) =>
  f === "currency"
    ? `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
    : f === "percent"
      ? `${v.toLocaleString(undefined, { maximumFractionDigits: 1 })}%`
      : Math.round(v).toLocaleString();

const truncate = (v: string, n = 16) => (v.length > n ? `${v.slice(0, n - 1)}…` : v);

function pageItems(current: number, total: number): Array<number | string> {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [...new Set([1, total, current - 1, current, current + 1])]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  const out: Array<number | string> = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) out.push(`gap-${p}`);
    out.push(p);
  });
  return out;
}

function deviceIcon(name: string): LucideIcon {
  const n = name.toLowerCase();
  if (n.includes("mobile") || n.includes("phone")) return Smartphone;
  if (n.includes("tablet")) return Tablet;
  return Monitor;
}

function useCountUp(target: number, duration = 800) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const end = Number(target) || 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(end);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setValue(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

/* ------------------------------------------------------------------ */
/* Animated nature + meditation scenery                                */
/* ------------------------------------------------------------------ */

function Cloud({ x, y, s, variant }: { x: number; y: number; s: number; variant: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={cx(styles.cloud, variant)}>
        <ellipse cx="62" cy="40" rx="56" ry="11" className={styles.cloudShade} />
        <ellipse cx="60" cy="30" rx="60" ry="22" className={styles.cloudBody} />
        <circle cx="38" cy="20" r="22" className={styles.cloudBody} />
        <circle cx="80" cy="14" r="26" className={styles.cloudBody} />
      </g>
    </g>
  );
}

function Pine({ x, y, s, variant }: { x: number; y: number; s: number; variant?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={cx(styles.sway, variant)}>
        <rect x="-4" y="-14" width="8" height="18" className={styles.trunk} />
        <path d="M0 -118 L-28 -62 H28Z" className={styles.pineTop} />
        <path d="M0 -92 L-36 -30 H36Z" className={styles.pineMid} />
        <path d="M0 -62 L-44 -8 H44Z" className={styles.pineBase} />
      </g>
    </g>
  );
}

function Lotus({ x, y, s, variant }: { x: number; y: number; s: number; variant?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={cx(styles.bob, variant)}>
        <ellipse cx="0" cy="4" rx="20" ry="4.5" className={styles.pad} />
        {[-55, 55, -28, 28, 0].map((r) => (
          <ellipse key={r} cx="0" cy="-8" rx="5" ry="11" transform={`rotate(${r})`} className={styles.petal} />
        ))}
        <circle cx="0" cy="-4" r="3" className={styles.petalCore} />
      </g>
    </g>
  );
}

function NatureBackground() {
  const clipId = useId().replace(/:/g, "");
  return (
    <div className={styles.scene} aria-hidden="true">
      {/* Sky */}
      <svg className={styles.sky} viewBox="0 0 1200 320" preserveAspectRatio="xMidYMin slice" focusable="false">
        <g transform="translate(1010 95)">
          <circle r="96" className={styles.sunGlow} />
          <g className={styles.sunRays}>
            {SUN_RAYS.map((r, i) => (
              <line key={i} {...r} />
            ))}
          </g>
          <circle r="34" className={styles.sunCore} />
        </g>

        <Cloud x={90} y={50} s={1} variant={styles.driftA} />
        <Cloud x={470} y={110} s={0.75} variant={styles.driftB} />
        <Cloud x={780} y={30} s={0.6} variant={styles.driftC} />

        <g transform="translate(0 70)">
          <path d="M0 0 q8 -9 16 0 q8 -9 16 0" className={cx(styles.bird, styles.birdA)} />
        </g>
        <g transform="translate(0 120)">
          <path d="M0 0 q6 -7 12 0 q6 -7 12 0" className={cx(styles.bird, styles.birdB)} />
        </g>

        <g transform="translate(180 0)">
          <path d="M0 0 C6 -6 14 -4 16 4 C10 8 2 8 0 0Z" className={styles.leaf} />
        </g>
        <g transform="translate(620 0)">
          <path d="M0 0 C6 -6 14 -4 16 4 C10 8 2 8 0 0Z" className={cx(styles.leaf, styles.leafB)} />
        </g>
        <g transform="translate(900 0)">
          <path d="M0 0 C6 -6 14 -4 16 4 C10 8 2 8 0 0Z" className={cx(styles.leaf, styles.leafC)} />
        </g>
      </svg>

      {/* Ground: mountains, lake, pines, lotus & meditating figure */}
      <svg className={styles.ground} viewBox="0 0 1200 360" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
          <clipPath id={clipId}>
            <path d={WATER_PATH} />
          </clipPath>
        </defs>

        <path d="M0 210 L160 110 L260 180 L400 80 L560 200 L700 120 L860 200 L1000 100 L1200 210 V360 H0Z" className={styles.mountain} />
        <path d="M0 215 C160 160 320 170 470 205 S760 150 920 190 S1110 170 1200 195 V360 H0Z" className={styles.hillBack} />
        <path d="M0 240 C220 190 420 230 600 244 S980 196 1200 236 V360 H0Z" className={styles.hillMid} />

        <path d={WATER_PATH} className={styles.water} />
        <g clipPath={`url(#${clipId})`}>
          <path d={wavePath(312)} className={cx(styles.wave, styles.waveA)} />
          <path d={wavePath(326)} className={cx(styles.wave, styles.waveB)} />
          <path d={wavePath(342)} className={cx(styles.wave, styles.waveC)} />
        </g>

        <path d="M0 268 C120 248 250 268 340 312 L340 360 H0Z" className={styles.grass} />
        <path d="M1200 262 C1090 244 950 268 860 312 L860 360 H1200Z" className={styles.grass} />
        <path d="M0 322 C150 304 280 326 370 346 V360 H0Z" className={styles.grassDark} />
        <path d="M1200 318 C1050 300 920 324 830 346 V360 H1200Z" className={styles.grassDark} />

        <Pine x={70} y={292} s={1.1} />
        <Pine x={150} y={302} s={0.8} variant={styles.swayB} />
        <Pine x={1130} y={288} s={1.15} variant={styles.swayB} />
        <Pine x={1045} y={298} s={0.8} />

        <path d="M548 310 C556 286 644 286 652 310Z" className={styles.rock} />
        <path d="M600 310 C620 296 644 292 652 310Z" className={styles.rockDark} />

        <g transform="translate(600 291) scale(1.25)">
          <circle cx="0" cy="-48" r="56" className={styles.aura} />
          <g className={styles.figure}>
            <ellipse cx="0" cy="-5" rx="36" ry="10" className={styles.robe} />
            <path d="M-17 -8 C-19 -34 -12 -50 0 -52 C12 -50 19 -34 17 -8Z" className={styles.robe} />
            <path d="M-14 -40 Q-28 -20 -9 -11" className={styles.arm} />
            <path d="M14 -40 Q28 -20 9 -11" className={styles.arm} />
            <circle cx="-8" cy="-10" r="4" className={styles.skin} />
            <circle cx="8" cy="-10" r="4" className={styles.skin} />
            <circle cx="0" cy="-62" r="10" className={styles.skin} />
            <path d="M-10 -64 Q0 -79 10 -64 Q0 -70 -10 -64Z" className={styles.hair} />
          </g>
        </g>

        <Lotus x={420} y={326} s={1} />
        <Lotus x={505} y={340} s={0.8} variant={styles.bobB} />
        <Lotus x={705} y={334} s={0.9} variant={styles.bobB} />
        <Lotus x={800} y={324} s={1.1} />
        <Lotus x={880} y={342} s={0.7} variant={styles.bobB} />

        <g className={styles.sparks}>
          <circle cx="470" cy="250" r="2.5" />
          <circle cx="540" cy="215" r="2" />
          <circle cx="680" cy="235" r="2.5" />
          <circle cx="760" cy="205" r="2" />
          <circle cx="830" cy="255" r="2.5" />
          <circle cx="395" cy="285" r="2" />
        </g>
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reusable UI pieces                                                  */
/* ------------------------------------------------------------------ */

function KpiCard({ label, value, format, icon: Icon, live }: { label: string; value: number; format: Format; icon: LucideIcon; live?: boolean }) {
  const animated = useCountUp(value);
  return (
    <article className={cx(styles.kpiCard, live && styles.kpiLive)}>
      <span className={styles.kpiIcon}>
        <Icon size={18} />
      </span>
      <span className={styles.kpiLabel}>{label}</span>
      <strong className={styles.kpiValue}>{formatValue(animated, format)}</strong>
      {live && <span className={styles.pulse} aria-hidden="true" />}
    </article>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string | number; value?: number | string; dataKey?: string | number }>;
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tooltip}>
      {label !== undefined && <p className={styles.tooltipLabel}>{label}</p>}
      {payload.map((p) => (
        <p key={String(p.dataKey ?? p.name)} className={styles.tooltipRow}>
          <span>{p.name}</span>
          <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
}

function ChartCard({
  title,
  icon: Icon,
  wide,
  empty,
  emptyText,
  action,
  children,
}: {
  title: string;
  icon: LucideIcon;
  wide?: boolean;
  empty?: boolean;
  emptyText: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <article className={cx(styles.chartCard, wide && styles.wide)}>
      <header className={styles.cardHead}>
        <h3>
          <Icon size={17} />
          {title}
        </h3>
        {action}
      </header>
      {empty ? (
        <p className={styles.empty}>
          <Leaf size={18} />
          {emptyText}
        </p>
      ) : (
        <div className={styles.chartBox}>{children}</div>
      )}
    </article>
  );
}

function DonutChart({ data, centerLabel, withDeviceIcons }: { data: Slice[]; centerLabel: string; withDeviceIcons?: boolean }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className={styles.donut}>
      <div className={styles.donutChart}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="88%" paddingAngle={3} stroke="none">
              {data.map((d, i) => (
                <Cell key={d.name} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className={styles.donutCenter}>
          <strong>{total.toLocaleString()}</strong>
          <span>{centerLabel}</span>
        </div>
      </div>
      <ul className={styles.legend}>
        {data.map((d, i) => {
          const Icon = withDeviceIcons ? deviceIcon(d.name) : null;
          return (
            <li key={d.name}>
              <span className={cx(styles.swatch, styles[`tone${i % PALETTE.length}`])} />
              {Icon && <Icon size={14} />}
              {d.name}
              <strong>{total ? Math.round((d.value / total) * 100) : 0}%</strong>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ColorBars({ data, horizontal }: { data: Slice[]; horizontal?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 12, left: horizontal ? 0 : -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={!horizontal} horizontal={!!horizontal ? false : true} />
        {horizontal ? (
          <>
            <XAxis type="number" tickLine={false} axisLine={false} allowDecimals={false} />
            <YAxis dataKey="name" type="category" width={80} tickLine={false} axisLine={false} tickFormatter={(v: string) => truncate(v, 12)} />
          </>
        ) : (
          <>
            <XAxis dataKey="name" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
          </>
        )}
        <Tooltip content={<ChartTooltip />} cursor={false} />
        <Bar dataKey="value" name="Count" radius={horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={36}>
          {data.map((d, i) => (
            <Cell key={d.name} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------------ */
/* Recent visitors table with search + pagination                      */
/* ------------------------------------------------------------------ */

function VisitorsTable({ visitors }: { visitors: Visitor[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);

  useEffect(() => setPage(1), [visitors]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return visitors;
    return visitors.filter((v) => `${v.visitorId} ${v.browser ?? ""} ${v.deviceCategory ?? ""}`.toLowerCase().includes(q));
  }, [visitors, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, totalPages);
  const startIdx = (current - 1) * pageSize;
  const rows = filtered.slice(startIdx, startIdx + pageSize);

  return (
    <article className={styles.tableCard}>
      <header className={styles.cardHead}>
        <h3>
          <Users size={17} />
          Recent Visitors
        </h3>
        <div className={styles.tableTools}>
          <label className={styles.search}>
            <Search size={15} />
            <input
              type="search"
              value={query}
              placeholder="Search visitor, browser, device"
              aria-label="Search visitors"
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label className={styles.rows}>
            Rows
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {rows.length === 0 ? (
        <p className={styles.empty}>
          <Leaf size={18} />
          {visitors.length === 0 ? "No visitors recorded yet." : "No visitors match your search."}
        </p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Visitor ID</th>
                <th>Device</th>
                <th>Browser</th>
                <th>Sessions</th>
                <th>Page Views</th>
                <th>Clicks</th>
                <th>Last Visit</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((v) => {
                const device = v.deviceCategory || "Desktop";
                const DeviceIcon = deviceIcon(device);
                return (
                  <tr key={v.visitorId}>
                    <td data-label="Visitor">
                      <code>{v.visitorId.slice(0, 16)}…</code>
                    </td>
                    <td data-label="Device">
                      <span className={styles.chip}>
                        <DeviceIcon size={13} />
                        {device}
                      </span>
                    </td>
                    <td data-label="Browser">
                      <span className={styles.chip}>
                        <Globe size={13} />
                        {v.browser || "Unknown"}
                      </span>
                    </td>
                    <td data-label="Sessions">{v.totalSessions}</td>
                    <td data-label="Page Views">{v.totalPageViews}</td>
                    <td data-label="Clicks">{v.totalClicks}</td>
                    <td data-label="Last Visit">{new Date(v.lastVisitAt).toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > 0 && (
        <nav className={styles.pager} aria-label="Visitors pagination">
          <span className={styles.pageInfo}>
            {startIdx + 1}–{Math.min(startIdx + pageSize, filtered.length)} of {filtered.length}
          </span>
          <div className={styles.pagerControls}>
            <button type="button" className={styles.pageBtn} disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Previous page">
              <ChevronLeft size={16} />
            </button>
            <span className={styles.pageNumbers}>
              {pageItems(current, totalPages).map((p) =>
                typeof p === "string" ? (
                  <span key={p} className={styles.gap}>
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    className={cx(styles.pageBtn, p === current && styles.pageActive)}
                    aria-current={p === current ? "page" : undefined}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </button>
                ),
              )}
            </span>
            <span className={styles.pageCompact}>
              Page {current} / {totalPages}
            </span>
            <button type="button" className={styles.pageBtn} disabled={current === totalPages} onClick={() => setPage(current + 1)} aria-label="Next page">
              <ChevronRight size={16} />
            </button>
          </div>
        </nav>
      )}
    </article>
  );
}

function Skeleton() {
  return (
    <>
      <div className={styles.kpiGrid}>
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className={styles.skeleton} />
        ))}
      </div>
      <div className={styles.chartsGrid}>
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} className={cx(styles.skeleton, styles.skeletonTall, i % 3 === 0 && styles.wide)} />
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export default function AdminAnalytics() {
  const uid = useId().replace(/:/g, "");
  const [range, setRange] = useState<string>("all");
  const [metric, setMetric] = useState<Metric>("both");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/admin/analytics/overview?range=${range}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then(setData)
      .catch((err) => {
        if (err?.name !== "AbortError") setData(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [range, refreshKey]);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  const derived = useMemo(() => {
    if (!data) return null;
    const { kpis, trafficOverTime, recentVisitors } = data;
    const browserCounts = recentVisitors.reduce<Record<string, number>>((acc, v) => {
      const key = v.browser || "Unknown";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    return {
      ctr: trafficOverTime.map((d) => ({
        date: d.date,
        ctr: d.views ? +((d.clicks / d.views) * 100).toFixed(1) : 0,
      })),
      visitorMix: [
        { name: "New", value: Math.max(kpis.uniqueVisitors - kpis.returningVisitors, 0) },
        { name: "Returning", value: kpis.returningVisitors },
      ],
      funnel: [
        { name: "Visitors", value: kpis.uniqueVisitors },
        { name: "Enrolled", value: kpis.totalEnrollments },
        { name: "Paid", value: kpis.totalOrders },
      ],
      activity: [
        { name: "Sessions", value: kpis.totalSessions },
        { name: "Page Views", value: kpis.totalPageViews },
        { name: "Clicks", value: kpis.totalClicks },
        { name: "Returning", value: kpis.returningVisitors },
      ],
      browsers: Object.entries(browserCounts).map(([name, value]) => ({ name, value })),
    };
  }, [data]);

  const hasValues = (rows: Slice[]) => rows.some((r) => r.value > 0);

  return (
    <section className={styles.section} aria-labelledby="analytics-heading" aria-busy={loading}>
      <NatureBackground />

      <header className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <span className={styles.titleIcon}>
            <BarChart3 size={22} />
          </span>
          <div>
            <h2 id="analytics-heading" className={styles.heading}>
              Website &amp; Course Analytics
            </h2>
            <p className={styles.subtitle}>Watch your mindful community grow</p>
          </div>
        </div>

        <div className={styles.controls}>
          <div className={styles.segmented} role="group" aria-label="Date range">
            {RANGES.map((r) => (
              <button
                key={r.value}
                type="button"
                className={cx(styles.segment, range === r.value && styles.segmentActive)}
                aria-pressed={range === r.value}
                onClick={() => setRange(r.value)}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button type="button" className={styles.refresh} onClick={refresh} disabled={loading} aria-label="Refresh analytics">
            <RefreshCw size={16} className={loading ? styles.spin : undefined} />
          </button>
        </div>
      </header>

      {loading && !data ? (
        <Skeleton />
      ) : !data || !derived ? (
        <div className={styles.errorBox}>
          <p>Unable to load analytics data.</p>
          <button type="button" className={styles.retry} onClick={refresh}>
            <RefreshCw size={15} /> Try again
          </button>
        </div>
      ) : (
        <>
          <div className={styles.kpiGrid}>
            {KPIS.map(({ key, ...kpi }) => (
              <KpiCard key={key} {...kpi} value={data.kpis[key]} />
            ))}
          </div>

          <div className={styles.chartsGrid}>
            <ChartCard
              wide
              title="Traffic Over Time"
              icon={TrendingUp}
              empty={data.trafficOverTime.length === 0}
              emptyText="No traffic recorded in this period."
              action={
                <div className={styles.toggle} role="group" aria-label="Traffic metric">
                  {METRICS.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      className={cx(styles.toggleBtn, metric === m.value && styles.toggleActive)}
                      aria-pressed={metric === m.value}
                      onClick={() => setMetric(m.value)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              }
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.trafficOverTime} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id={`${uid}-views`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" className={styles.stopPrimaryTop} />
                      <stop offset="100%" className={styles.stopPrimaryEnd} />
                    </linearGradient>
                    <linearGradient id={`${uid}-clicks`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" className={styles.stopWaterTop} />
                      <stop offset="100%" className={styles.stopWaterEnd} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTooltip />} />
                  {metric !== "clicks" && (
                    <Area name="Views" dataKey="views" type="monotone" stroke="var(--primary)" strokeWidth={2.5} fill={`url(#${uid}-views)`} />
                  )}
                  {metric !== "views" && (
                    <Area name="Clicks" dataKey="clicks" type="monotone" stroke="var(--water-deep)" strokeWidth={2.5} fill={`url(#${uid}-clicks)`} />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Device Distribution" icon={Monitor} empty={data.deviceDistribution.length === 0} emptyText="No device data yet.">
              <DonutChart data={data.deviceDistribution} centerLabel="visits" withDeviceIcons />
            </ChartCard>

            <ChartCard title="New vs Returning" icon={Repeat} empty={!hasValues(derived.visitorMix)} emptyText="No visitor data yet.">
              <DonutChart data={derived.visitorMix} centerLabel="visitors" />
            </ChartCard>

            <ChartCard wide title="Top Visited Pages" icon={Eye} empty={data.topPages.length === 0} emptyText="No page views recorded yet.">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topPages} layout="vertical" margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tickLine={false} axisLine={false} allowDecimals={false} />
                  <YAxis dataKey="page" type="category" width={110} tickLine={false} axisLine={false} tickFormatter={(v: string) => truncate(v)} />
                  <Tooltip content={<ChartTooltip />} cursor={false} />
                  <Bar dataKey="views" name="Views" fill="var(--primary)" radius={[0, 6, 6, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Conversion Funnel" icon={GraduationCap} empty={!hasValues(derived.funnel)} emptyText="No conversions yet.">
              <ColorBars data={derived.funnel} horizontal />
            </ChartCard>

            <ChartCard wide title="Click-through Rate" icon={MousePointerClick} empty={derived.ctr.length === 0} emptyText="No click data in this period.">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={derived.ctr} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v}%`} />
                  <Tooltip content={<ChartTooltip />} />
                  <Line name="CTR %" dataKey="ctr" type="monotone" stroke="var(--secondary)" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard wide title="Activity Breakdown" icon={Activity} empty={!hasValues(derived.activity)} emptyText="No activity recorded yet.">
              <ColorBars data={derived.activity} />
            </ChartCard>

            <ChartCard title="Browsers" icon={Globe} empty={derived.browsers.length === 0} emptyText="No browser data yet.">
              <ColorBars data={derived.browsers} horizontal />
            </ChartCard>
          </div>

          <VisitorsTable visitors={data.recentVisitors} />
        </>
      )}
    </section>
  );
}