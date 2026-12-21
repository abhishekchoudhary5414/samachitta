"use client";

import { useCallback, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import {
  Activity, ArrowDown, ArrowUp, Boxes, Braces, Building2, ChevronLeft, ChevronRight, CheckCircle2, CircleAlert, Download, ExternalLink,
  Flower2, GitBranch, LayoutDashboard, Link2, Pause, Play, Radio, RefreshCw, Search, ShieldCheck, Target, Users, X,
} from "lucide-react";
import { Bar, BarChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import styles from "./GoogleAnalyticsAdminDashboard.module.css";

type Row = Record<string, unknown>;
type Icon = ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
type StatusData = { status: string; message: string; portalUrl: string };
type Data = { accounts?: Row[]; property?: Row | null; streams?: Row[]; keyEvents?: Row[]; customDimensions?: Row[]; customMetrics?: Row[] };
type Point = { name: string; value: number };
type Col = [label: string, get: (r: Row) => unknown];
type Facet = [label: string, get: (r: Row) => string];
type View = { icon: Icon; rows: (d: Data) => Row[]; cols: Col[]; facets: Facet[] };

const f = (field: string): ((r: Row) => unknown) => (r) => r[field];
const s = (field: string): ((r: Row) => string) => (r) => String(r[field] || "—");
const id = (r: Row) => String(r.name || "—").split("/").pop();
const day = (field: string) => (r: Row) => (r[field] ? new Date(String(r[field])).toLocaleDateString() : "—");
const web = (field: string) => (r: Row) => (r.webStreamData as Row | undefined)?.[field];

const VIEWS: Record<string, View> = {
  Accounts: { icon: Building2, rows: (d) => d.accounts ?? [], cols: [["Name", f("displayName")], ["ID", id], ["Created", day("createTime")], ["Updated", day("updateTime")]], facets: [] },
  Properties: { icon: Boxes, rows: (d) => (d.property ? [d.property] : []), cols: [["Name", f("displayName")], ["ID", id], ["Timezone", f("timeZone")], ["Currency", f("currencyCode")], ["Industry", f("industryCategory")]], facets: [] },
  "Data Streams": { icon: Radio, rows: (d) => d.streams ?? [], cols: [["Name", f("displayName")], ["Type", f("type")], ["ID", id], ["Website", web("defaultUri")], ["Measurement ID", web("measurementId")]], facets: [["Type", s("type")]] },
  "Key Events": { icon: Target, rows: (d) => d.keyEvents ?? [], cols: [["Name", f("displayName")], ["Event", f("eventName")], ["Counting", f("countingMethod")], ["ID", id]], facets: [["Counting", s("countingMethod")]] },
  "Custom Dimensions": { icon: Braces, rows: (d) => d.customDimensions ?? [], cols: [["Name", f("displayName")], ["Parameter", f("parameterName")], ["Scope", f("scope")], ["Description", f("description")]], facets: [["Scope", s("scope")]] },
  "Custom Metrics": { icon: Activity, rows: (d) => d.customMetrics ?? [], cols: [["Name", f("displayName")], ["Parameter", f("parameterName")], ["Scope", f("scope")], ["Unit", f("measurementUnit")]], facets: [["Scope", s("scope")]] },
};
// Areas the overview API does not return; they need separate Google Analytics Admin endpoints.
const NOT_EXPOSED: Record<string, [Icon, string]> = {
  "Attribution Settings": [GitBranch, "Attribution models and lookback windows"],
  Audiences: [Users, "Audience definitions"],
  "Product Links": [Link2, "Links to Google Ads, BigQuery, Search Console and more"],
};
const TABS: Array<[string, Icon]> = [
  ["Overview", LayoutDashboard], ...Object.entries(VIEWS).map(([n, v]): [string, Icon] => [n, v.icon]),
  ...Object.entries(NOT_EXPOSED).map(([n, [i]]): [string, Icon] => [n, i]), ["Configuration Diagnostics", ShieldCheck],
];
const RANGES = [["1", "1 day"], ["7", "7 days"], ["30", "30 days"], ["90", "90 days"], ["all", "All"]];
const COLORS = ["var(--primary)", "var(--accent)", "var(--water)", "var(--rock)", "var(--secondary)", "var(--trunk)"];

const count = (rows: Row[] = [], get: (r: Row) => string): Point[] => {
  const map = new Map<string, number>();
  rows.forEach((r) => map.set(get(r), (map.get(get(r)) || 0) + 1));
  return [...map].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
};
const show = (v: unknown) => (v === undefined || v === null || v === "" ? "—" : typeof v === "object" ? JSON.stringify(v) : String(v));
const changed = (r: Row) => Date.parse(String(r.updateTime || r.createTime || ""));

export default function GoogleAnalyticsAdminDashboard() {
  const [active, setActive] = useState("Overview");
  const [range, setRange] = useState("all");
  const [status, setStatus] = useState<StatusData | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [auto, setAuto] = useState(false);
  const [updated, setUpdated] = useState<Date | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const options: RequestInit = { cache: "no-store", signal };
      const [sr, rr] = await Promise.all([fetch("/api/admin/google-analytics-admin/status", options), fetch("/api/admin/google-analytics-admin/overview", options)]);
      const [sd, rd] = await Promise.all([sr.json(), rr.json()]);
      setStatus(sd);
      if (rr.ok) { setData(rd); setUpdated(new Date()); } else setError(rd.error || "Analytics Admin data unavailable.");
    } catch (e) {
      if (signal?.aborted) return;
      setError(e instanceof Error ? e.message : "Analytics Admin data unavailable.");
    }
    if (!signal?.aborted) setLoading(false);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const t = window.setTimeout(() => void load(controller.signal), 0);
    return () => { window.clearTimeout(t); controller.abort(); };
  }, [load]);

  useEffect(() => {
    if (!auto) return;
    const t = window.setInterval(() => { if (!document.hidden) void load(); }, 60000);
    return () => window.clearInterval(t);
  }, [auto, load]);

  const connected = status?.status === "Connected";
  // Items with a created/updated date are filtered by it; items without one are always kept.
  const since = useMemo(() => (range === "all" || !updated ? 0 : updated.getTime() - Number(range) * 86400000), [range, updated]);
  const rowsOf = useCallback((name: string) => (data ? VIEWS[name].rows(data) : []).filter((r) => !since || !(changed(r) < since)), [data, since]);

  const checks = useMemo(() => {
    const streams = data?.streams ?? [];
    const events = data?.keyEvents ?? [];
    return [
      { label: "Analytics Admin connected", ok: connected, hint: "Check API credentials and property access." },
      { label: "Property found", ok: Boolean(data?.property), hint: "No GA4 property was returned." },
      { label: "Web data stream exists", ok: streams.some((r) => r.type === "WEB_DATA_STREAM"), hint: "Add a web data stream for your website." },
      { label: "Measurement ID present", ok: streams.some((r) => web("measurementId")(r)), hint: "A web stream with a measurement ID is needed for the site tag." },
      { label: "Key events configured", ok: events.length > 0, hint: "Mark important events such as purchases as key events." },
      { label: "Purchase key event marked", ok: events.some((r) => r.eventName === "purchase"), hint: "Mark the purchase event as a key event to track course sales." },
      { label: "Custom dimensions defined", ok: (data?.customDimensions ?? []).length > 0, hint: "Optional: register custom dimensions for richer reports." },
      { label: "Currency and timezone set", ok: Boolean(data?.property?.currencyCode && data?.property?.timeZone), hint: "Set both so revenue and dates report correctly." },
    ];
  }, [connected, data]);
  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);

  const cards: Array<[string, number, Icon]> = Object.entries(VIEWS).map(([name, v]) => [name, rowsOf(name).length, v.icon]);
  const months = count([...rowsOf("Accounts"), ...rowsOf("Properties"), ...rowsOf("Data Streams"), ...rowsOf("Key Events")].filter((r) => r.createTime), (r) => String(r.createTime).slice(0, 7)).sort((a, b) => a.name.localeCompare(b.name));
  const view = VIEWS[active];
  const info = NOT_EXPOSED[active];
  const InfoIcon = info?.[0] ?? LayoutDashboard;
  const property = data?.property;

  return (
    <section className={styles.shell}>
      <Sky />
      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.title}>
            <h2><Flower2 aria-hidden /> Google Analytics Admin</h2>
            <p>Read-only configuration evidence for accounts, properties, streams and definitions.</p>
          </div>
          <div className={styles.actions}>
            <div className={styles.segment} role="group" aria-label="Changed within">
              {RANGES.map(([value, label]) => (
                <button key={value} type="button" className={range === value ? styles.active : ""} aria-pressed={range === value} onClick={() => setRange(value)}>{label}</button>
              ))}
            </div>
            <button type="button" className={styles.button} aria-pressed={auto} onClick={() => setAuto((v) => !v)}>
              {auto ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />} Auto-refresh
            </button>
            <button type="button" className={styles.button} disabled={loading} onClick={() => void load()}>
              <RefreshCw size={16} className={loading ? styles.spin : ""} aria-hidden /> {loading ? "Refreshing" : "Refresh"}
            </button>
          </div>
        </header>

        {status && (
          <div className={styles.status}>
            {connected ? <CheckCircle2 className={styles.ok} size={20} aria-hidden /> : <CircleAlert className={styles.warn} size={20} aria-hidden />}
            <div><strong>{status.status}</strong><span>{status.message}</span></div>
            <a href={status.portalUrl} target="_blank" rel="noreferrer">Open Analytics Admin <ExternalLink size={14} aria-hidden /></a>
          </div>
        )}
        {error && <p className={styles.alert} role="alert">{error}</p>}

        <nav className={styles.tabs} aria-label="Analytics Admin reports">
          {TABS.map(([name, Icon]) => (
            <button key={name} type="button" className={active === name ? styles.active : ""} aria-current={active === name ? "page" : undefined} onClick={() => setActive(name)}>
              <Icon size={15} aria-hidden />{name}
            </button>
          ))}
        </nav>

        {!data ? (
          <div className={styles.empty}><Flower2 className={loading ? styles.spin : ""} aria-hidden />{loading ? "Loading Analytics Admin configuration…" : "No Analytics Admin configuration is available."}</div>
        ) : (
          <div key={active} className={styles.view}>
            <small className={styles.muted}>{updated && `Updated ${updated.toLocaleTimeString()}. `}{range !== "all" && "Showing items created or changed in this range; items without dates are always shown."}</small>

            {active === "Overview" && (
              <>
                <div className={styles.cards}>
                  {cards.map(([label, value, Icon]) => (
                    <button key={label} type="button" className={styles.card} onClick={() => setActive(label)}>
                      <Icon size={18} aria-hidden /><span>{label}</span><strong>{value}</strong>
                    </button>
                  ))}
                </div>
                <div className={styles.split}>
                  <Panel title="Property">
                    <dl className={styles.kv}>
                      {[["Name", property?.displayName], ["ID", property && id(property)], ["Timezone", property?.timeZone], ["Currency", property?.currencyCode], ["Industry", property?.industryCategory]].map(([k, v]) => (
                        <div key={String(k)}><dt>{String(k)}</dt><dd>{show(v)}</dd></div>
                      ))}
                    </dl>
                  </Panel>
                  <Gauge title="Setup health" value={score} />
                </div>
                <div className={styles.halves}>
                  <Donut title="Data streams by type" data={count(rowsOf("Data Streams"), s("type"))} />
                  <Donut title="Key events by counting method" data={count(rowsOf("Key Events"), s("countingMethod"))} />
                </div>
                <div className={styles.halves}>
                  <Donut title="Custom dimensions by scope" data={count(rowsOf("Custom Dimensions"), s("scope"))} />
                  <Bars title="Custom metrics by scope" data={count(rowsOf("Custom Metrics"), s("scope"))} />
                </div>
                <Bars title="Configuration created by month" data={months} />
              </>
            )}

            {view && <DataTable key={active} title={active} view={view} rows={rowsOf(active)} />}

            {info && (
              <Panel title={active}>
                <div className={styles.note}>
                  <InfoIcon size={28} aria-hidden />
                  <p>{info[1]} are not returned by the overview API, so there is nothing to list here. View them in Google Analytics Admin
                    {status?.portalUrl && <> via <a href={status.portalUrl} target="_blank" rel="noreferrer">Open Analytics Admin</a></>}.</p>
                </div>
              </Panel>
            )}

            {active === "Configuration Diagnostics" && (
              <Panel title="Configuration diagnostics" action={<span className={styles.chip}>{score}% healthy</span>}>
                <ul className={styles.checks}>
                  {checks.map((c) => (
                    <li key={c.label} className={c.ok ? styles.pass : styles.fail}>
                      {c.ok ? <CheckCircle2 size={20} aria-hidden /> : <CircleAlert size={20} aria-hidden />}
                      <div><strong>{c.label}</strong>{!c.ok && <span>{c.hint}</span>}</div>
                    </li>
                  ))}
                </ul>
              </Panel>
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

function Donut({ title, data }: { title: string; data: Point[] }) {
  const slices = data.slice(0, 6).map((d, i) => ({ ...d, fill: COLORS[i] }));
  return (
    <Panel title={title}>
      {slices.length ? (
        <>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={slices} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3} stroke="var(--background)" />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <ul className={styles.legend}>
            {slices.map((d) => <li key={d.name}><svg viewBox="0 0 10 10" aria-hidden><circle cx="5" cy="5" r="5" fill={d.fill} /></svg>{d.name}: {d.value}</li>)}
          </ul>
        </>
      ) : <p>No data yet.</p>}
    </Panel>
  );
}

function Bars({ title, data }: { title: string; data: Point[] }) {
  const rows = data.slice(0, 8);
  return (
    <Panel title={title}>
      {rows.length ? (
        <ResponsiveContainer width="100%" height={rows.length * 38 + 30}>
          <BarChart data={rows} layout="vertical">
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="name" width={110} tickFormatter={(v: string) => (v.length > 15 ? `${v.slice(0, 14)}…` : v)} />
            <Tooltip cursor={{ fill: "var(--primary-soft)" }} />
            <Bar dataKey="value" fill="var(--primary)" radius={[0, 8, 8, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ) : <p>No data yet.</p>}
    </Panel>
  );
}

function Gauge({ title, value }: { title: string; value: number }) {
  const slices = [{ name: "Healthy", value, fill: "var(--primary)" }, { name: "Remaining", value: 100 - value, fill: "var(--primary-soft)" }];
  return (
    <Panel title={title}>
      <div className={styles.gauge}>
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie data={slices} dataKey="value" startAngle={180} endAngle={0} cy="90%" innerRadius="70%" outerRadius="100%" stroke="none" />
          </PieChart>
        </ResponsiveContainer>
        <strong>{value}%</strong>
      </div>
    </Panel>
  );
}

function DataTable({ title, view, rows }: { title: string; view: View; rows: Row[] }) {
  const { cols, facets } = view;
  const [filter, setFilter] = useState("");
  const [facetValues, setFacetValues] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [sort, setSort] = useState({ col: 0, desc: false });
  const [open, setOpen] = useState<Row | null>(null);

  const filtered = rows
    .filter((r) => cols.some(([, get]) => show(get(r)).toLowerCase().includes(filter.toLowerCase())))
    .filter((r) => facets.every(([label, get]) => !facetValues[label] || get(r) === facetValues[label]))
    .sort((a, b) => {
      const order = show(cols[sort.col][1](a)).localeCompare(show(cols[sort.col][1](b)), undefined, { numeric: true });
      return sort.desc ? -order : order;
    });
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, pages);

  const exportCsv = () => {
    const cell = (v: unknown) => `"${show(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
    const csv = [cols.map(([l]) => l), ...filtered.map((r) => cols.map(([, get]) => get(r)))].map((r) => r.map(cell).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = `analytics-admin-${title.toLowerCase().replaceAll(" ", "-")}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <Panel title={`${title} (${rows.length})`} action={<button type="button" className={styles.button} onClick={exportCsv}><Download size={16} aria-hidden /> Export CSV</button>}>
      <div className={styles.searchRow}>
        <label className={styles.search}>
          <Search size={16} aria-hidden />
          <input type="search" value={filter} placeholder="Search…" aria-label={`Search ${title}`} onChange={(e) => { setFilter(e.target.value); setPage(1); }} />
        </label>
        {facets.map(([label, get]) => (
          <select key={label} className={styles.input} aria-label={`Filter by ${label}`} value={facetValues[label] || ""} onChange={(e) => { setFacetValues({ ...facetValues, [label]: e.target.value }); setPage(1); }}>
            <option value="">All {label.toLowerCase()}s</option>
            {[...new Set(rows.map(get))].sort().map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        ))}
        <select className={styles.input} value={size} aria-label="Rows per page" onChange={(e) => { setSize(Number(e.target.value)); setPage(1); }}>
          {[10, 25, 50].map((n) => <option key={n} value={n}>{n} rows</option>)}
        </select>
      </div>
      {filtered.length ? (
        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                {cols.map(([label], i) => (
                  <th key={label} aria-sort={sort.col === i ? (sort.desc ? "descending" : "ascending") : "none"}>
                    <button type="button" onClick={() => { setSort({ col: i, desc: sort.col === i ? !sort.desc : false }); setPage(1); }}>
                      {label}{sort.col === i && (sort.desc ? <ArrowDown size={12} aria-hidden /> : <ArrowUp size={12} aria-hidden />)}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice((current - 1) * size, current * size).map((r, i) => (
                <tr key={i} className={styles.clickable} tabIndex={0} aria-label="Show details" onClick={() => setOpen(r)} onKeyDown={(e) => { if (e.key === "Enter") setOpen(r); }}>
                  {cols.map(([label, get]) => <td key={label}>{show(get(r))}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className={styles.muted}>No rows for this view or date range.</p>}
      <div className={styles.pager}>
        <span>{filtered.length} rows, page {current} of {pages}</span>
        <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft size={18} aria-hidden /></button>
        <button type="button" aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight size={18} aria-hidden /></button>
      </div>
      {open && (
        <div className={styles.detail}>
          <div className={styles.panelHeader}>
            <h4>{show(open.displayName)}</h4>
            <button type="button" className={styles.iconButton} aria-label="Close details" onClick={() => setOpen(null)}><X size={16} aria-hidden /></button>
          </div>
          <dl className={styles.kv}>
            {Object.entries(open).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{show(v)}</dd></div>)}
          </dl>
        </div>
      )}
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