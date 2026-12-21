"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, ExternalLink, Eye, FileText, Flower2, Globe, LayoutDashboard, Leaf, Map as MapIcon, MonitorSmartphone, MousePointerClick, Percent, RefreshCw, Search, ShieldCheck, Target } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import styles from "./SearchConsoleDashboard.module.css";

type Metric = "clicks" | "impressions" | "ctr" | "position";
type Row = { name?: string; date?: string } & Partial<Record<Metric, number>>;
type StatusData = { status: string; message: string; portalUrl: string };
type Report = { dateRange: { startDate: string; endDate: string }; metrics: Record<Metric, number>; queries: Row[]; pages: Row[]; countries: Row[]; devices: Row[]; trend: Row[] };

const RANGES = [["1", "1 day"], ["7", "7 days"], ["30", "30 days"], ["90", "90 days"], ["all", "All"]];
const TABS = [
  ["Overview", LayoutDashboard], ["Performance", Activity], ["Queries", Search], ["Pages", FileText],
  ["Countries", Globe], ["Devices", MonitorSmartphone], ["URL Inspection", ShieldCheck], ["Sitemaps", MapIcon],
] as const;
const METRICS = [
  ["clicks", "Clicks", MousePointerClick], ["impressions", "Impressions", Eye],
  ["ctr", "Average CTR", Percent], ["position", "Average position", Target],
] as const;
const COUNTRIES: Record<string, string> = { ind: "India", usa: "United States", gbr: "United Kingdom", are: "UAE", can: "Canada", aus: "Australia", sgp: "Singapore", deu: "Germany", npl: "Nepal" };
const COLORS = ["var(--primary)", "var(--accent)", "var(--water)", "var(--rock)"];
const PAGE_SIZE = 10;

const format = (key: string, value: unknown) => {
  if (typeof value !== "number") return String(value || "—");
  if (key === "ctr") return `${(value * 100).toFixed(2)}%`;
  return key === "position" ? value.toFixed(1) : value.toLocaleString();
};

export default function SearchConsoleDashboard() {
  const [tab, setTab] = useState("Overview");
  const [range, setRange] = useState("30");
  const [metric, setMetric] = useState<Metric>("clicks");
  const [status, setStatus] = useState<StatusData | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const options: RequestInit = { cache: "no-store", signal };
      const [statusRes, reportRes] = await Promise.all([
        fetch("/api/admin/search-console/status", options),
        fetch(`/api/admin/search-console/overview?range=${range}`, options),
      ]);
      const [statusJson, reportJson] = await Promise.all([statusRes.json(), reportRes.json()]);
      setStatus(statusJson);
      setReport(reportRes.ok ? reportJson : null);
      if (!reportRes.ok) setError(reportJson.error || "Search Console report unavailable.");
    } catch (reason) {
      if (signal?.aborted) return;
      setReport(null);
      setError(reason instanceof Error ? reason.message : "Search Console report unavailable.");
    }
    if (!signal?.aborted) setLoading(false);
  }, [range]);

  useEffect(() => {
    const controller = new AbortController();
    const id = window.setTimeout(() => void load(controller.signal), 0);
    return () => { window.clearTimeout(id); controller.abort(); };
  }, [load]);

  const countries = (report?.countries ?? [])
    .map((r) => ({ ...r, name: COUNTRIES[r.name?.toLowerCase() ?? ""] ?? r.name?.toUpperCase() }))
    .sort((a, b) => (b.clicks ?? 0) - (a.clicks ?? 0));
  const devices = (report?.devices ?? []).map((r, i) => ({ ...r, fill: COLORS[i % COLORS.length] }));
  const metricLabel = METRICS.find(([key]) => key === metric)![1];

  return (
    <section className={styles.shell}>
      <Sky />
      <div className={styles.content}>
        <header className={styles.header}>
          <div>
            <h2><Flower2 aria-hidden /> Google Search Console</h2>
            <p>See how seekers find your meditation courses.</p>
          </div>
          <div className={styles.actions}>
            <div className={styles.segment} role="group" aria-label="Date range">
              {RANGES.map(([value, label]) => (
                <button key={value} type="button" className={range === value ? styles.active : ""} aria-pressed={range === value} onClick={() => setRange(value)}>{label}</button>
              ))}
            </div>
            <button className={styles.button} type="button" onClick={() => void load()} disabled={loading}>
              <RefreshCw size={16} className={loading ? styles.spin : ""} /> Refresh
            </button>
          </div>
        </header>

        {status && (
          <div className={styles.status}>
            <Leaf className={status.status === "Connected" ? styles.ok : styles.warn} />
            <div><strong>{status.status}</strong><span>{status.message}</span></div>
            <a href={status.portalUrl} target="_blank" rel="noreferrer">Open Search Console <ExternalLink size={14} /></a>
          </div>
        )}
        {error && <p className={styles.alert} role="alert">{error}</p>}

        <nav className={styles.tabs} aria-label="Search Console reports">
          {TABS.map(([name, Icon]) => (
            <button key={name} type="button" className={tab === name ? styles.active : ""} aria-current={tab === name ? "page" : undefined} onClick={() => setTab(name)}>
              <Icon size={16} /> {name}
            </button>
          ))}
        </nav>

        {tab === "URL Inspection" ? <Inspector /> : tab === "Sitemaps" ? (
          <Panel title="Sitemaps">
            <p>Check submitted sitemaps and their status in the official report.</p>
            <a className={styles.button} href="https://search.google.com/search-console/sitemaps" target="_blank" rel="noreferrer">Open sitemap report <ExternalLink size={14} /></a>
          </Panel>
        ) : !report ? (
          <div className={styles.empty}><Flower2 className={loading ? styles.spin : ""} />{loading ? "Loading Search Console data…" : "No report yet. Check configuration and permissions, then refresh."}</div>
        ) : (
          <div key={tab} className={styles.view}>
            {tab === "Overview" && (
              <>
                <div className={styles.cards}>
                  {METRICS.map(([key, label, Icon]) => (
                    <button key={key} type="button" className={`${styles.card} ${metric === key ? styles.selected : ""}`} aria-pressed={metric === key} onClick={() => setMetric(key)}>
                      <span><Icon size={18} /> {label}</span>
                      <strong>{format(key, report.metrics[key])}</strong>
                      <small>{report.dateRange.startDate} to {report.dateRange.endDate}</small>
                    </button>
                  ))}
                </div>
                <div className={styles.split}>
                  <Trend title={`${metricLabel} by day`} data={report.trend} metric={metric} />
                  <Devices data={devices} />
                </div>
                <div className={styles.split}>
                  <TopBars title="Top queries by clicks" rows={report.queries} />
                  <TopBars title="Top countries by clicks" rows={countries} />
                </div>
              </>
            )}
            {tab === "Performance" && (
              <div className={styles.halves}>
                {METRICS.map(([key, label]) => <Trend key={key} title={label} data={report.trend} metric={key} />)}
              </div>
            )}
            {tab === "Queries" && <DataTable title="Search queries" rows={report.queries} />}
            {tab === "Pages" && <DataTable title="Pages" rows={report.pages} />}
            {tab === "Countries" && (
              <>
                <TopBars title="Clicks by country" rows={countries} limit={10} />
                <DataTable title="All countries" rows={countries} />
              </>
            )}
            {tab === "Devices" && (
              <div className={styles.halves}>
                <Devices data={devices} />
                <TopBars title="Impressions by device" rows={devices} metric="impressions" />
              </div>
            )}
          </div>
        )}
      </div>
      <Landscape />
    </section>
  );
}

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <article className={styles.panel}>
      <div className={styles.panelHeader}><h3>{title}</h3>{action}</div>
      {children}
    </article>
  );
}

function Trend({ title, data, metric }: { title: string; data: Row[]; metric: Metric }) {
  const Chart = metric === "clicks" || metric === "impressions" ? AreaChart : LineChart;
  return (
    <Panel title={title}>
      <ResponsiveContainer width="100%" height={260}>
        <Chart data={data}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" />
          <XAxis dataKey="date" minTickGap={24} />
          <YAxis width={48} reversed={metric === "position"} tickFormatter={(v: number) => format(metric, v)} />
          <Tooltip formatter={(v) => format(metric, Number(v))} />
          {Chart === AreaChart
            ? <Area type="monotone" dataKey={metric} stroke="var(--primary)" strokeWidth={2} fill="var(--primary-glow)" dot={data.length < 3} />
            : <Line type="monotone" dataKey={metric} stroke="var(--secondary)" strokeWidth={2} dot={data.length < 3} />}
        </Chart>
      </ResponsiveContainer>
    </Panel>
  );
}

function Devices({ data }: { data: Array<Row & { fill: string }> }) {
  return (
    <Panel title="Clicks by device">
      {data.length ? (
        <>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={data} dataKey="clicks" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3} stroke="var(--background)" />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <ul className={styles.legend}>
            {data.map((r, i) => (
              <li key={r.name}><svg viewBox="0 0 10 10" aria-hidden><circle cx="5" cy="5" r="5" fill={COLORS[i % COLORS.length]} /></svg>{r.name}: {format("clicks", r.clicks ?? 0)}</li>
            ))}
          </ul>
        </>
      ) : <p>No device data for this range.</p>}
    </Panel>
  );
}

function TopBars({ title, rows, metric = "clicks", limit = 6 }: { title: string; rows: Row[]; metric?: Metric; limit?: number }) {
  const data = [...rows].sort((a, b) => (b[metric] ?? 0) - (a[metric] ?? 0)).slice(0, limit);
  return (
    <Panel title={title}>
      {data.length ? (
        <ResponsiveContainer width="100%" height={data.length * 38 + 30}>
          <BarChart data={data} layout="vertical">
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="name" width={110} tickFormatter={(v: string) => (v.length > 15 ? `${v.slice(0, 14)}…` : v)} />
            <Tooltip cursor={{ fill: "var(--primary-soft)" }} />
            <Bar dataKey={metric} fill="var(--primary)" radius={[0, 8, 8, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ) : <p>No data for this range.</p>}
    </Panel>
  );
}

function DataTable({ title, rows }: { title: string; rows: Row[] }) {
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: "name" | Metric; desc: boolean }>({ key: "clicks", desc: true });
  const columns = ["name", "clicks", "impressions", "ctr", "position"] as const;

  const filtered = rows
    .filter((r) => (r.name ?? "").toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => {
      const order = sort.key === "name" ? (a.name ?? "").localeCompare(b.name ?? "") : (a[sort.key] ?? 0) - (b[sort.key] ?? 0);
      return sort.desc ? -order : order;
    });
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);

  const exportCsv = () => {
    const cell = (v: unknown) => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
    const csv = [columns, ...filtered.map((r) => columns.map((c) => r[c]))].map((row) => row.map(cell).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = `search-console-${title.toLowerCase().replaceAll(" ", "-")}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <Panel title={title} action={<button type="button" className={styles.button} onClick={exportCsv}><Download size={16} /> Export CSV</button>}>
      <input className={styles.input} type="search" value={filter} placeholder="Filter by name" aria-label={`Filter ${title}`} onChange={(e) => { setFilter(e.target.value); setPage(1); }} />
      <div className={styles.tableWrap}>
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c} aria-sort={sort.key === c ? (sort.desc ? "descending" : "ascending") : "none"}>
                  <button type="button" onClick={() => { setSort({ key: c, desc: sort.key === c ? !sort.desc : true }); setPage(1); }}>
                    {c}{sort.key === c && (sort.desc ? <ArrowDown size={12} /> : <ArrowUp size={12} />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((r, i) => (
              <tr key={`${r.name}-${i}`}>{columns.map((c) => <td key={c}>{format(c, r[c])}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={styles.pager}>
        <span>{filtered.length} rows, page {current} of {pages}</span>
        <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft size={18} /></button>
        <button type="button" aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight size={18} /></button>
      </div>
    </Panel>
  );
}

function Inspector() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<unknown>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const inspect = async () => {
    setMessage("");
    setResult(null);
    if (!url.startsWith("https://www.samachitta.com/")) return setMessage("Enter a public https://www.samachitta.com URL.");
    setBusy(true);
    try {
      const response = await fetch("/api/admin/search-console/inspection", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      const json = await response.json();
      if (response.ok) setResult(json.result);
      else setMessage(json.error || "URL inspection failed.");
    } catch {
      setMessage("URL inspection failed. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <Panel title="Inspect a public URL">
      <div className={styles.searchRow}>
        <input className={styles.input} type="url" value={url} aria-label="URL to inspect" placeholder="https://www.samachitta.com/courses/…" onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !busy && void inspect()} />
        <button type="button" className={styles.button} disabled={busy} onClick={() => void inspect()}><Search size={16} /> {busy ? "Inspecting" : "Inspect"}</button>
      </div>
      {message && <p className={styles.alert} role="alert">{message}</p>}
      {result ? <pre>{JSON.stringify(result, null, 2)}</pre> : <p>Inspection is read-only and rate-limited, so use it selectively.</p>}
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
      {[80, 380, 700, 960, 1140].map((x) => (
        <g key={x} className={styles.fall}><path d={`M${x} 0q18 4 14 22-18-2-14-22z`} /></g>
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
      <ellipse className={styles.rocks} cx="600" cy="180" rx="62" ry="12" />
      <g className={styles.yogi}>
        <circle className={styles.aura} cx="600" cy="138" r="52" />
        <path className={styles.robe} d="M556 176q14-24 30-18l-2-30q16-12 32 0l-2 30q16-6 30 18-44 12-88 0z" />
        <circle className={styles.skin} cx="600" cy="108" r="13" />
      </g>
    </svg>
  );
}