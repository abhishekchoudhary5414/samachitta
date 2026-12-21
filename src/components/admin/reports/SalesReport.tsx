"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ArrowDown, ArrowUp, ArrowUpDown, Ban, BadgeDollarSign, BookOpen, CalendarDays, ChevronLeft, ChevronRight, Clock, DollarSign, Download,
  Flower2, Globe, Leaf, Percent, RefreshCw, Search, ShieldCheck, ShoppingBag, TrendingUp, Undo2, X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AdminOrderRow } from "@/components/admin/sections/AdminOrders";
import type { AdminCourseRow } from "@/components/admin/sections/AdminCourses";
import styles from "./SalesReport.module.css";

/* ---------- types & constants ---------- */
type Range = "1" | "7" | "30" | "90" | "all";
type Metric = "revenue" | "orders";
type SortKey = "date" | "amount";
type Props = { orders: AdminOrderRow[]; courses: AdminCourseRow[] };
type Point = { month: string; revenue: number; orders: number };
type CurrencyData = {
  selectedCurrency: string; currencies: Array<{ code: string; label: string }>;
  paidRevenueMinor: number; paidOrderCount: number; averageCourseMinor: number; gatewayVerifiedCount: number; source: string;
  monthlySales: Point[]; topCourses: Array<{ name: string; revenue: number; orders: number }>;
  countries?: Array<{ country: string; orders: number }>;
};

const RANGES: Array<{ value: Range; label: string; days: number | null }> = [
  { value: "1", label: "1D", days: 1 }, { value: "7", label: "7D", days: 7 }, { value: "30", label: "30D", days: 30 },
  { value: "90", label: "90D", days: 90 }, { value: "all", label: "All", days: null },
];
const FALLBACK_CURRENCIES = [{ code: "USD", label: "US Dollar" }, { code: "INR", label: "Indian Rupee" }, { code: "EUR", label: "Euro" }, { code: "GBP", label: "British Pound" }];
const STATUSES = ["PAID", "PENDING", "FAILED", "REFUNDED"];
const STATUS_COLOR: Record<string, string> = { PAID: "var(--primary)", PENDING: "var(--accent)", FAILED: "var(--water-deep)", REFUNDED: "var(--rock)" };
const MIX_COLORS = ["var(--primary)", "var(--accent)", "var(--water)", "var(--secondary)", "var(--rock)"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HEADS = ["Order", "Customer", "Course", "Amount", "Status", "Date"];
const PAGE_SIZES = [5, 10, 20, 50];

/* ---------- helpers ---------- */
const formatMinor = (minor: number, code: string) =>
  new Intl.NumberFormat(undefined, { style: "currency", currency: code, maximumFractionDigits: 2 }).format(minor / 100);

const getJson = <T,>(url: string): Promise<T | null> =>
  fetch(url, { cache: "no-store" }).then((r) => (r.ok ? (r.json() as Promise<T>) : null)).catch(() => null);

const tally = (items: Array<{ key: string; revenue: number }>, sliceEnd?: number) => {
  const map = new Map<string, Point>();
  for (const { key, revenue } of items) {
    const k = sliceEnd ? key.slice(0, sliceEnd) : key;
    const row = map.get(k) ?? { month: k, revenue: 0, orders: 0 };
    row.revenue += revenue; row.orders += 1;
    map.set(k, row);
  }
  return [...map.values()];
};

/* ---------- decorative nature scenes ---------- */
function SceneTop() {
  return (
    <svg className={styles.sceneTop} viewBox="0 0 1200 320" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <circle className={styles.sunGlow} cx="1000" cy="90" r="90" />
      <g className={styles.rays}>
        {Array.from({ length: 12 }, (_, i) => <line key={i} x1="1000" y1="38" x2="1000" y2="20" transform={`rotate(${i * 30} 1000 90)`} />)}
      </g>
      <circle className={styles.sun} cx="1000" cy="90" r="36" />
      <g className={styles.cloudA}><ellipse cx="220" cy="80" rx="60" ry="20" /><ellipse cx="260" cy="66" rx="34" ry="18" /><ellipse cx="190" cy="70" rx="30" ry="16" /></g>
      <g className={styles.cloudB}><ellipse cx="600" cy="50" rx="52" ry="16" /><ellipse cx="634" cy="40" rx="28" ry="14" /><ellipse cx="574" cy="42" rx="24" ry="12" /></g>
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
  const leaf = "M0 0 q10 -8 20 0 q-10 8 -20 0Z";
  return (
    <svg className={styles.sceneBottom} viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <g className={styles.motes}><circle cx="420" cy="90" r="3" /><circle cx="520" cy="60" r="2.5" /><circle cx="690" cy="70" r="3" /><circle cx="780" cy="100" r="2" /><circle cx="330" cy="120" r="2" /></g>
      <g className={styles.waveBack}><path d={wave} transform="translate(0 110)" /></g>
      <ellipse className={styles.rockDark} cx="600" cy="168" rx="92" ry="22" /><ellipse className={styles.rock} cx="600" cy="160" rx="80" ry="18" />
      <ellipse className={styles.rock} cx="140" cy="190" rx="60" ry="22" /><ellipse className={styles.rockDark} cx="108" cy="196" rx="34" ry="14" />
      <ellipse className={styles.rock} cx="1070" cy="192" rx="66" ry="22" /><ellipse className={styles.rockDark} cx="1100" cy="198" rx="32" ry="12" />
      <g className={styles.figure}>
        <circle className={styles.aura} cx="600" cy="108" r="64" />
        <ellipse className={styles.legs} cx="600" cy="150" rx="40" ry="10" />
        <path className={styles.torso} d="M584 148 C584 114 592 102 600 102 C608 102 616 114 616 148Z" />
        <path className={styles.arm} d="M589 112 Q576 136 592 148 M611 112 Q624 136 608 148" />
        <circle className={styles.head} cx="600" cy="90" r="11" />
      </g>
      <Lotus x={300} y={172} delay="d1" /><Lotus x={900} y={176} delay="d2" /><Lotus x={470} y={196} delay="d3" /><Lotus x={760} y={198} delay="d1" />
      <g className={styles.leafA}><path d={leaf} transform="translate(240 -10)" /></g>
      <g className={styles.leafB}><path d={leaf} transform="translate(720 -10)" /></g>
      <g className={styles.leafC}><path d={leaf} transform="translate(980 -10)" /></g>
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

function Segment<T extends string>({ value, options, onChange, label }: { value: T; options: Array<{ value: T; label: string }>; onChange: (v: T) => void; label: string }) {
  return (
    <div className={styles.segment} role="group" aria-label={label}>
      {options.map((o) => <button key={o.value} type="button" className={o.value === value ? styles.active : ""} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  );
}

function Pager({ page, pages, total, size, onPage, onSize }: { page: number; pages: number; total: number; size: number; onPage: (p: number) => void; onSize: (s: number) => void }) {
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <div className={styles.pager}>
      <span>{total ? (page - 1) * size + 1 : 0}–{Math.min(page * size, total)} of {total}</span>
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
export default function SalesReport({ orders, courses }: Props) {
  const [range, setRange] = useState<Range>("30");
  const [currency, setCurrency] = useState("USD");
  const [metric, setMetric] = useState<Metric>("revenue");
  const [data, setData] = useState<CurrencyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const [country, setCountry] = useState<string | null>(null);
  const [course, setCourse] = useState<string | null>(null);
  const [status, setStatus] = useState("ALL");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "date", dir: "desc" });
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(5);

  useEffect(() => {
    let off = false;
    setLoading(true);
    getJson<CurrencyData>(`/api/admin/reports/currency?range=${range}&currency=${encodeURIComponent(currency)}`)
      .then((value) => { if (!off) setData(value); })
      .finally(() => { if (!off) setLoading(false); });
    return () => { off = true; };
  }, [range, currency, tick]);

  const filtered = useMemo(() => {
    const days = RANGES.find((r) => r.value === range)?.days;
    if (!days) return orders;
    const cutoff = Date.now() - days * 864e5;
    return orders.filter((o) => new Date(o.createdAt).getTime() >= cutoff);
  }, [orders, range]);

  const paid = useMemo(() => filtered.filter((o) => o.status === "PAID"), [filtered]);
  const countBy = (s: string) => filtered.filter((o) => o.status === s).length;
  const statusData = useMemo(() => STATUSES.map((name) => ({ name, value: filtered.filter((o) => o.status === name).length })).filter((s) => s.value > 0), [filtered]);

  const paidCount = data?.paidOrderCount ?? paid.length;
  const paidMinor = data?.paidRevenueMinor ?? paid.reduce((sum, o) => sum + o.amountUsd, 0);
  const cur = data?.selectedCurrency ?? "USD";

  /* daily buckets for short ranges, monthly otherwise (server monthly data when available) */
  const trend = useMemo<Point[]>(() => {
    const monthly = range === "90" || range === "all";
    if (monthly && data?.monthlySales?.length) return data.monthlySales;
    return tally(paid.map((o) => ({ key: new Date(o.createdAt).toISOString(), revenue: o.amountUsd / 100 })), monthly ? 7 : 10).sort((a, b) => a.month.localeCompare(b.month));
  }, [paid, data, range]);

  const weekday = useMemo(() => {
    const days = WEEKDAYS.map((name) => ({ name, revenue: 0, orders: 0 }));
    paid.forEach((o) => { const d = days[new Date(o.createdAt).getDay()]; d.revenue += o.amountUsd / 100; d.orders += 1; });
    return days;
  }, [paid]);

  const topCourses = useMemo(() => {
    if (data?.topCourses) return data.topCourses.slice(0, 8);
    return tally(paid.map((o) => ({ key: o.courseTitle, revenue: o.amountUsd / 100 }))).map((r) => ({ name: r.month, revenue: r.revenue, orders: r.orders }))
      .sort((a, b) => b.revenue - a.revenue).slice(0, 8);
  }, [paid, data]);

  const currencyMix = useMemo(() => {
    const counts = new Map<string, number>();
    paid.forEach((o) => counts.set(o.currency || "USD", (counts.get(o.currency || "USD") ?? 0) + 1));
    return [...counts].map(([name, value]) => ({ name, value }));
  }, [paid]);

  const countries = useMemo(() => [...(data?.countries ?? [])].sort((a, b) => b.orders - a.orders).slice(0, 8), [data]);
  const countryTotal = (data?.countries ?? []).reduce((sum, c) => sum + c.orders, 0);
  const activeCountry = countries.find((c) => c.country === country);

  /* table: filter, search, sort, paginate */
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const dir = sort.dir === "asc" ? 1 : -1;
    return filtered
      .filter((o) => (status === "ALL" || o.status === status) && (!course || o.courseTitle === course) && (!q || `${o.id} ${o.customerEmail} ${o.courseTitle}`.toLowerCase().includes(q)))
      .sort((a, b) => dir * (sort.key === "amount" ? a.amountUsd - b.amountUsd : Date.parse(a.createdAt) - Date.parse(b.createdAt)));
  }, [filtered, status, course, query, sort]);

  const pages = Math.max(1, Math.ceil(rows.length / size));
  const safePage = Math.min(page, pages);
  const visible = rows.slice((safePage - 1) * size, safePage * size);

  const toggleSort = (key: SortKey) => { setSort((s) => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" })); setPage(1); };
  const pickStatus = (s: string) => { setStatus((cur) => (cur === s ? "ALL" : s)); setPage(1); };
  const pickCourse = (name: string) => { setCourse((c) => (c === name ? null : name)); setPage(1); };
  const SortIcon = ({ k }: { k: SortKey }) => (sort.key !== k ? <ArrowUpDown size={13} /> : sort.dir === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />);

  const exportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
    const lines = [["Order", "Customer", "Course", "Amount", "Currency", "Status", "Date"], ...rows.map((o) => [o.id, o.customerEmail, o.courseTitle, o.amountUsd / 100, o.currency, o.status, o.createdAt])];
    const url = URL.createObjectURL(new Blob([lines.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url; link.download = `sales-${range}.csv`; link.click();
    URL.revokeObjectURL(url);
  };

  const cards: Array<{ label: string; value: string; icon: LucideIcon; status?: string }> = [
    { label: "Paid revenue", value: formatMinor(paidMinor, cur), icon: DollarSign },
    { label: "Paid orders", value: paidCount.toLocaleString(), icon: ShoppingBag, status: "PAID" },
    { label: "Average paid order", value: formatMinor(paidMinor / Math.max(1, paidCount), cur), icon: TrendingUp },
    { label: "Conversion rate", value: `${filtered.length ? ((paid.length / filtered.length) * 100).toFixed(1) : "0.0"}%`, icon: Percent },
    { label: "Pending", value: countBy("PENDING").toLocaleString(), icon: Clock, status: "PENDING" },
    { label: "Failed", value: countBy("FAILED").toLocaleString(), icon: Ban, status: "FAILED" },
    { label: "Refunded", value: countBy("REFUNDED").toLocaleString(), icon: Undo2, status: "REFUNDED" },
    { label: "Courses in catalog", value: courses.length.toLocaleString(), icon: BadgeDollarSign },
    { label: "Gateway verified", value: (data?.gatewayVerifiedCount ?? 0).toLocaleString(), icon: ShieldCheck },
  ];
  const rangeLabel = RANGES.find((r) => r.value === range)?.label ?? "";

  return (
    <section className={styles.shell} aria-busy={loading}>
      <SceneTop />
      <SceneBottom />
      {loading && <div className={styles.loader} role="progressbar" aria-label="Loading sales" />}

      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.title}>
            <span><Flower2 size={14} />Verified commerce data</span>
            <h2>Sales Report</h2>
            <p>Paid transactions and course sales sourced from Razorpay and stored payment records.</p>
            <small>Source: {data?.source || "Loading payment totals…"}</small>
          </div>
          <div className={styles.actions}>
            <Segment value={range} label="Date range" onChange={(v) => { setRange(v); setPage(1); }} options={RANGES} />
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Sales currency">
              {(data?.currencies ?? FALLBACK_CURRENCIES).map((o) => <option key={o.code} value={o.code}>{o.code} — {o.label}</option>)}
            </select>
            <button type="button" className={styles.btn} onClick={() => setTick((t) => t + 1)} disabled={loading}><RefreshCw size={16} className={loading ? styles.spin : ""} />Refresh</button>
          </div>
        </header>

        <div className={styles.cards}>
          {cards.map(({ label, value, icon: Icon, status: s }) => {
            const body = <><Icon size={20} /><span>{label}</span><strong>{value}</strong></>;
            return s
              ? <button key={label} type="button" className={`${styles.card} ${styles.cardLink} ${status === s ? styles.cardOn : ""}`} aria-pressed={status === s} onClick={() => pickStatus(s)}>{body}</button>
              : <article key={label} className={styles.card}>{body}</article>;
          })}
        </div>

        <div className={styles.grid}>
          <Panel title={`Sales trend · ${rangeLabel}`} icon={CalendarDays} className={styles.span8} action={
            <Segment value={metric} label="Metric" onChange={setMetric} options={[{ value: "revenue", label: "Revenue" }, { value: "orders", label: "Orders" }]} />
          }>
            {trend.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={trend}>
                  <defs><linearGradient id="gradSales" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" className={styles.stopPrimary} stopOpacity={0.5} /><stop offset="95%" className={styles.stopPrimary} stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} /><XAxis dataKey="month" /><YAxis allowDecimals={metric === "revenue"} /><Tooltip />
                  <Area type="monotone" dataKey={metric} stroke="var(--primary)" strokeWidth={2} fill="url(#gradSales)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <Empty message="No paid sales in this range." />}
          </Panel>

          <Panel title="Order status" icon={ShoppingBag} className={styles.span4}>
            {statusData.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={100} paddingAngle={3}>
                    {statusData.map((s) => <Cell key={s.name} className={styles.clickable} fill={STATUS_COLOR[s.name]} onClick={() => pickStatus(s.name)} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <Empty message="No orders in this range." />}
          </Panel>

          <Panel title="Top courses by paid revenue" icon={BookOpen} className={styles.span6} action={course && <button type="button" className={styles.clear} onClick={() => setCourse(null)}><X size={14} />Clear</button>}>
            {topCourses.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={topCourses} layout="vertical">
                  <CartesianGrid horizontal={false} /><XAxis type="number" /><YAxis type="category" dataKey="name" width={120} /><Tooltip />
                  <Bar dataKey="revenue" radius={[0, 8, 8, 0]}>
                    {topCourses.map((c) => <Cell key={c.name} className={styles.clickable} fill={course && c.name !== course ? "var(--primary-glow)" : c.name === course ? "var(--accent)" : "var(--primary)"} onClick={() => pickCourse(c.name)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <Empty message="No course revenue to display." />}
          </Panel>

          <Panel title="Sales by weekday" icon={TrendingUp} className={styles.span6}>
            {paid.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={weekday}>
                  <CartesianGrid vertical={false} /><XAxis dataKey="name" /><YAxis allowDecimals={metric === "revenue"} /><Tooltip />
                  <Bar dataKey={metric} fill="var(--water)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <Empty message="No paid sales in this range." />}
          </Panel>

          <Panel title="Orders by country" icon={Globe} className={styles.span8} action={activeCountry && <button type="button" className={styles.clear} onClick={() => setCountry(null)}><X size={14} />Clear</button>}>
            {countries.length ? (
              <div className={styles.geo}>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={countries} layout="vertical">
                    <CartesianGrid horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="country" width={90} /><Tooltip />
                    <Bar dataKey="orders" radius={[0, 8, 8, 0]}>
                      {countries.map((c) => <Cell key={c.country} className={styles.clickable} fill={country && c.country !== country ? "var(--primary-glow)" : c.country === country ? "var(--accent)" : "var(--primary)"} onClick={() => setCountry(c.country === country ? null : c.country)} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div className={styles.geoSide}>
                  <div className={styles.detail}>
                    <Globe size={20} />
                    <strong>{activeCountry?.country ?? "All countries"}</strong>
                    <span>{(activeCountry?.orders ?? countryTotal).toLocaleString()} orders{activeCountry && countryTotal ? ` · ${((activeCountry.orders / countryTotal) * 100).toFixed(1)}% of total` : ""}</span>
                  </div>
                  <ul className={styles.chips}>
                    {countries.map((c, i) => (
                      <li key={c.country}><button type="button" className={c.country === country ? styles.active : ""} aria-pressed={c.country === country} onClick={() => setCountry(c.country === country ? null : c.country)}><b>{i + 1}</b>{c.country}</button></li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : <Empty message="No country data in this range." />}
          </Panel>

          <Panel title="Paid orders by currency" icon={BadgeDollarSign} className={styles.span4}>
            {currencyMix.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={currencyMix} dataKey="value" nameKey="name" outerRadius={100} paddingAngle={2}>
                    {currencyMix.map((c, i) => <Cell key={c.name} fill={MIX_COLORS[i % MIX_COLORS.length]} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <Empty message="No paid orders in this range." />}
          </Panel>
        </div>

        <article className={`${styles.panel} ${styles.tablePanel}`}>
          <div className={styles.panelHead}>
            <h3><ShoppingBag size={18} />Transactions</h3>
            <div className={styles.tools}>
              <label className={styles.search}><Search size={16} /><input type="search" value={query} placeholder="Search email, course, order…" onChange={(e) => { setQuery(e.target.value); setPage(1); }} /></label>
              <button type="button" className={styles.btn} onClick={exportCsv} disabled={!rows.length}><Download size={16} />CSV</button>
            </div>
          </div>

          <div className={styles.filters} role="group" aria-label="Status filter">
            {["ALL", ...STATUSES].map((s) => <button key={s} type="button" className={s === status ? styles.active : ""} aria-pressed={s === status} onClick={() => { setStatus(s); setPage(1); }}>{s === "ALL" ? "All" : s}</button>)}
            {course && <button type="button" className={styles.active} onClick={() => setCourse(null)}>{course}<X size={13} /></button>}
          </div>

          {visible.length ? (
            <div className={styles.tableWrap}>
              <table>
                <thead>
                  <tr>
                    {HEADS.map((h) => (
                      <th key={h}>
                        {h === "Amount" || h === "Date"
                          ? <button type="button" className={styles.sort} onClick={() => toggleSort(h === "Amount" ? "amount" : "date")}>{h}<SortIcon k={h === "Amount" ? "amount" : "date"} /></button>
                          : h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((o) => (
                    <tr key={o.id}>
                      <td data-label="Order">{o.id}</td>
                      <td data-label="Customer">{o.customerEmail}</td>
                      <td data-label="Course">{o.courseTitle}</td>
                      <td data-label="Amount">{formatMinor(o.amountUsd, o.currency || "USD")}</td>
                      <td data-label="Status"><span className={`${styles.badge} ${styles[`s${o.status}`]}`}>{o.status}</span></td>
                      <td data-label="Date">{new Date(o.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty message="Nothing matches your filters." />}

          <Pager page={safePage} pages={pages} total={rows.length} size={size} onPage={(p) => setPage(Math.min(Math.max(p, 1), pages))} onSize={(s) => { setSize(s); setPage(1); }} />
        </article>

        <footer className={styles.footer}><Leaf size={16} />Every sale is a student finding a little more calm.</footer>
      </div>
    </section>
  );
}