"use client";

import { useCallback, useEffect, useState, type ComponentType, type ReactNode } from "react";
import {
  ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Clock, Download, Eye, ExternalLink, Flower2, Globe2, Leaf, MousePointerClick,
  Pause, Play, Radio, RefreshCw, Repeat, ShoppingBag, Sparkles, Target, TimerReset, UserPlus, Users, Wallet, Activity,
} from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import styles from "./GoogleAnalyticsDashboard.module.css";

type StatusData = { status: string; message: string; portalUrl: string };
type ReportRow = { dimensions: string[]; metrics: number[] };
type Report = { propertyId: string; dateRange: { startDate: string; endDate: string }; currencyCode: string | null; metrics: Record<string, number>; trend: ReportRow[]; sources: ReportRow[]; pages: ReportRow[]; countries: ReportRow[]; devices: ReportRow[]; reportErrors?: Array<{ report: string; message: string }> };
type Realtime = { checkedAt: string; activeUsers: number; countries: ReportRow[]; devices: ReportRow[]; events: ReportRow[] };
type Point = { name: string; value: number };
type Icon = ComponentType<{ size?: number; "aria-hidden"?: boolean }>;

const RANGES = [["1", "1 day"], ["7", "7 days"], ["30", "30 days"], ["90", "90 days"], ["all", "All"]];
const TABS = ["Overview", "Realtime", "Acquisition", "Engagement", "Audience", "Geography", "Pages", "Revenue"];
const SERIES = [["activeUsers", "Active users", Users], ["sessions", "Sessions", Repeat], ["engaged", "Engaged sessions", Activity], ["pageViews", "Page views", Eye]] as const;
type Series = (typeof SERIES)[number][0];
const CHARTS = ["area", "line", "bar"] as const;
const COLORS = ["var(--primary)", "var(--accent)", "var(--water)", "var(--rock)", "var(--secondary)", "var(--trunk)"];

// Country centroids [lat, lon] used to place bubbles on the map.
const GEO: Record<string, [number, number]> = {
  India: [21, 78], "United States": [38, -97], "United Kingdom": [54, -2], Canada: [56, -106], Australia: [-25, 134], Germany: [51, 10],
  France: [46, 2], Singapore: [1.3, 103.8], "United Arab Emirates": [24, 54], Brazil: [-10, -52], Japan: [36, 138], Netherlands: [52, 5],
  Spain: [40, -4], Italy: [42, 12], Indonesia: [-2, 118], Pakistan: [30, 70], Bangladesh: [24, 90], Nepal: [28, 84], "Sri Lanka": [7.5, 80.7],
  "Saudi Arabia": [24, 45], "South Africa": [-30, 25], Nigeria: [9, 8], Mexico: [23, -102], China: [35, 103], Russia: [60, 100],
  Malaysia: [4, 109], Thailand: [15, 101], Philippines: [12, 122], Vietnam: [16, 107], Turkey: [39, 35], Sweden: [62, 15],
  Switzerland: [47, 8], Ireland: [53, -8], "New Zealand": [-41, 174], Qatar: [25.3, 51.2], Kuwait: [29.3, 47.5], Oman: [21, 57],
  Egypt: [26, 30], Kenya: [0, 38], Argentina: [-34, -64], Poland: [52, 20],
};

const num = (v = 0) => v.toLocaleString(undefined, { maximumFractionDigits: 2 });
const duration = (s = 0) => `${Math.floor(Math.max(0, s) / 60)}m ${Math.round(Math.max(0, s) % 60)}s`;
const points = (rows: ReportRow[] = [], index = 0): Point[] =>
  rows.map((r) => ({ name: r.dimensions[0] || "—", value: r.metrics[index] || 0 })).sort((a, b) => b.value - a.value);

export default function GoogleAnalyticsDashboard() {
  const [tab, setTab] = useState("Overview");
  const [range, setRange] = useState("30");
  const [series, setSeries] = useState<Series>("activeUsers");
  const [status, setStatus] = useState<StatusData | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [realtime, setRealtime] = useState<Realtime | null>(null);
  const [loading, setLoading] = useState(true);
  const [paused, setPaused] = useState(false);
  const [country, setCountry] = useState("");
  const [error, setError] = useState("");
  const [liveError, setLiveError] = useState("");

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const options: RequestInit = { cache: "no-store", signal };
      const [s, r] = await Promise.all([
        fetch("/api/admin/google-analytics/status", options),
        fetch(`/api/admin/google-analytics/overview?range=${range}`, options),
      ]);
      const [sd, rd] = await Promise.all([s.json(), r.json()]);
      setStatus(sd);
      setReport(r.ok ? rd : null);
      if (!r.ok) setError(rd.error || "GA4 report unavailable.");
    } catch (e) {
      if (signal?.aborted) return;
      setReport(null);
      setError(e instanceof Error ? e.message : "GA4 report unavailable.");
    }
    if (!signal?.aborted) setLoading(false);
  }, [range]);

  const loadRealtime = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/google-analytics/realtime", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) return setLiveError(d.error || "Realtime report unavailable.");
      setRealtime(d);
      setLiveError("");
    } catch {
      setLiveError("Realtime report unavailable.");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const id = window.setTimeout(() => void load(controller.signal), 0);
    return () => { window.clearTimeout(id); controller.abort(); };
  }, [load]);

  useEffect(() => {
    if (tab !== "Realtime" || paused) return;
    const first = window.setTimeout(() => void loadRealtime(), 0);
    const id = window.setInterval(() => { if (!document.hidden) void loadRealtime(); }, 30000);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [tab, paused, loadRealtime]);

  const m = report?.metrics ?? {};
  const money = `${report?.currencyCode ?? ""} ${num(m.revenue)}`;
  const trend = (report?.trend ?? [])
    .map((r) => ({ date: r.dimensions[0], activeUsers: r.metrics[0] || 0, sessions: r.metrics[1] || 0, engaged: r.metrics[2] || 0, pageViews: r.metrics[3] || 0 }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const sources = points(report?.sources, 1);
  const countries = points(report?.countries);
  const devices = points(report?.devices);
  const picked = report?.countries.find((r) => r.dimensions[0] === country);
  const funnel = [
    { name: "Sessions", value: m.sessions || 0 }, { name: "Engaged", value: m.engagedSessions || 0 },
    { name: "Key events", value: m.keyEvents || 0 }, { name: "Purchases", value: m.purchases || 0 },
  ];
  const conversion = m.sessions ? ((m.purchases || 0) / m.sessions) * 100 : 0;
  const stats: Array<[string, string, Icon]> = [
    ["New users", num(m.newUsers), UserPlus], ["Engagement rate", `${((m.engagementRate || 0) * 100).toFixed(1)}%`, Sparkles],
    ["Average session", duration(m.averageSessionDuration), Clock], ["Engagement per user", duration(m.averageEngagementTime), TimerReset],
    ["Engagement per session", duration(m.averageEngagementTimePerSession), Activity], ["Key events", num(m.keyEvents), Target],
    ["Purchases", num(m.purchases), ShoppingBag], ["Revenue", money, Wallet],
  ];
  const trendPanel = <Trend data={trend} series={series} onSeries={setSeries} />;

  return (
    <section className={styles.shell}>
      <Sky />
      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.title}>
            <h2><Flower2 aria-hidden /> Google Analytics</h2>
            <p>Follow each seeker from first visit to course purchase.</p>
          </div>
          <div className={styles.actions}>
            <div className={styles.segment} role="group" aria-label="Date range">
              {RANGES.map(([value, label]) => (
                <button key={value} type="button" className={range === value ? styles.active : ""} aria-pressed={range === value} onClick={() => setRange(value)}>{label}</button>
              ))}
            </div>
            <button type="button" className={styles.button} disabled={loading} onClick={() => { void load(); if (tab === "Realtime") void loadRealtime(); }}>
              <RefreshCw size={16} className={loading ? styles.spin : ""} aria-hidden /> Refresh
            </button>
          </div>
        </header>

        {status && (
          <div className={styles.status}>
            <Leaf className={status.status === "Connected" ? styles.ok : styles.warn} aria-hidden />
            <div><strong>{status.status}</strong><span>{status.message}</span></div>
            <a href={status.portalUrl} target="_blank" rel="noreferrer">Open Analytics <ExternalLink size={14} aria-hidden /></a>
          </div>
        )}
        {error && <p className={styles.alert} role="alert">{error}</p>}
        {report?.reportErrors?.length ? <p className={styles.alert} role="status">Partial report. {report.reportErrors.map((e) => `${e.report}: ${e.message}`).join(" | ")}</p> : null}

        <nav className={styles.tabs} aria-label="Google Analytics reports">
          {TABS.map((name) => (
            <button key={name} type="button" className={tab === name ? styles.active : ""} aria-current={tab === name ? "page" : undefined} onClick={() => setTab(name)}>
              {name === "Realtime" && <Radio size={14} aria-hidden />}{name}
            </button>
          ))}
        </nav>

        {tab === "Realtime" ? (
          <div className={styles.view}>
            <Panel title={`${realtime?.activeUsers ?? "—"} active users now`} action={
              <button type="button" className={styles.button} onClick={() => setPaused((v) => !v)}>
                {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />} {paused ? "Resume" : "Pause"} auto-refresh
              </button>}>
              <p className={styles.live} role="status"><span className={paused ? styles.dotOff : styles.dot} />{liveError || (realtime ? `Updated ${new Date(realtime.checkedAt).toLocaleTimeString()}` : "Waiting for a realtime report")}</p>
            </Panel>
            <WorldMap title="Realtime map" data={points(realtime?.countries)} live />
            <div className={styles.halves}>
              <Bars title="Active users by country" data={points(realtime?.countries)} />
              <Donut title="Active users by device" data={points(realtime?.devices)} />
            </div>
            <DataTable title="Live events" rows={realtime?.events ?? []} columns={["Event", "Count"]} />
          </div>
        ) : !report ? (
          <div className={styles.empty}><Flower2 className={loading ? styles.spin : ""} aria-hidden />{loading ? "Loading GA4 data…" : "No report yet. Check the property ID and permissions, then refresh."}</div>
        ) : (
          <div key={tab} className={styles.view}>
            <small className={styles.range}>{report.dateRange.startDate} to {report.dateRange.endDate} · property {report.propertyId}</small>
            {tab === "Overview" && (
              <>
                <div className={styles.cards}>
                  {SERIES.map(([key, label, Icon]) => (
                    <button key={key} type="button" className={`${styles.card} ${styles.pick} ${series === key ? styles.selected : ""}`} aria-pressed={series === key} onClick={() => setSeries(key)}>
                      <Icon size={18} aria-hidden /><span>{label}</span><strong>{num(m[key === "engaged" ? "engagedSessions" : key])}</strong>
                    </button>
                  ))}
                  {stats.map(([label, value, Icon]) => <article key={label} className={styles.card}><Icon size={18} aria-hidden /><span>{label}</span><strong>{value}</strong></article>)}
                </div>
                <div className={styles.split}>{trendPanel}<Donut title="Sessions by channel" data={sources} /></div>
                <WorldMap title="Visitors by country (click a bubble)" data={countries} selected={country} onPick={setCountry} />
                <div className={styles.halves}>
                  <Bars title="Top channel, country and page" data={[sources[0], countries[0], points(report.pages)[0]].filter(Boolean)} />
                  <Bars title="Visit to purchase" data={funnel} sorted />
                </div>
              </>
            )}
            {tab === "Acquisition" && (
              <>
                <div className={styles.halves}><Bars title="Sessions by channel" data={sources} /><Donut title="Users by channel" data={points(report.sources)} /></div>
                <DataTable title="Channels" rows={report.sources} columns={["Source", "Users", "Sessions"]} />
              </>
            )}
            {tab === "Engagement" && (
              <>
                {trendPanel}
                <div className={styles.halves}>
                  <Gauge title="Engagement rate" value={(m.engagementRate || 0) * 100} />
                  <Bars title="Visit to purchase" data={funnel} sorted />
                </div>
              </>
            )}
            {tab === "Audience" && (
              <>
                <div className={styles.halves}>
                  <Donut title="New and other active users" data={[{ name: "New", value: m.newUsers || 0 }, { name: "Other", value: Math.max(0, (m.activeUsers || 0) - (m.newUsers || 0)) }]} />
                  <Donut title="Users by device" data={devices} />
                </div>
                <DataTable title="Devices" rows={report.devices} columns={["Device", "Users", "Sessions"]} />
              </>
            )}
            {tab === "Geography" && (
              <>
                <WorldMap title="Visitors by country (click a bubble)" data={countries} selected={country} onPick={setCountry} />
                <div className={styles.halves}>
                  <Bars title="Users by country (click a bar)" data={countries.slice(0, 10)} onPick={setCountry} />
                  <Panel title={picked ? picked.dimensions[0] : "Country details"}>
                    <p>{picked
                      ? `${num(picked.metrics[0])} users and ${num(picked.metrics[1])} sessions, ${((picked.metrics[0] / (m.activeUsers || 1)) * 100).toFixed(1)}% of active users.`
                      : "Click a bubble or bar to see a country's share."}</p>
                  </Panel>
                </div>
                <DataTable title="Countries" rows={report.countries} columns={["Country", "Users", "Sessions"]} />
              </>
            )}
            {tab === "Pages" && <><Bars title="Most viewed pages" data={points(report.pages).slice(0, 8)} /><DataTable title="Pages" rows={report.pages} columns={["Page", "Views", "Users"]} /></>}
            {tab === "Revenue" && (
              <>
                <div className={styles.cards}>
                  {([["Revenue", money, Wallet], ["Purchases", num(m.purchases), ShoppingBag], ["Average order", `${report.currencyCode ?? ""} ${num(m.purchases ? (m.revenue || 0) / m.purchases : 0)}`, Target], ["Purchases per 100 sessions", num(conversion), MousePointerClick]] as Array<[string, string, Icon]>).map(([label, value, Icon]) => (
                    <article key={label} className={styles.card}><Icon size={18} aria-hidden /><span>{label}</span><strong>{value}</strong></article>
                  ))}
                </div>
                <Bars title="Visit to purchase" data={funnel} sorted />
                <p className={styles.alert}>Reconcile revenue with Stripe and Neon. Consent loss and attribution delays can cause differences.</p>
              </>
            )}
          </div>
        )}
      </div>
      <Landscape />
    </section>
  );
}

function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return <article className={styles.panel}><div className={styles.panelHeader}><h3>{title}</h3>{action}</div>{children}</article>;
}

function Trend({ data, series, onSeries }: { data: Array<Record<Series, number> & { date: string }>; series: Series; onSeries: (s: Series) => void }) {
  const [type, setType] = useState<(typeof CHARTS)[number]>("area");
  const Chart = { area: AreaChart, line: LineChart, bar: BarChart }[type];
  return (
    <Panel title="Daily trend" action={
      <div className={styles.segment}>
        <select className={styles.input} value={series} aria-label="Metric" onChange={(e) => onSeries(e.target.value as Series)}>
          {SERIES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        {CHARTS.map((c) => <button key={c} type="button" className={type === c ? styles.active : ""} aria-pressed={type === c} onClick={() => setType(c)}>{c}</button>)}
      </div>}>
      <ResponsiveContainer width="100%" height={280}>
        <Chart data={data}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" />
          <XAxis dataKey="date" minTickGap={24} />
          <YAxis width={48} />
          <Tooltip cursor={{ fill: "var(--primary-soft)" }} />
          {type === "area" ? <Area type="monotone" dataKey={series} stroke="var(--primary)" fill="var(--primary-glow)" dot={data.length < 3} />
            : type === "line" ? <Line type="monotone" dataKey={series} stroke="var(--secondary)" strokeWidth={2} dot={data.length < 3} />
            : <Bar dataKey={series} fill="var(--primary)" radius={[6, 6, 0, 0]} />}
        </Chart>
      </ResponsiveContainer>
    </Panel>
  );
}

function Donut({ title, data }: { title: string; data: Point[] }) {
  const slices = data.slice(0, 6).map((d, i) => ({ ...d, fill: COLORS[i] }));
  return (
    <Panel title={title}>
      {slices.some((s) => s.value) ? (
        <>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={slices} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3} stroke="var(--background)" />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <ul className={styles.legend}>
            {slices.map((s) => <li key={s.name}><svg viewBox="0 0 10 10" aria-hidden><circle cx="5" cy="5" r="5" fill={s.fill} /></svg>{s.name}: {num(s.value)}</li>)}
          </ul>
        </>
      ) : <p>No data for this range.</p>}
    </Panel>
  );
}

function Gauge({ title, value }: { title: string; value: number }) {
  const v = Math.min(100, Math.max(0, value));
  const slices = [{ name: "Engaged", value: v, fill: "var(--primary)" }, { name: "Rest", value: 100 - v, fill: "var(--primary-soft)" }];
  return (
    <Panel title={title}>
      <div className={styles.gauge}>
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie data={slices} dataKey="value" startAngle={180} endAngle={0} cy="90%" innerRadius="70%" outerRadius="100%" stroke="none" />
          </PieChart>
        </ResponsiveContainer>
        <strong>{v.toFixed(1)}%</strong>
      </div>
    </Panel>
  );
}

function Bars({ title, data, sorted, onPick }: { title: string; data: Point[]; sorted?: boolean; onPick?: (name: string) => void }) {
  const rows = (sorted ? data : [...data].sort((a, b) => b.value - a.value)).slice(0, 10);
  return (
    <Panel title={title}>
      {rows.length ? (
        <ResponsiveContainer width="100%" height={rows.length * 38 + 30}>
          <BarChart data={rows} layout="vertical">
            <XAxis type="number" />
            <YAxis type="category" dataKey="name" width={110} tickFormatter={(v: string) => (v.length > 15 ? `${v.slice(0, 14)}…` : v)} />
            <Tooltip cursor={{ fill: "var(--primary-soft)" }} />
            <Bar dataKey="value" fill="var(--primary)" radius={[0, 8, 8, 0]} className={onPick ? styles.clickable : ""} onClick={(_, i) => onPick?.(rows[i].name)} />
          </BarChart>
        </ResponsiveContainer>
      ) : <p>No data for this range.</p>}
    </Panel>
  );
}

function WorldMap({ title, data, live, selected, onPick }: { title: string; data: Point[]; live?: boolean; selected?: string; onPick?: (name: string) => void }) {
  const placed = data.filter((d) => d.value > 0 && GEO[d.name]);
  const max = Math.max(1, ...placed.map((d) => d.value));
  const unplaced = data.length - placed.length;
  return (
    <Panel title={title} action={<span className={styles.chip}><Globe2 size={14} aria-hidden />{data.length} countries</span>}>
      <svg className={styles.map} viewBox="0 0 360 180" role="img" aria-label={title}>
        {[0, 30, 60, 90, 120, 150, 180].map((y) => <line key={`h${y}`} className={styles.grid} x1="0" x2="360" y1={y} y2={y} />)}
        {Array.from({ length: 13 }, (_, i) => i * 30).map((x) => <line key={`v${x}`} className={styles.grid} x1={x} x2={x} y1="0" y2="180" />)}
        <line className={styles.equator} x1="0" x2="360" y1="90" y2="90" />
        {placed.map((d) => {
          const [lat, lon] = GEO[d.name];
          const r = 3 + 9 * Math.sqrt(d.value / max);
          return (
            <g key={d.name} className={`${styles.bubble} ${selected === d.name ? styles.bubbleOn : ""}`} transform={`translate(${lon + 180} ${90 - lat})`} onClick={() => onPick?.(d.name)}>
              {live && <circle className={styles.ping} r={r} />}
              <circle className={styles.bubbleCore} r={r} />
              <text y={r + 7} textAnchor="middle">{d.name}</text>
              <title>{`${d.name}: ${num(d.value)}`}</title>
            </g>
          );
        })}
      </svg>
      {!placed.length && <p>No locations to plot for this range.</p>}
      {unplaced > 0 && placed.length > 0 && <small className={styles.range}>{unplaced} countries are listed in the table but not plotted.</small>}
    </Panel>
  );
}

function DataTable({ title, rows, columns }: { title: string; rows: ReportRow[]; columns: string[] }) {
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [sort, setSort] = useState({ col: 1, desc: true });

  const filtered = rows
    .map((r) => columns.map((_, i) => (i === 0 ? r.dimensions[0] || "—" : r.metrics[i - 1] || 0)))
    .filter((r) => String(r[0]).toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => {
      const order = sort.col === 0 ? String(a[0]).localeCompare(String(b[0])) : Number(a[sort.col]) - Number(b[sort.col]);
      return sort.desc ? -order : order;
    });
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, pages);

  const exportCsv = () => {
    const cell = (v: unknown) => `"${String(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
    const csv = [columns, ...filtered].map((r) => r.map(cell).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = `analytics-${title.toLowerCase().replaceAll(" ", "-")}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <Panel title={title} action={<button type="button" className={styles.button} onClick={exportCsv}><Download size={16} aria-hidden /> Export CSV</button>}>
      <div className={styles.searchRow}>
        <input className={styles.input} type="search" value={filter} placeholder="Filter by name" aria-label={`Filter ${title}`} onChange={(e) => { setFilter(e.target.value); setPage(1); }} />
        <select className={styles.input} value={size} aria-label="Rows per page" onChange={(e) => { setSize(Number(e.target.value)); setPage(1); }}>
          {[10, 25, 50].map((n) => <option key={n} value={n}>{n} rows</option>)}
        </select>
      </div>
      <div className={styles.tableWrap}>
        <table>
          <thead>
            <tr>
              {columns.map((c, i) => (
                <th key={c} aria-sort={sort.col === i ? (sort.desc ? "descending" : "ascending") : "none"}>
                  <button type="button" onClick={() => { setSort({ col: i, desc: sort.col === i ? !sort.desc : true }); setPage(1); }}>
                    {c}{sort.col === i && (sort.desc ? <ArrowDown size={12} aria-hidden /> : <ArrowUp size={12} aria-hidden />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.slice((current - 1) * size, current * size).map((r, i) => (
              <tr key={`${r[0]}-${i}`}>{r.map((v, c) => <td key={columns[c]}>{typeof v === "number" ? num(v) : v}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={styles.pager}>
        <span>{filtered.length} rows, page {current} of {pages}</span>
        <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft size={18} aria-hidden /></button>
        <button type="button" aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight size={18} aria-hidden /></button>
      </div>
    </Panel>
  );
}

function Sky() {
  return (
    <svg className={styles.sky} viewBox="0 0 1200 300" preserveAspectRatio="xMidYMin slice" aria-hidden>
      <g className={styles.sun}><circle className={styles.glow} cx="1050" cy="80" r="70" /><circle className={styles.sunCore} cx="1050" cy="80" r="36" /></g>
      {[[120, 60], [560, 30], [820, 120]].map(([x, y]) => (
        <g key={x} className={styles.cloud}><path d={`M${x} ${y}c0-28 40-34 50-12 16-24 56-14 52 12 30-2 34 30 8 30H${x}c-28 0-28-30 0-30z`} /></g>
      ))}
      <g className={styles.birds}><path d="M300 100q10-10 20 0 10-10 20 0M350 125q8-8 16 0 8-8 16 0" /></g>
      {[80, 380, 700, 960, 1140].map((x, i) => (
        <g key={x} className={`${styles.fall} ${styles[`fall${i % 3}`]}`}><path d={`M${x} 0q18 4 14 22-18-2-14-22z`} /></g>
      ))}
    </svg>
  );
}

function Landscape() {
  return (
    <svg className={styles.landscape} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <path className={styles.hillFar} d="M0 130Q180 20 390 110T780 90T1200 80V220H0z" />
      <path className={styles.hillNear} d="M0 160Q260 90 520 150T1200 130V220H0z" />
      <g className={styles.tree}>
        <path className={styles.trunk} d="M250 165l6-60h10l6 60z" />
        <circle cx="260" cy="85" r="34" /><circle cx="235" cy="105" r="24" /><circle cx="287" cy="105" r="24" />
      </g>
      <path className={styles.water} d="M0 180q100-18 200 0t200 0 200 0 200 0 200 0 200 0 200 0 200 0V220H0z" />
      <path className={styles.waterDeep} d="M0 196q100-14 200 0t200 0 200 0 200 0 200 0 200 0 200 0 200 0V220H0z" />
      <g className={styles.rocks}><ellipse cx="900" cy="180" rx="36" ry="12" /><ellipse cx="902" cy="162" rx="26" ry="9" /><ellipse cx="899" cy="149" rx="17" ry="7" /></g>
      <g className={styles.lotus}>
        {[-1, 0, 1].map((k) => <path key={k} d={`M${1010 + k * 26} 190q-12-18 0-30 12 12 0 30z`} />)}
      </g>
      <ellipse className={styles.rocks} cx="600" cy="180" rx="62" ry="12" />
      <g className={styles.fireflies}>
        {[[180, 120], [430, 100], [760, 110], [1080, 125]].map(([x, y], i) => <circle key={x} className={styles[`fly${i % 2}`]} cx={x} cy={y} r="3" />)}
      </g>
      <g className={styles.yogi}>
        <circle className={styles.aura} cx="600" cy="138" r="52" />
        <circle className={styles.auraRing} cx="600" cy="138" r="52" />
        <path className={styles.robe} d="M556 176q14-24 30-18l-2-30q16-12 32 0l-2 30q16-6 30 18-44 12-88 0z" />
        <circle className={styles.skin} cx="600" cy="108" r="13" />
      </g>
    </svg>
  );
}