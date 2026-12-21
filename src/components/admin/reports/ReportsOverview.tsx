"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Activity, BadgeDollarSign, BookOpen, ChevronLeft, ChevronRight, DollarSign, Download, Eye, Flower2, Globe, GraduationCap,
  Leaf, MousePointerClick, RefreshCw, Search, ShoppingBag, Tags, TrendingUp, Users, X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AdminCourseRow } from "@/components/admin/sections/AdminCourses";
import type { AdminOrderRow } from "@/components/admin/sections/AdminOrders";
import styles from "./ReportsOverview.module.css";

/* ---------- types & constants ---------- */
type Range = "1" | "7" | "30" | "90" | "all";
type Tab = "orders" | "courses";
type Metric = "both" | "views" | "clicks";
type Props = {
  stats: { totalCustomers: number; totalCourses: number; totalRevenueCents: number; totalEnrollments: number };
  courses: AdminCourseRow[];
  orders: AdminOrderRow[];
};
type InternalData = {
  kpis?: { totalVisitors?: number; totalSessions?: number; totalPageViews?: number };
  trafficOverTime?: Array<{ date: string; views: number; clicks: number }>;
  countries?: Array<{ country: string; visitors?: number; sessions?: number }>;
};
type CurrencyData = {
  currencies: Array<{ code: string; label: string; symbol: string }>;
  paidRevenueMinor: number; paidOrderCount: number; courseCatalogMinor: number; averageCourseMinor: number;
  gatewayVerifiedCount: number; source: string;
};

const RANGES: Array<{ value: Range; label: string; days: number | null }> = [
  { value: "1", label: "1D", days: 1 }, { value: "7", label: "7D", days: 7 }, { value: "30", label: "30D", days: 30 },
  { value: "90", label: "90D", days: 90 }, { value: "all", label: "All", days: null },
];
const FALLBACK_CURRENCIES = [
  { code: "USD", label: "US Dollar", symbol: "$" }, { code: "INR", label: "Indian Rupee", symbol: "₹" },
  { code: "EUR", label: "Euro", symbol: "€" }, { code: "GBP", label: "British Pound", symbol: "£" },
];
const STATUSES = ["PAID", "PENDING", "FAILED", "REFUNDED"];
const STATUS_COLOR: Record<string, string> = { PAID: "var(--primary)", PENDING: "var(--accent)", FAILED: "var(--water-deep)", REFUNDED: "var(--rock)" };
const PAGE_SIZES = [5, 10, 20, 50];
const HEADS: Record<Tab, string[]> = {
  orders: ["Order", "Customer", "Course", "Amount", "Status", "Date"],
  courses: ["Course", "Category", "Price", "Enrollments"],
};
const FILTER_COLUMN: Record<Tab, number> = { orders: 4, courses: 1 };

/* ---------- helpers ---------- */
const formatMinor = (minor: number, code: string) =>
  new Intl.NumberFormat(undefined, { style: "currency", currency: code, maximumFractionDigits: 2 }).format(minor / 100);

const getJson = <T,>(url: string): Promise<T | null> =>
  fetch(url, { cache: "no-store" }).then((r) => (r.ok ? (r.json() as Promise<T>) : null)).catch(() => null);

/** Reads the first populated key so the table works with different row shapes. */
const pick = (row: object, keys: string[]) => {
  const record = row as Record<string, unknown>;
  for (const key of keys) if (record[key] !== undefined && record[key] !== null && record[key] !== "") return record[key];
  return undefined;
};
const text = (row: object, keys: string[]) => String(pick(row, keys) ?? "—");
const num = (row: object, keys: string[]) => Number(pick(row, keys)) || 0;
const DATE_KEYS = ["createdAt", "paidAt", "date"];
const AMOUNT_KEYS = ["totalCents", "amountCents", "amount", "total"];
const timeOf = (row: object) => {
  const t = Date.parse(String(pick(row, DATE_KEYS) ?? ""));
  return Number.isNaN(t) ? null : t;
};

/* ---------- decorative nature scenes ---------- */
function SceneTop() {
  return (
    <svg className={styles.sceneTop} viewBox="0 0 1200 320" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <g>
        <circle className={styles.sunGlow} cx="1000" cy="90" r="90" />
        <g className={styles.rays}>
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="1000" y1="38" x2="1000" y2="20" transform={`rotate(${i * 30} 1000 90)`} />
          ))}
        </g>
        <circle className={styles.sun} cx="1000" cy="90" r="36" />
      </g>
      <g className={styles.cloudA}>
        <ellipse cx="220" cy="80" rx="60" ry="20" /><ellipse cx="260" cy="66" rx="34" ry="18" /><ellipse cx="190" cy="70" rx="30" ry="16" />
      </g>
      <g className={styles.cloudB}>
        <ellipse cx="600" cy="50" rx="52" ry="16" /><ellipse cx="634" cy="40" rx="28" ry="14" /><ellipse cx="574" cy="42" rx="24" ry="12" />
      </g>
      <path className={styles.hillFar} d="M0 250 L150 170 L280 230 L430 140 L600 240 L760 160 L920 235 L1080 175 L1200 230 V320 H0Z" />
      <path className={styles.hillNear} d="M0 290 Q200 210 400 270 T800 260 T1200 275 V320 H0Z" />
      <g className={styles.tree}>
        <path d="M70 285 L92 232 L114 285Z" /><path d="M76 262 L92 218 L108 262Z" /><rect className={styles.trunk} x="89" y="285" width="6" height="14" />
        <path d="M1090 285 L1112 232 L1134 285Z" /><path d="M1096 262 L1112 218 L1128 262Z" /><rect className={styles.trunk} x="1109" y="285" width="6" height="14" />
      </g>
    </svg>
  );
}

function Lotus({ x, y, delay }: { x: number; y: number; delay: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`${styles.lotus} ${styles[delay]}`}>
        {[-60, -30, 30, 60].map((a) => <ellipse key={a} className={styles.petalBack} cx="0" cy="-14" rx="7" ry="16" transform={`rotate(${a})`} />)}
        <ellipse className={styles.petalFront} cx="0" cy="-16" rx="7" ry="18" />
      </g>
      <ellipse className={styles.pad} cx="0" cy="4" rx="26" ry="5" />
    </g>
  );
}

function SceneBottom() {
  const wave = "M0 40 q150 -40 300 0 t300 0 t300 0 t300 0 t300 0 t300 0 t300 0 t300 0 V220 H0Z";
  return (
    <svg className={styles.sceneBottom} viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <g className={styles.motes}>
        <circle cx="420" cy="90" r="3" /><circle cx="520" cy="60" r="2.5" /><circle cx="690" cy="70" r="3" /><circle cx="780" cy="100" r="2" /><circle cx="330" cy="120" r="2" />
      </g>
      <g className={styles.waveBack}><path d={wave} transform="translate(0 110)" /></g>
      <g>
        <ellipse className={styles.rockDark} cx="600" cy="168" rx="92" ry="22" />
        <ellipse className={styles.rock} cx="600" cy="160" rx="80" ry="18" />
        <ellipse className={styles.rock} cx="140" cy="190" rx="60" ry="22" /><ellipse className={styles.rockDark} cx="108" cy="196" rx="34" ry="14" />
        <ellipse className={styles.rock} cx="1070" cy="192" rx="66" ry="22" /><ellipse className={styles.rockDark} cx="1100" cy="198" rx="32" ry="12" />
      </g>
      <g className={styles.figure}>
        <circle className={styles.aura} cx="600" cy="108" r="64" />
        <ellipse className={styles.legs} cx="600" cy="150" rx="40" ry="10" />
        <path className={styles.torso} d="M584 148 C584 114 592 102 600 102 C608 102 616 114 616 148Z" />
        <path className={styles.arm} d="M589 112 Q576 136 592 148 M611 112 Q624 136 608 148" />
        <circle className={styles.head} cx="600" cy="90" r="11" />
      </g>
      <Lotus x={300} y={172} delay="d1" /><Lotus x={900} y={176} delay="d2" /><Lotus x={470} y={196} delay="d3" /><Lotus x={760} y={198} delay="d1" />
      <g className={styles.leafA}><path d="M0 0 q10 -8 20 0 q-10 8 -20 0Z" transform="translate(240 -10)" /></g>
      <g className={styles.leafB}><path d="M0 0 q10 -8 20 0 q-10 8 -20 0Z" transform="translate(720 -10)" /></g>
      <g className={styles.leafC}><path d="M0 0 q10 -8 20 0 q-10 8 -20 0Z" transform="translate(980 -10)" /></g>
      <g className={styles.waveFront}><path d={wave} transform="translate(0 168)" /></g>
    </svg>
  );
}

/* ---------- small UI pieces ---------- */
function Panel({ title, icon: Icon, className = "", action, children }: { title: string; icon: LucideIcon; className?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <article className={`${styles.panel} ${className}`}>
      <div className={styles.panelHead}><h3><Icon size={18} />{title}</h3>{action}</div>
      <div className={styles.chart}>{children}</div>
    </article>
  );
}

const Empty = ({ message }: { message: string }) => <div className={styles.empty}><Leaf size={22} />{message}</div>;

function Pager({ page, pages, total, size, onPage, onSize }: { page: number; pages: number; total: number; size: number; onPage: (p: number) => void; onSize: (s: number) => void }) {
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  const from = total ? (page - 1) * size + 1 : 0;
  return (
    <div className={styles.pager}>
      <span>{from}–{Math.min(page * size, total)} of {total}</span>
      <div className={styles.pages}>
        <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page"><ChevronLeft size={16} /></button>
        {nums.map((n, i) => (
          <Fragment key={n}>
            {i > 0 && n - nums[i - 1] > 1 && <span className={styles.dots}>…</span>}
            <button type="button" className={n === page ? styles.active : ""} onClick={() => onPage(n)} aria-current={n === page ? "page" : undefined}>{n}</button>
          </Fragment>
        ))}
        <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
      <select value={size} onChange={(e) => onSize(Number(e.target.value))} aria-label="Rows per page">
        {PAGE_SIZES.map((s) => <option key={s} value={s}>{s} / page</option>)}
      </select>
    </div>
  );
}

/* ---------- main component ---------- */
export default function ReportsOverview({ stats, courses, orders }: Props) {
  const [data, setData] = useState<InternalData | null>(null);
  const [currencyData, setCurrencyData] = useState<CurrencyData | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [range, setRange] = useState<Range>("30");
  const [metric, setMetric] = useState<Metric>("both");
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const [country, setCountry] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("orders");
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(5);

  useEffect(() => {
    let off = false;
    setLoading(true);
    Promise.all([
      getJson<InternalData>(`/api/admin/analytics/overview?range=${range}`),
      getJson<CurrencyData>(`/api/admin/reports/currency?range=${range}&currency=${encodeURIComponent(currency)}`),
    ]).then(([analytics, totals]) => { if (!off) { setData(analytics); setCurrencyData(totals); } })
      .finally(() => { if (!off) setLoading(false); });
    return () => { off = true; };
  }, [range, currency, tick]);

  /* orders limited to the selected range (rows without a date are kept) */
  const scoped = useMemo(() => {
    const days = RANGES.find((r) => r.value === range)?.days;
    if (!days) return orders;
    const cutoff = Date.now() - days * 864e5;
    return orders.filter((o) => { const t = timeOf(o); return t === null || t >= cutoff; });
  }, [orders, range]);

  const paid = useMemo(() => scoped.filter((o) => o.status === "PAID"), [scoped]);
  const statusData = useMemo(() => STATUSES.map((name) => ({ name, value: scoped.filter((o) => o.status === name).length })).filter((s) => s.value > 0), [scoped]);

  const revenueData = useMemo(() => {
    const byDay = new Map<string, number>();
    paid.forEach((o) => {
      const t = timeOf(o);
      if (t !== null) { const d = new Date(t).toISOString().slice(0, 10); byDay.set(d, (byDay.get(d) ?? 0) + num(o, AMOUNT_KEYS) / 100); }
    });
    return [...byDay].sort(([a], [b]) => a.localeCompare(b)).map(([date, revenue]) => ({ date, revenue }));
  }, [paid]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    courses.forEach((c) => counts.set(c.categoryName, (counts.get(c.categoryName) ?? 0) + 1));
    return [...counts].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
  }, [courses]);

  const topCourses = useMemo(
    () => courses.map((c) => ({ name: text(c, ["title", "name"]), value: num(c, ["enrollmentCount", "enrollments", "students"]) }))
      .filter((c) => c.value > 0).sort((a, b) => b.value - a.value).slice(0, 6),
    [courses],
  );

  const countries = useMemo(
    () => (data?.countries ?? []).map((c) => ({ country: c.country, value: c.visitors ?? c.sessions ?? 0 })).sort((a, b) => b.value - a.value),
    [data],
  );
  const countryTotal = countries.reduce((sum, c) => sum + c.value, 0);
  const topCountries = countries.slice(0, 8);
  const activeCountry = countries.find((c) => c.country === country);

  /* table rows, filter, search, pagination */
  const rows = useMemo<string[][]>(() => {
    const base = tab === "orders"
      ? scoped.map((o) => {
        const t = timeOf(o);
        return [text(o, ["orderNumber", "id"]), text(o, ["customerName", "customer", "userName", "email"]), text(o, ["courseTitle", "courseName", "course", "title"]),
          formatMinor(num(o, AMOUNT_KEYS), currency), String(o.status ?? "—"), t ? new Date(t).toLocaleDateString() : "—"];
      })
      : courses.map((c) => [text(c, ["title", "name"]), c.categoryName, formatMinor(num(c, ["priceCents", "price"]), currency), String(num(c, ["enrollmentCount", "enrollments", "students"]))]);
    const q = query.trim().toLowerCase();
    return base.filter((r) => (filter === "ALL" || r[FILTER_COLUMN[tab]] === filter) && (!q || r.some((cell) => cell.toLowerCase().includes(q))));
  }, [tab, scoped, courses, currency, filter, query]);

  const filterOptions = tab === "orders" ? STATUSES : categories.map((c) => c.name);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const safePage = Math.min(page, pages);
  const visibleRows = rows.slice((safePage - 1) * size, safePage * size);

  const switchTab = (next: Tab) => { setTab(next); setFilter("ALL"); setQuery(""); setPage(1); };

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [HEADS[tab], ...rows].map((r) => r.map(esc).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url; link.download = `${tab}-${range}.csv`; link.click();
    URL.revokeObjectURL(url);
  };

  const cards: Array<{ label: string; value: string; icon: LucideIcon; to?: Tab }> = [
    { label: "Total customers", value: stats.totalCustomers.toLocaleString(), icon: Users },
    { label: "Enrollments", value: stats.totalEnrollments.toLocaleString(), icon: GraduationCap, to: "courses" },
    { label: "Paid orders", value: (currencyData?.paidOrderCount ?? paid.length).toLocaleString(), icon: ShoppingBag, to: "orders" },
    { label: "Paid revenue", value: formatMinor(currencyData?.paidRevenueMinor ?? 0, currency), icon: DollarSign, to: "orders" },
    { label: "Course catalog value", value: formatMinor(currencyData?.courseCatalogMinor ?? 0, currency), icon: BadgeDollarSign, to: "courses" },
    { label: "Average course price", value: formatMinor(currencyData?.averageCourseMinor ?? 0, currency), icon: Tags, to: "courses" },
    { label: "Visitors", value: (data?.kpis?.totalVisitors ?? 0).toLocaleString(), icon: Eye },
    { label: "Sessions", value: (data?.kpis?.totalSessions ?? 0).toLocaleString(), icon: Activity },
    { label: "Page views", value: (data?.kpis?.totalPageViews ?? 0).toLocaleString(), icon: MousePointerClick },
  ];
  const traffic = data?.trafficOverTime ?? [];
  const rangeLabel = RANGES.find((r) => r.value === range)?.label ?? "";

  return (
    <section className={styles.shell} aria-busy={loading}>
      <SceneTop />
      <SceneBottom />
      {loading && <div className={styles.loader} role="progressbar" aria-label="Loading reports" />}

      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.title}>
            <span><Flower2 size={14} />Combined business reporting</span>
            <h2>Reports Overview</h2>
            <p>Sales, traffic and course performance from verified database and payment sources.</p>
            <small>Price source: {currencyData?.source || "Loading payment totals…"} · {currencyData?.gatewayVerifiedCount || 0} Razorpay payments verified</small>
          </div>
          <div className={styles.actions}>
            <div className={styles.segment} role="group" aria-label="Date range">
              {RANGES.map((r) => (
                <button key={r.value} type="button" className={r.value === range ? styles.active : ""} aria-pressed={r.value === range}
                  onClick={() => { setRange(r.value); setPage(1); }}>{r.label}</button>
              ))}
            </div>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Report currency">
              {(currencyData?.currencies ?? FALLBACK_CURRENCIES).map((o) => <option key={o.code} value={o.code}>{o.code} — {o.label}</option>)}
            </select>
            <button type="button" className={styles.btn} onClick={() => setTick((t) => t + 1)} disabled={loading}>
              <RefreshCw size={16} className={loading ? styles.spin : ""} />Refresh
            </button>
          </div>
        </header>

        <div className={styles.cards}>
          {cards.map(({ label, value, icon: Icon, to }) => {
            const body = <><Icon size={20} /><span>{label}</span><strong>{value}</strong></>;
            return to
              ? <button key={label} type="button" className={`${styles.card} ${styles.cardLink}`} onClick={() => switchTab(to)}>{body}</button>
              : <article key={label} className={styles.card}>{body}</article>;
          })}
        </div>

        <div className={styles.grid}>
          <Panel title={`Traffic · ${rangeLabel}`} icon={TrendingUp} className={styles.span8} action={
            <div className={styles.segment} role="group" aria-label="Traffic metric">
              {(["both", "views", "clicks"] as Metric[]).map((m) => (
                <button key={m} type="button" className={m === metric ? styles.active : ""} aria-pressed={m === metric} onClick={() => setMetric(m)}>{m}</button>
              ))}
            </div>
          }>
            {traffic.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={traffic}>
                  <defs>
                    <linearGradient id="gradViews" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" className={styles.stopPrimary} stopOpacity={0.5} /><stop offset="95%" className={styles.stopPrimary} stopOpacity={0} /></linearGradient>
                    <linearGradient id="gradClicks" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" className={styles.stopAccent} stopOpacity={0.6} /><stop offset="95%" className={styles.stopAccent} stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} /><XAxis dataKey="date" /><YAxis /><Tooltip />
                  {metric !== "clicks" && <Area type="monotone" dataKey="views" stroke="var(--primary)" strokeWidth={2} fill="url(#gradViews)" />}
                  {metric !== "views" && <Area type="monotone" dataKey="clicks" stroke="var(--accent)" strokeWidth={2} fill="url(#gradClicks)" />}
                </AreaChart>
              </ResponsiveContainer>
            ) : <Empty message="No traffic events in this range." />}
          </Panel>

          <Panel title="Order status" icon={ShoppingBag} className={styles.span4}>
            {statusData.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={100} paddingAngle={3}>
                    {statusData.map((s) => <Cell key={s.name} fill={STATUS_COLOR[s.name]} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <Empty message="No orders available." />}
          </Panel>

          <Panel title="Revenue trend" icon={DollarSign} className={styles.span6}>
            {revenueData.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={revenueData}>
                  <defs><linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" className={styles.stopSecondary} stopOpacity={0.5} /><stop offset="95%" className={styles.stopSecondary} stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} /><XAxis dataKey="date" /><YAxis /><Tooltip />
                  <Area type="monotone" dataKey="revenue" stroke="var(--secondary)" strokeWidth={2} fill="url(#gradRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <Empty message="No dated paid orders in this range." />}
          </Panel>

          <Panel title="Top courses by enrollments" icon={BookOpen} className={styles.span6}>
            {topCourses.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={topCourses} layout="vertical">
                  <CartesianGrid horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={110} /><Tooltip />
                  <Bar dataKey="value" fill="var(--primary)" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <Empty message="No enrollment data available." />}
          </Panel>

          <Panel title="Visitors by country" icon={Globe} className={styles.span8} action={activeCountry && (
            <button type="button" className={styles.clear} onClick={() => setCountry(null)}><X size={14} />Clear</button>
          )}>
            {topCountries.length ? (
              <div className={styles.geo}>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={topCountries} layout="vertical">
                    <CartesianGrid horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="country" width={90} /><Tooltip />
                    <Bar dataKey="value" radius={[0, 8, 8, 0]}>
                      {topCountries.map((c) => (
                        <Cell key={c.country} className={styles.clickable} fill={country && c.country !== country ? "var(--primary-glow)" : c.country === country ? "var(--accent)" : "var(--primary)"}
                          onClick={() => setCountry(c.country === country ? null : c.country)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div className={styles.geoSide}>
                  <div className={styles.detail}>
                    <Globe size={20} />
                    <strong>{activeCountry?.country ?? "All countries"}</strong>
                    <span>{(activeCountry?.value ?? countryTotal).toLocaleString()} visitors{activeCountry && countryTotal ? ` · ${((activeCountry.value / countryTotal) * 100).toFixed(1)}% of total` : ""}</span>
                  </div>
                  <ul className={styles.chips}>
                    {topCountries.map((c, i) => (
                      <li key={c.country}>
                        <button type="button" className={c.country === country ? styles.active : ""} aria-pressed={c.country === country} onClick={() => setCountry(c.country === country ? null : c.country)}>
                          <b>{i + 1}</b>{c.country}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : <Empty message="No country data in this range." />}
          </Panel>

          <Panel title="Courses by category" icon={Tags} className={styles.span4}>
            {categories.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={categories}>
                  <CartesianGrid vertical={false} /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip />
                  <Bar dataKey="value" fill="var(--water)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <Empty message="No course categories available." />}
          </Panel>
        </div>

        <article className={`${styles.panel} ${styles.tablePanel}`}>
          <div className={styles.panelHead}>
            <div className={styles.segment} role="tablist" aria-label="Data table">
              <button type="button" role="tab" aria-selected={tab === "orders"} className={tab === "orders" ? styles.active : ""} onClick={() => switchTab("orders")}>Orders</button>
              <button type="button" role="tab" aria-selected={tab === "courses"} className={tab === "courses" ? styles.active : ""} onClick={() => switchTab("courses")}>Courses</button>
            </div>
            <div className={styles.tools}>
              <label className={styles.search}><Search size={16} /><input type="search" value={query} placeholder="Search…" onChange={(e) => { setQuery(e.target.value); setPage(1); }} /></label>
              <button type="button" className={styles.btn} onClick={exportCsv} disabled={!rows.length}><Download size={16} />CSV</button>
            </div>
          </div>

          <div className={styles.filters} role="group" aria-label="Filter">
            {["ALL", ...filterOptions].map((f) => (
              <button key={f} type="button" className={f === filter ? styles.active : ""} aria-pressed={f === filter} onClick={() => { setFilter(f); setPage(1); }}>{f === "ALL" ? "All" : f}</button>
            ))}
          </div>

          {visibleRows.length ? (
            <div className={styles.tableWrap}>
              <table>
                <thead><tr>{HEADS[tab].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>
                  {visibleRows.map((row, r) => (
                    <tr key={`${row[0]}-${r}`}>
                      {row.map((cell, i) => (
                        <td key={i} data-label={HEADS[tab][i]}>
                          {tab === "orders" && i === 4 ? <span className={`${styles.badge} ${styles[`s${cell}`]}`}>{cell}</span> : cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty message="Nothing matches your filters." />}

          <Pager page={safePage} pages={pages} total={rows.length} size={size} onPage={(p) => setPage(Math.min(Math.max(p, 1), pages))} onSize={(s) => { setSize(s); setPage(1); }} />
        </article>

        <footer className={styles.footer}><Leaf size={16} />Breathe in, grow steadily, keep teaching calm.</footer>
      </div>
    </section>
  );
}