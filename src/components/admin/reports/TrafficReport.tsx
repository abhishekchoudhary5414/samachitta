"use client";

import { useCallback, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Activity, ChevronLeft, ChevronRight, Download, Eye, Flower2, Globe, Leaf, Monitor, MousePointerClick, Pause, Percent,
  Play, RefreshCw, Search, Smartphone, Sunrise, Tablet, TrendingDown, TrendingUp, Users, X, Layers, ArrowDown, ArrowUp,
  type LucideIcon,
} from "lucide-react";
import styles from "./TrafficReport.module.css";

/* ---------- types & constants ---------- */
type Row = { date: string; views: number; clicks: number };
type Country = { country: string; code?: string; visitors: number; views?: number; clicks?: number };
type TrafficData = {
  kpis?: Record<string, number>;
  trafficOverTime?: Row[];
  deviceDistribution?: Array<{ name: string; value: number }>;
  topPages?: Array<{ page: string; views: number }>;
  countries?: Country[];
};
type Metric = "both" | "views" | "clicks";
type SortKey = "date" | "views" | "clicks";

// `api` is the value sent to /api/admin/analytics/overview?range=
const RANGES = [
  { key: "1", label: "1D", api: "1d" },
  { key: "7", label: "7D", api: "7d" },
  { key: "30", label: "30D", api: "30" },
  { key: "90", label: "90D", api: "90d" },
  { key: "all", label: "All", api: "all" },
] as const;
const TONES = ["var(--primary)", "var(--accent)", "var(--water)", "var(--secondary)"];
const SERIES = { views: "var(--primary)", clicks: "var(--water)" } as const;
const PAGE_SIZES = [5, 10, 20];
const REFRESH_MS = 30000;

/* ---------- helpers ---------- */
const num = (n = 0) => n.toLocaleString();
const compact = new Intl.NumberFormat(undefined, { notation: "compact" });
const fmtDate = (s: string) => {
  const d = new Date(s);
  return Number.isNaN(+d) ? s : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};
const short = (s: string, n = 16) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const pct = (a: number, b: number) => (b ? (a / b) * 100 : 0);

function trend(rows: Row[], key: "views" | "clicks") {
  if (rows.length < 2) return null;
  const h = Math.floor(rows.length / 2);
  const sum = (r: Row[]) => r.reduce((s, x) => s + x[key], 0);
  const prev = sum(rows.slice(0, h));
  return prev ? ((sum(rows.slice(h)) - prev) / prev) * 100 : null;
}

function exportCsv(rows: Row[]) {
  const csv = ["date,views,clicks", ...rows.map((r) => `${r.date},${r.views},${r.clicks}`)].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "traffic-report.csv";
  a.click();
  URL.revokeObjectURL(url);
}

const deviceIcon = (name: string): LucideIcon => {
  const n = name.toLowerCase();
  return n.includes("mobile") || n.includes("phone") ? Smartphone : n.includes("tablet") ? Tablet : Monitor;
};

/* ---------- small components ---------- */
function ChartTip({ active, payload, label }: { active?: boolean; payload?: Array<{ dataKey?: string | number; name?: string; value?: number }>; label?: string | number }) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tip}>
      {label !== undefined && <strong>{fmtDate(String(label))}</strong>}
      {payload.map((p) => (
        <span key={String(p.dataKey)}>
          <i className={p.dataKey === "clicks" ? styles.dotClicks : styles.dotViews} />
          {p.name ?? p.dataKey}: <b>{num(p.value)}</b>
        </span>
      ))}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className={styles.empty}>
      <Leaf size={28} />
      <p>{text}</p>
    </div>
  );
}

function Pagination({ page, pages, total, size, onPage, onSize }: { page: number; pages: number; total: number; size: number; onPage: (p: number) => void; onSize: (s: number) => void }) {
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const nums = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  const from = total ? (page - 1) * size + 1 : 0;
  return (
    <nav className={styles.pager} aria-label="Pagination">
      <label className={styles.sizeSel}>
        Rows
        <select value={size} onChange={(e) => onSize(Number(e.target.value))}>
          {PAGE_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <span className={styles.pageInfo}>{from}–{Math.min(page * size, total)} of {num(total)}</span>
      <div className={styles.pageBtns}>
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
        {nums.map((n) => (
          <button key={n} type="button" className={n === page ? styles.on : ""} aria-current={n === page ? "page" : undefined} onClick={() => onPage(n)}>{n}</button>
        ))}
        <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </nav>
  );
}

/* ---------- animated nature scenes ---------- */
function Lotus({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse className={styles.pad} cx="0" cy="4" rx="34" ry="7" />
      <g className={styles.sway}>
        <path className={styles.petal} d="M0 0 C-16 -4 -22 -22 -10 -32 C-6 -20 -2 -10 0 0Z" />
        <path className={styles.petal} d="M0 0 C16 -4 22 -22 10 -32 C6 -20 2 -10 0 0Z" />
        <path className={styles.petalMain} d="M0 0 C-12 -8 -12 -28 0 -40 C12 -28 12 -8 0 0Z" />
        <circle className={styles.core} cx="0" cy="-8" r="3" />
      </g>
    </g>
  );
}

function SkyScene() {
  return (
    <div className={styles.sky} aria-hidden="true">
      <svg viewBox="0 0 1440 640" preserveAspectRatio="xMidYMin slice">
        <circle className={styles.sunGlow} cx="1130" cy="150" r="130" />
        <g className={styles.rays}>
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="1130" y1="62" x2="1130" y2="38" transform={`rotate(${i * 30} 1130 150)`} />
          ))}
        </g>
        <circle className={styles.sun} cx="1130" cy="150" r="62" />
        <g className={styles.cloudA}>
          <path className={styles.cloudShade} d="M180 190 q10-40 50-36 q20-34 62-10 q44-6 50 34 q36 4 34 30 H150 q-20-6-4-18Z" />
          <path className={styles.cloud} d="M170 180 q10-40 50-36 q20-34 62-10 q44-6 50 34 q36 4 34 30 H140 q-20-6-4-18Z" />
        </g>
        <g className={styles.cloudB}>
          <path className={styles.cloudShade} d="M640 110 q8-30 40-26 q16-26 48-8 q34-4 38 26 q28 2 26 22 H616 q-16-4-4-14Z" />
          <path className={styles.cloud} d="M632 104 q8-30 40-26 q16-26 48-8 q34-4 38 26 q28 2 26 22 H608 q-16-4-4-14Z" />
        </g>
        <g className={styles.cloudC}>
          <path className={styles.cloud} d="M1260 330 q6-24 32-20 q14-20 38-6 q26-2 30 20 q22 2 20 16 H1240 q-12-4-4-10Z" />
        </g>
        <path className={styles.mountFar} d="M0 470 L170 330 L290 420 L450 290 L620 430 L780 340 L940 450 L1120 320 L1290 440 L1440 360 V640 H0Z" />
        <path className={styles.mountNear} d="M0 540 L140 450 L260 520 L420 420 L590 530 L760 460 L930 540 L1110 450 L1280 530 L1440 470 V640 H0Z" />
        {[
          { x: 260, y: -20, c: styles.leafA },
          { x: 540, y: -40, c: styles.leafB },
          { x: 860, y: -10, c: styles.leafC },
          { x: 1240, y: -30, c: styles.leafD },
        ].map((l) => (
          <g key={l.x} transform={`translate(${l.x} ${l.y})`}>
            <g className={l.c}><path className={styles.leaf} d="M0 0 C6 -9 17 -9 22 0 C16 9 6 9 0 0Z" /></g>
          </g>
        ))}
      </svg>
    </div>
  );
}

function ShoreScene() {
  return (
    <div className={styles.shore} aria-hidden="true">
      <svg viewBox="0 0 1440 340" preserveAspectRatio="xMidYMax slice">
        <path className={styles.hillBack} d="M0 190 Q180 110 360 170 T720 150 T1080 170 T1440 130 V340 H0Z" />
        {[110, 230, 1190, 1320].map((x, i) => (
          <g key={x} transform={`translate(${x} ${i % 2 ? 150 : 140})`}>
            <rect className={styles.trunk} x="-5" y="0" width="10" height="46" rx="3" />
            <g className={styles.treeSway}>
              <circle className={styles.canopyDark} cx="0" cy="-14" r="34" />
              <circle className={styles.canopy} cx="-12" cy="-6" r="24" />
              <circle className={styles.canopy} cx="16" cy="-2" r="20" />
            </g>
          </g>
        ))}
        <path className={styles.hillFront} d="M0 250 Q240 200 480 240 T960 236 T1440 220 V340 H0Z" />

        <g className={styles.waveSlow}>
          <path className={styles.waterDeep} d="M0 262 q90-24 180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 V340 H0Z" />
        </g>
        <g className={styles.waveFast}>
          <path className={styles.water} d="M0 286 q90-20 180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 V340 H0Z" />
        </g>
        <path className={styles.foam} d="M0 322 q120-14 240 0 t240 0 t240 0 t240 0 t240 0 t240 0 V340 H0Z" />

        <ellipse className={styles.ripple} cx="720" cy="290" rx="110" ry="12" />
        <ellipse className={styles.rippleLate} cx="720" cy="290" rx="110" ry="12" />

        <ellipse className={styles.rockDark} cx="720" cy="276" rx="132" ry="30" />
        <ellipse className={styles.rock} cx="720" cy="268" rx="124" ry="24" />

        <g className={styles.figure}>
          <circle className={styles.halo} cx="720" cy="196" r="84" />
          <circle className={styles.haloRing} cx="720" cy="196" r="84" />
          <ellipse className={styles.legs} cx="720" cy="254" rx="66" ry="14" />
          <path className={styles.body} d="M686 252 Q684 196 720 190 Q756 196 754 252Z" />
          <path className={styles.arms} d="M692 214 Q676 240 700 250 Q716 252 720 244 Q724 252 740 250 Q764 240 748 214 Q720 232 692 214Z" />
          <circle className={styles.head} cx="720" cy="174" r="15" />
          <path className={styles.hair} d="M705 172 Q706 156 720 156 Q734 156 735 172 Q728 163 720 163 Q712 163 705 172Z" />
        </g>

        <Lotus x={430} y={306} s={1.1} />
        <Lotus x={1010} y={312} s={0.9} />
        <Lotus x={1240} y={300} s={1.2} />
        <Lotus x={190} y={304} s={0.8} />

        {[
          { x: 560, y: 220, c: styles.sparkA },
          { x: 880, y: 200, c: styles.sparkB },
          { x: 780, y: 140, c: styles.sparkC },
          { x: 640, y: 130, c: styles.sparkB },
        ].map((f) => (
          <circle key={`${f.x}${f.y}`} className={f.c} cx={f.x} cy={f.y} r="3" />
        ))}
      </svg>
    </div>
  );
}

/* ---------- main component ---------- */
export default function TrafficReport() {
  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>("30");
  const [data, setData] = useState<TrafficData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [auto, setAuto] = useState(false);
  const [updated, setUpdated] = useState<Date | null>(null);

  const [metric, setMetric] = useState<Metric>("both");
  const [bars, setBars] = useState(false);
  const [device, setDevice] = useState<number | null>(null);

  const [country, setCountry] = useState<string | null>(null);
  const [cSearch, setCSearch] = useState("");
  const [cPage, setCPage] = useState(1);
  const [cSize, setCSize] = useState(5);

  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "date", dir: -1 });
  const [dPage, setDPage] = useState(1);
  const [dSize, setDSize] = useState(10);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(false);
    try {
      const api = RANGES.find((r) => r.key === range)?.api ?? "30";
      const res = await fetch(`/api/admin/analytics/overview?range=${api}`, { cache: "no-store", signal });
      if (!res.ok) throw new Error("request failed");
      setData(await res.json());
      setUpdated(new Date());
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError(true);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    const c = new AbortController();
    load(c.signal);
    return () => c.abort();
  }, [load]);

  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => load(), REFRESH_MS);
    return () => clearInterval(id);
  }, [auto, load]);

  const changeRange = (r: typeof range) => {
    setRange(r);
    setDPage(1);
    setCPage(1);
    setCountry(null);
    setDevice(null);
  };

  /* derived data */
  const k = data?.kpis ?? {};
  const traffic = useMemo(() => data?.trafficOverTime ?? [], [data]);
  const devices = data?.deviceDistribution ?? [];
  const pages = (data?.topPages ?? []).slice(0, 6);
  const deviceTotal = devices.reduce((s, d) => s + d.value, 0);
  const countries = useMemo(() => [...(data?.countries ?? [])].sort((a, b) => b.visitors - a.visitors), [data]);
  const countryTotal = countries.reduce((s, c) => s + c.visitors, 0);
  const peak = traffic.reduce<Row | null>((best, r) => (!best || r.views > best.views ? r : best), null);
  const activeCountry = countries.find((c) => c.country === country);

  const filteredCountries = useMemo(
    () => countries.filter((c) => c.country.toLowerCase().includes(cSearch.trim().toLowerCase())),
    [countries, cSearch],
  );
  const cPages = Math.max(1, Math.ceil(filteredCountries.length / cSize));
  const cPageSafe = Math.min(cPage, cPages);
  const cRows = filteredCountries.slice((cPageSafe - 1) * cSize, cPageSafe * cSize);

  const sorted = useMemo(
    () => [...traffic].sort((a, b) => (sort.key === "date" ? a.date.localeCompare(b.date) : a[sort.key] - b[sort.key]) * sort.dir),
    [traffic, sort],
  );
  const dPages = Math.max(1, Math.ceil(sorted.length / dSize));
  const dPageSafe = Math.min(dPage, dPages);
  const dRows = sorted.slice((dPageSafe - 1) * dSize, dPageSafe * dSize);

  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: -1 }));

  const kpis: Array<{ label: string; value: string; icon: LucideIcon; delta?: number | null }> = [
    { label: "Visitors", value: num(k.totalVisitors), icon: Users },
    { label: "Sessions", value: num(k.totalSessions), icon: Activity },
    { label: "Page views", value: num(k.totalPageViews), icon: Eye, delta: trend(traffic, "views") },
    { label: "Clicks", value: num(k.totalClicks), icon: MousePointerClick, delta: trend(traffic, "clicks") },
    { label: "Pages per session", value: ((k.totalPageViews ?? 0) / (k.totalSessions || 1)).toFixed(2), icon: Layers },
    { label: "Click rate", value: `${pct(k.totalClicks ?? 0, k.totalPageViews ?? 0).toFixed(1)}%`, icon: Percent },
  ];

  const showViews = metric !== "clicks";
  const showClicks = metric !== "views";
  const ChartRoot = (bars ? BarChart : AreaChart) as ComponentType<{ data: Row[]; children: ReactNode }>;

  const sortIcon = (key: SortKey) => sort.key === key && (sort.dir === 1 ? <ArrowUp size={14} /> : <ArrowDown size={14} />);

  return (
    <section className={styles.shell}>
      <SkyScene />

      <div className={styles.content}>
        {/* header */}
        <header className={styles.hero}>
          <div className={styles.titleRow}>
            <span className={styles.logo}><Sunrise size={26} /></span>
            <div>
              <h2>Traffic report</h2>
              <p>See who visits your course pages, where they come from and what they do.</p>
            </div>
          </div>

          <div className={styles.toolbar}>
            <div className={styles.segment} role="group" aria-label="Date range">
              {RANGES.map((r) => (
                <button key={r.key} type="button" className={range === r.key ? styles.on : ""} aria-pressed={range === r.key} onClick={() => changeRange(r.key)}>
                  {r.label}
                </button>
              ))}
            </div>
            <div className={styles.actions}>
              <button type="button" className={auto ? styles.activeBtn : ""} aria-pressed={auto} onClick={() => setAuto((a) => !a)}>
                {auto ? <Pause size={16} /> : <Play size={16} />}
                <span>Auto refresh</span>
              </button>
              <button type="button" onClick={() => exportCsv(sorted)} disabled={!traffic.length}>
                <Download size={16} />
                <span>Export CSV</span>
              </button>
              <button type="button" onClick={() => load()} disabled={loading}>
                <RefreshCw size={16} className={loading ? styles.spin : ""} />
                <span>Refresh</span>
              </button>
            </div>
            {updated && <small className={styles.updated}>Updated {updated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small>}
          </div>
        </header>

        {error && (
          <div className={styles.error} role="alert">
            <span>We couldn’t load your analytics. Check your connection and try again.</span>
            <button type="button" onClick={() => load()}><RefreshCw size={16} />Try again</button>
          </div>
        )}

        {/* KPIs */}
        <div className={`${styles.cards} ${loading ? styles.busy : ""}`}>
          {kpis.map(({ label, value, icon: Icon, delta }) => (
            <article key={label} className={styles.card}>
              <span className={styles.cardIcon}><Icon size={20} /></span>
              <span className={styles.cardLabel}>{label}</span>
              <strong className={loading && !data ? styles.skeleton : ""}>{value}</strong>
              {delta != null && (
                <em className={delta >= 0 ? styles.up : styles.down}>
                  {delta >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  {Math.abs(delta).toFixed(1)}%
                </em>
              )}
            </article>
          ))}
        </div>

        <div className={`${styles.grid} ${loading ? styles.busy : ""}`}>
          {/* traffic over time */}
          <article className={`${styles.panel} ${styles.wide}`}>
            <div className={styles.panelHead}>
              <div>
                <h3>Views and clicks over time</h3>
                {peak && <p>Busiest day: {fmtDate(peak.date)} with {num(peak.views)} views</p>}
              </div>
              <div className={styles.chips}>
                {(["both", "views", "clicks"] as Metric[]).map((m) => (
                  <button key={m} type="button" className={metric === m ? styles.on : ""} aria-pressed={metric === m} onClick={() => setMetric(m)}>
                    {m === "both" ? "Both" : m === "views" ? "Views" : "Clicks"}
                  </button>
                ))}
                <button type="button" className={bars ? styles.on : ""} aria-pressed={bars} onClick={() => setBars((b) => !b)}>
                  {bars ? "Bars" : "Area"}
                </button>
              </div>
            </div>
            {traffic.length ? (
              <div className={styles.chart}>
                <ResponsiveContainer width="100%" height="100%">
                  <ChartRoot data={traffic}>
                    <defs>
                      <linearGradient id="gradViews" x1="0" y1="0" x2="0" y2="1">
                        <stop className={styles.stopViews} offset="0%" stopOpacity={0.4} />
                        <stop className={styles.stopViews} offset="100%" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gradClicks" x1="0" y1="0" x2="0" y2="1">
                        <stop className={styles.stopClicks} offset="0%" stopOpacity={0.35} />
                        <stop className={styles.stopClicks} offset="100%" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 4" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={fmtDate} tickLine={false} axisLine={false} minTickGap={28} />
                    <YAxis tickFormatter={(v) => compact.format(v)} tickLine={false} axisLine={false} width={42} />
                    <Tooltip content={<ChartTip />} />
                    {bars ? (
                      <>
                        {showViews && <Bar dataKey="views" name="Views" fill={SERIES.views} radius={[6, 6, 0, 0]} />}
                        {showClicks && <Bar dataKey="clicks" name="Clicks" fill={SERIES.clicks} radius={[6, 6, 0, 0]} />}
                      </>
                    ) : (
                      <>
                        {showViews && <Area type="monotone" dataKey="views" name="Views" stroke={SERIES.views} strokeWidth={2.5} fill="url(#gradViews)" />}
                        {showClicks && <Area type="monotone" dataKey="clicks" name="Clicks" stroke={SERIES.clicks} strokeWidth={2.5} fill="url(#gradClicks)" />}
                      </>
                    )}
                  </ChartRoot>
                </ResponsiveContainer>
              </div>
            ) : (
              <Empty text="No traffic recorded in this range. Try a longer range." />
            )}
          </article>

          {/* devices */}
          <article className={`${styles.panel} ${styles.narrow}`}>
            <div className={styles.panelHead}>
              <div>
                <h3>Devices</h3>
                <p>Select a slice to focus on it</p>
              </div>
            </div>
            {devices.length ? (
              <>
                <div className={`${styles.chart} ${styles.donut}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip content={<ChartTip />} />
                      <Pie data={devices} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={3} onClick={(_, i) => setDevice((d) => (d === i ? null : i))}>
                        {devices.map((d, i) => (
                          <Cell key={d.name} fill={TONES[i % TONES.length]} fillOpacity={device === null || device === i ? 1 : 0.3} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className={styles.donutCenter}>
                    <strong>{num(device === null ? deviceTotal : devices[device]?.value)}</strong>
                    <span>{device === null ? "All devices" : devices[device]?.name}</span>
                  </div>
                </div>
                <ul className={styles.legend}>
                  {devices.map((d, i) => {
                    const Icon = deviceIcon(d.name);
                    return (
                      <li key={d.name}>
                        <button type="button" className={device === i ? styles.on : ""} aria-pressed={device === i} onClick={() => setDevice((x) => (x === i ? null : i))}>
                          <span className={styles[`tone${i % TONES.length}` as keyof typeof styles]}><Icon size={16} /></span>
                          <b>{d.name}</b>
                          <em>{pct(d.value, deviceTotal).toFixed(0)}%</em>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <Empty text="No device data in this range." />
            )}
          </article>

          {/* top pages */}
          <article className={`${styles.panel} ${styles.narrow}`}>
            <div className={styles.panelHead}>
              <div>
                <h3>Top pages</h3>
                <p>Most viewed in this range</p>
              </div>
            </div>
            {pages.length ? (
              <div className={styles.chart}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pages} layout="vertical" margin={{ left: 4, right: 12 }}>
                    <CartesianGrid strokeDasharray="3 4" horizontal={false} />
                    <XAxis type="number" tickFormatter={(v) => compact.format(v)} tickLine={false} axisLine={false} />
                    <YAxis type="category" dataKey="page" width={96} tickFormatter={(v) => short(String(v), 15)} tickLine={false} axisLine={false} />
                    <Tooltip content={<ChartTip />} cursor={false} />
                    <Bar dataKey="views" name="Views" fill={SERIES.views} radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <Empty text="No page views in this range." />
            )}
          </article>

          {/* countries */}
          <article className={`${styles.panel} ${styles.wide}`}>
            <div className={styles.panelHead}>
              <div>
                <h3>Countries</h3>
                <p>{countries.length ? `${num(countries.length)} countries · select one for details` : "Where your visitors are from"}</p>
              </div>
              <label className={styles.search}>
                <Search size={16} />
                <input type="search" placeholder="Search country" value={cSearch} onChange={(e) => { setCSearch(e.target.value); setCPage(1); }} aria-label="Search countries" />
              </label>
            </div>

            {countries.length ? (
              <div className={styles.countryLayout}>
                <div className={styles.chart}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={countries.slice(0, 8)} layout="vertical" margin={{ left: 4, right: 12 }}>
                      <CartesianGrid strokeDasharray="3 4" horizontal={false} />
                      <XAxis type="number" tickFormatter={(v) => compact.format(v)} tickLine={false} axisLine={false} />
                      <YAxis type="category" dataKey="country" width={84} tickFormatter={(v) => short(String(v), 12)} tickLine={false} axisLine={false} />
                      <Tooltip content={<ChartTip />} cursor={false} />
                      <Bar dataKey="visitors" name="Visitors" radius={[0, 8, 8, 0]} className={styles.pointer}>
                        {countries.slice(0, 8).map((c) => (
                          <Cell key={c.country} fill={SERIES.views} fillOpacity={country === null || country === c.country ? 1 : 0.3} onClick={() => setCountry((x) => (x === c.country ? null : c.country))} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className={styles.countryList}>
                  {activeCountry && (
                    <div className={styles.detail}>
                      <div className={styles.detailHead}>
                        <span className={styles.cardIcon}><Globe size={18} /></span>
                        <div>
                          <strong>{activeCountry.country}</strong>
                          <small>Rank {countries.indexOf(activeCountry) + 1} of {countries.length}</small>
                        </div>
                        <button type="button" onClick={() => setCountry(null)} aria-label="Clear selected country"><X size={16} /></button>
                      </div>
                      <dl>
                        <div><dt>Visitors</dt><dd>{num(activeCountry.visitors)}</dd></div>
                        <div><dt>Share</dt><dd>{pct(activeCountry.visitors, countryTotal).toFixed(1)}%</dd></div>
                        {activeCountry.views != null && <div><dt>Views</dt><dd>{num(activeCountry.views)}</dd></div>}
                        {activeCountry.clicks != null && <div><dt>Clicks</dt><dd>{num(activeCountry.clicks)}</dd></div>}
                      </dl>
                    </div>
                  )}

                  {cRows.length ? (
                    <ul>
                      {cRows.map((c) => (
                        <li key={c.country}>
                          <button type="button" className={country === c.country ? styles.on : ""} aria-pressed={country === c.country} onClick={() => setCountry((x) => (x === c.country ? null : c.country))}>
                            <span className={styles.rank}>{c.code ?? countries.indexOf(c) + 1}</span>
                            <b>{c.country}</b>
                            <span>{num(c.visitors)}</span>
                            <progress className={styles.meter} value={c.visitors} max={countries[0].visitors} aria-label={`${c.country} share of top country`} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty text={`No country matches “${cSearch}”.`} />
                  )}
                  <Pagination page={cPageSafe} pages={cPages} total={filteredCountries.length} size={cSize} onPage={setCPage} onSize={(s) => { setCSize(s); setCPage(1); }} />
                </div>
              </div>
            ) : (
              <Empty text="No country data in this range." />
            )}
          </article>

          {/* daily table */}
          <article className={`${styles.panel} ${styles.full}`}>
            <div className={styles.panelHead}>
              <div>
                <h3>Daily breakdown</h3>
                <p>{num(traffic.length)} {traffic.length === 1 ? "day" : "days"} in this range</p>
              </div>
            </div>
            {traffic.length ? (
              <>
                <div className={styles.tableWrap}>
                  <table>
                    <thead>
                      <tr>
                        <th><button type="button" onClick={() => toggleSort("date")}>Date {sortIcon("date")}</button></th>
                        <th><button type="button" onClick={() => toggleSort("views")}>Views {sortIcon("views")}</button></th>
                        <th><button type="button" onClick={() => toggleSort("clicks")}>Clicks {sortIcon("clicks")}</button></th>
                        <th>Click rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dRows.map((r) => (
                        <tr key={r.date}>
                          <td>{r.date}</td>
                          <td>{num(r.views)}</td>
                          <td>{num(r.clicks)}</td>
                          <td>{pct(r.clicks, r.views).toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination page={dPageSafe} pages={dPages} total={sorted.length} size={dSize} onPage={setDPage} onSize={(s) => { setDSize(s); setDPage(1); }} />
              </>
            ) : (
              <Empty text="No daily data in this range." />
            )}
          </article>
        </div>

        <p className={styles.note}><Flower2 size={18} />Steady attention grows steady courses.</p>
      </div>

      <ShoreScene />
    </section>
  );
}