"use client";

import { useCallback, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import {
  ArrowDown, ArrowUp, Boxes, Braces, Building2, ChevronLeft, ChevronRight, CheckCircle2, CircleAlert, Download, ExternalLink,
  Flower2, History, Layers, Leaf, LayoutDashboard, Pause, Play, RefreshCw, Search, Settings, ShieldCheck, Tags, X, Zap,
} from "lucide-react";
import { Bar, BarChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import styles from "./GoogleTagManagerDashboard.module.css";

type Row = Record<string, unknown>;
type Icon = ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
type StatusData = { status: string; message: string; portalUrl: string };
type Data = { accounts?: Row[]; containers?: Row[]; workspaces?: Row[]; tags?: Row[]; triggers?: Row[]; variables?: Row[]; versions?: Row[]; matchedContainer?: unknown };
type ListKey = "accounts" | "containers" | "workspaces" | "tags" | "triggers" | "variables" | "versions";
type Point = { name: string; value: number };
type Col = [label: string, get: (r: Row) => unknown];
type Facet = [label: string, get: (r: Row) => string];
type View = { key: ListKey; icon: Icon; cols: Col[]; facets: Facet[] };

const f = (field: string): ((r: Row) => unknown) => (r) => r[field];
const s = (field: string): ((r: Row) => string) => (r) => String(r[field] || "—");
const yesNo = (field: string, yes: string, no: string) => (r: Row) => (r[field] ? yes : no);

const VIEWS: Record<string, View> = {
  Accounts: { key: "accounts", icon: Building2, cols: [["Name", f("name")], ["ID", f("accountId")], ["Path", f("path")]], facets: [] },
  Containers: { key: "containers", icon: Boxes, cols: [["Name", f("name")], ["Public ID", f("publicId")], ["ID", f("containerId")], ["Type", f("containerType")], ["Domain", f("domainName")]], facets: [["Type", s("containerType")]] },
  Workspaces: { key: "workspaces", icon: Layers, cols: [["Name", f("name")], ["ID", f("workspaceId")], ["Description", f("description")], ["Path", f("path")]], facets: [] },
  Tags: { key: "tags", icon: Tags, cols: [["Name", f("name")], ["ID", f("tagId")], ["Type", f("type")], ["Status", yesNo("paused", "Paused", "Active")]], facets: [["Type", s("type")], ["Status", yesNo("paused", "Paused", "Active")]] },
  Triggers: { key: "triggers", icon: Zap, cols: [["Name", f("name")], ["ID", f("triggerId")], ["Type", f("type")]], facets: [["Type", s("type")]] },
  Variables: { key: "variables", icon: Braces, cols: [["Name", f("name")], ["ID", f("variableId")], ["Type", f("type")]], facets: [["Type", s("type")]] },
  Versions: { key: "versions", icon: History, cols: [["Name", f("name")], ["ID", f("containerVersionId")], ["Description", f("description")], ["Published", yesNo("published", "Yes", "No")]], facets: [["Published", yesNo("published", "Yes", "No")]] },
};
const TABS: Array<[string, Icon]> = [["Overview", LayoutDashboard], ...Object.entries(VIEWS).map(([n, v]): [string, Icon] => [n, v.icon]), ["Tracking Diagnostics", ShieldCheck], ["Settings", Settings]];
const COLORS = ["var(--primary)", "var(--accent)", "var(--water)", "var(--rock)", "var(--secondary)", "var(--trunk)"];
const GOOGLE_TAG_TYPES = ["googtag", "gaawc", "gaawe"];

const count = (rows: Row[] = [], get: (r: Row) => string): Point[] => {
  const map = new Map<string, number>();
  rows.forEach((r) => map.set(get(r), (map.get(get(r)) || 0) + 1));
  return [...map].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
};
const show = (v: unknown) => (v === undefined || v === null || v === "" ? "—" : typeof v === "object" ? JSON.stringify(v) : String(v));

export default function GoogleTagManagerDashboard() {
  const [active, setActive] = useState("Overview");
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
      const [sr, rr] = await Promise.all([fetch("/api/admin/google-tag-manager/status", options), fetch("/api/admin/google-tag-manager/overview", options)]);
      const [sd, rd] = await Promise.all([sr.json(), rr.json()]);
      setStatus(sd);
      if (rr.ok) { setData(rd); setUpdated(new Date()); } else setError(rd.error || "Tag Manager data unavailable.");
    } catch (e) {
      if (signal?.aborted) return;
      setError(e instanceof Error ? e.message : "Tag Manager data unavailable.");
    }
    if (!signal?.aborted) setLoading(false);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const id = window.setTimeout(() => void load(controller.signal), 0);
    return () => { window.clearTimeout(id); controller.abort(); };
  }, [load]);

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => { if (!document.hidden) void load(); }, 60000);
    return () => window.clearInterval(id);
  }, [auto, load]);

  const connected = status?.status === "Connected";
  const list = useCallback((key: ListKey) => data?.[key] ?? [], [data]);
  const view = VIEWS[active];

  const checks = useMemo(() => {
    const tags = list("tags");
    const paused = tags.filter((t) => t.paused).length;
    return [
      { label: "Tag Manager connected", ok: connected, hint: "Check API credentials and account access." },
      { label: "Website matches a container", ok: Boolean(data?.matchedContainer), hint: "No container matches this site's GTM ID." },
      { label: "Published version exists", ok: list("versions").some((v) => v.published), hint: "Publish a container version so tags go live." },
      { label: "Tags configured", ok: tags.length > 0, hint: "Add at least one tag." },
      { label: "Triggers configured", ok: list("triggers").length > 0, hint: "Tags need triggers to fire." },
      { label: "Variables defined", ok: list("variables").length > 0, hint: "Add variables for reusable values." },
      { label: "Google tag or GA4 tag present", ok: tags.some((t) => GOOGLE_TAG_TYPES.includes(String(t.type))), hint: "No Google tag or GA4 tag was found." },
      { label: "No paused tags", ok: paused === 0, hint: `${paused} tag(s) are paused.` },
    ];
  }, [connected, data, list]);
  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);

  const cards: Array<[string, number | string, Icon, string]> = [
    ...Object.entries(VIEWS).map(([name, v]): [string, number, Icon, string] => [name, list(v.key).length, v.icon, name]),
    ["Matched container", data?.matchedContainer ? "Yes" : "No", ShieldCheck, "Tracking Diagnostics"],
  ];

  return (
    <section className={styles.shell}>
      <Sky />
      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.title}>
            <h2><Flower2 aria-hidden /> Google Tag Manager</h2>
            <p>Read-only workspace configuration and published container monitoring.</p>
          </div>
          <div className={styles.actions}>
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
            <a href={status.portalUrl} target="_blank" rel="noreferrer">Open Tag Manager <ExternalLink size={14} aria-hidden /></a>
          </div>
        )}
        {error && <p className={styles.alert} role="alert">{error}</p>}

        <nav className={styles.tabs} aria-label="Tag Manager reports">
          {TABS.map(([name, Icon]) => (
            <button key={name} type="button" className={active === name ? styles.active : ""} aria-current={active === name ? "page" : undefined} onClick={() => setActive(name)}>
              <Icon size={15} aria-hidden />{name}
            </button>
          ))}
        </nav>

        {!data ? (
          <div className={styles.empty}><Flower2 className={loading ? styles.spin : ""} aria-hidden />{loading ? "Loading Tag Manager configuration…" : "No Tag Manager configuration is available."}</div>
        ) : (
          <div key={active} className={styles.view}>
            {updated && <small className={styles.muted}>Updated {updated.toLocaleTimeString()}</small>}

            {active === "Overview" && (
              <>
                <div className={styles.cards}>
                  {cards.map(([label, value, Icon, target]) => (
                    <button key={label} type="button" className={styles.card} onClick={() => setActive(target)}>
                      <Icon size={18} aria-hidden /><span>{label}</span><strong>{value}</strong>
                    </button>
                  ))}
                </div>
                <div className={styles.split}>
                  <Donut title="Tags by type" data={count(list("tags"), s("type"))} />
                  <Gauge title="Setup health" value={score} />
                </div>
                <div className={styles.halves}>
                  <Bars title="Triggers by type" data={count(list("triggers"), s("type"))} />
                  <Bars title="Variables by type" data={count(list("variables"), s("type"))} />
                </div>
                <div className={styles.halves}>
                  <Donut title="Tag status" data={count(list("tags"), yesNo("paused", "Paused", "Active"))} />
                  <Donut title="Versions published" data={count(list("versions"), yesNo("published", "Published", "Draft"))} />
                </div>
                <DataTable title="Containers" view={VIEWS.Containers} rows={list("containers")} />
              </>
            )}

            {view && <DataTable key={active} title={active} view={view} rows={list(view.key)} />}

            {active === "Tracking Diagnostics" && (
              <Panel title="Tracking diagnostics" action={<span className={styles.chip}>{score}% healthy</span>}>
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

            {active === "Settings" && (
              <Panel title="Connection settings">
                <dl className={styles.kv}>
                  {[["Status", status?.status], ["Message", status?.message], ["Access", "Read-only"], ["Matched container", data.matchedContainer ? "Yes" : "No"], ["Auto-refresh", auto ? "On (every 60s)" : "Off"], ["Portal", status?.portalUrl]].map(([k, v]) => (
                    <div key={k}><dt>{k}</dt><dd>{show(v)}</dd></div>
                  ))}
                </dl>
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
    link.download = `tag-manager-${title.toLowerCase().replaceAll(" ", "-")}.csv`;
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
      ) : <p className={styles.muted}>No configuration rows are exposed for this view.</p>}
      <div className={styles.pager}>
        <span>{filtered.length} rows, page {current} of {pages}</span>
        <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft size={18} aria-hidden /></button>
        <button type="button" aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight size={18} aria-hidden /></button>
      </div>
      {open && (
        <div className={styles.detail}>
          <div className={styles.panelHeader}>
            <h4>{show(open.name)}</h4>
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