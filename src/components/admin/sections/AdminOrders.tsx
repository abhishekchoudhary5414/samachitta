"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRightLeft,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  FilterX,
  Leaf,
  Mail,
  MessageCircle,
  Percent,
  PieChart,
  Receipt,
  RefreshCw,
  Search,
  TrendingUp,
  Trophy,
  Undo2,
  Wallet,
  X,
} from "lucide-react";
import DataTable from "@/components/common/DataTable";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import s from "./AdminOrders.module.css";

export interface AdminOrderRow {
  id: string;
  serialNumber: number;
  customerEmail: string;
  customerPhone?: string;
  courseTitle: string;
  amountUsd: number;
  currency: string;
  status: string;
  createdAt: string;
}

type Notice = { tone: "success" | "error"; text: string };
type TrendPoint = { start: number; value: number; count: number };
type Quote = { rates: Record<string, number>; expiresAt: number };

const ALL = "ALL";
const ORIGINAL = "ORIGINAL";
const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AUD", "CAD", "SGD", "AED"];

const mailHref = (order: AdminOrderRow) =>
  `mailto:${order.customerEmail}?subject=${encodeURIComponent(`Your ${order.courseTitle} order`)}&body=${encodeURIComponent(`Hi,\n\nThis is about your order for ${order.courseTitle}.\n`)}`;

function whatsappHref(order: AdminOrderRow) {
  const digits = (order.customerPhone ?? "").replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(`Hi, this is about your order for ${order.courseTitle}.`)}` : null;
}
const DAY = 86_400_000;
const RANGES = [
  { days: 1, label: "1 day" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 0, label: "All time" },
];

const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(" ");
const currencyOf = (row: AdminOrderRow) => row.currency || "USD";
const titleCase = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();
const shortDate = (time: number) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(time);
const formatOrderDate = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

/** Amounts are stored in minor units (cents). Falls back to a plain number if the currency code is invalid. */
function formatMoney(minorUnits: number, currency: string) {
  const code = currency || "USD";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: code }).format(minorUnits / 100);
  } catch {
    return `${(minorUnits / 100).toFixed(2)} ${code}`;
  }
}

function sumByCurrency(rows: AdminOrderRow[]) {
  const totals = new Map<string, number>();
  rows.forEach((row) => totals.set(currencyOf(row), (totals.get(currencyOf(row)) ?? 0) + row.amountUsd));
  return Array.from(totals, ([code, amount]) => formatMoney(amount, code)).join(" · ") || formatMoney(0, "USD");
}

/** The currency with the most orders: charts and averages use it so mixed currencies are never added together. */
function dominantCurrency(rows: AdminOrderRow[]) {
  const counts = new Map<string, number>();
  rows.forEach((row) => counts.set(currencyOf(row), (counts.get(currencyOf(row)) ?? 0) + 1));
  return Array.from(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "USD";
}

function buildTrend(rows: AdminOrderRow[], days: number): TrendPoint[] {
  const dated = rows
    .map((row) => ({ time: Date.parse(row.createdAt), value: row.amountUsd }))
    .filter((entry) => !Number.isNaN(entry.time));
  if (!dated.length) return [];

  const buckets = days === 7 ? 7 : 10;
  const now = Date.now();
  const start = days ? now - days * DAY : Math.min(...dated.map((entry) => entry.time));
  const span = Math.max((now - start) / buckets, DAY);
  const points = Array.from({ length: buckets }, (_, index) => ({ start: start + index * span, value: 0, count: 0 }));

  dated.forEach(({ time, value }) => {
    const index = Math.min(buckets - 1, Math.floor((time - start) / span));
    if (index >= 0) {
      points[index].value += value;
      points[index].count += 1;
    }
  });
  return points;
}

function badgeClass(status: string) {
  if (status === "PAID") return s.badgeOk;
  if (status === "REFUNDED") return s.badgeMuted;
  return s.badgeWarn;
}

/* ───────── Scenes ───────── */

const wave = (y: number, amplitude: number) =>
  `M0 ${y} q90 ${-amplitude} 180 0${" t180 0".repeat(15)} V260 H0 Z`;

function SkyScene() {
  return (
    <svg className={cx(s.scene, s.sky)} viewBox="0 0 1440 320" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <defs>
        <g id="orders-pine">
          <path d="M0 0 L18 -44 L36 0 Z M5 -26 L18 -66 L31 -26 Z" />
        </g>
      </defs>

      <circle className={s.sunGlow} cx="1180" cy="96" r="124" />
      <circle className={s.sunRing} cx="1180" cy="96" r="66" />
      <circle className={s.sun} cx="1180" cy="96" r="44" />

      <g transform="translate(240 84)">
        <g className={cx(s.cloud, s.driftSlow)}>
          <ellipse className={s.cloudShade} cx="0" cy="14" rx="74" ry="14" />
          <circle className={s.cloudBody} cx="-30" cy="2" r="20" />
          <circle className={s.cloudBody} cx="2" cy="-10" r="27" />
          <circle className={s.cloudBody} cx="36" cy="3" r="19" />
        </g>
      </g>
      <g transform="translate(700 52)">
        <g className={cx(s.cloud, s.driftFast)}>
          <ellipse className={s.cloudShade} cx="0" cy="12" rx="56" ry="11" />
          <circle className={s.cloudBody} cx="-20" cy="2" r="15" />
          <circle className={s.cloudBody} cx="6" cy="-8" r="21" />
          <circle className={s.cloudBody} cx="30" cy="3" r="14" />
        </g>
      </g>
      <g transform="translate(1010 150)">
        <g className={cx(s.cloud, s.driftSlow)}>
          <ellipse className={s.cloudShade} cx="0" cy="10" rx="48" ry="9" />
          <circle className={s.cloudBody} cx="-16" cy="2" r="13" />
          <circle className={s.cloudBody} cx="8" cy="-7" r="18" />
          <circle className={s.cloudBody} cx="28" cy="3" r="12" />
        </g>
      </g>

      <g transform="translate(120 130)">
        <path className={cx(s.bird, s.flyA)} d="M0 0 q8 -9 16 0 q8 -9 16 0" />
      </g>
      <g transform="translate(180 160)">
        <path className={cx(s.bird, s.flyB)} d="M0 0 q6 -7 12 0 q6 -7 12 0" />
      </g>

      <path className={s.mountFar} d="M0 250 L170 150 L300 214 L470 112 L640 222 L800 140 L980 232 L1160 156 L1300 210 L1440 164 V320 H0 Z" />
      <path className={s.mountNear} d="M0 282 Q240 206 480 254 T960 244 T1440 256 V320 H0 Z" />

      <g className={s.pines}>
        <use href="#orders-pine" x="40" y="286" />
        <use href="#orders-pine" x="86" y="292" />
        <use href="#orders-pine" x="1310" y="290" />
        <use href="#orders-pine" x="1362" y="284" />
        <use href="#orders-pine" x="1404" y="292" />
      </g>
    </svg>
  );
}

function PondScene() {
  return (
    <svg className={cx(s.scene, s.pond)} viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <g id="orders-lotus">
          {[-52, -26, 0, 26, 52].map((angle) => (
            <ellipse key={angle} className={s.petal} cx="0" cy="-14" rx="7" ry="16" transform={`rotate(${angle})`} />
          ))}
          <circle className={s.lotusHeart} cx="0" cy="-8" r="4" />
        </g>
      </defs>

      <path className={cx(s.wave, s.waveBack)} d={wave(70, 26)} />
      <path className={cx(s.wave, s.waveMid)} d={wave(108, 22)} />
      <path className={cx(s.wave, s.waveFront)} d={wave(150, 18)} />

      <g className={s.ripples}>
        <ellipse cx="380" cy="196" rx="34" ry="8" />
        <ellipse cx="780" cy="214" rx="30" ry="7" />
        <ellipse cx="1040" cy="190" rx="34" ry="8" />
      </g>

      {[
        [210, 176, s.bobA],
        [560, 204, s.bobB],
        [940, 182, s.bobC],
      ].map(([x, y, motion]) => (
        <g key={String(x)} transform={`translate(${x} ${y})`}>
          <g className={cx(s.floater, String(motion))}>
            <ellipse className={s.pad} cx="0" cy="0" rx="38" ry="9" />
            <use href="#orders-lotus" y="-2" />
          </g>
        </g>
      ))}

      <g className={s.reeds}>
        {[36, 66, 98, 1346, 1380, 1412].map((x, index) => (
          <path key={x} className={cx(s.reed, index % 2 ? s.swayB : s.swayA)} d={`M${x} 260 Q${x + 6} 210 ${x - 2} ${176 - (index % 3) * 12}`} />
        ))}
      </g>

      <g className={s.stones}>
        <ellipse className={s.stoneBase} cx="1170" cy="236" rx="34" ry="12" />
        <ellipse className={s.stoneMid} cx="1170" cy="218" rx="24" ry="9" />
        <ellipse className={s.stoneTop} cx="1170" cy="204" rx="15" ry="6" />
      </g>

      <g className={s.fireflies}>
        <circle cx="290" cy="120" r="3" />
        <circle cx="640" cy="96" r="2.5" />
        <circle cx="860" cy="130" r="3" />
        <circle cx="1090" cy="104" r="2.5" />
        <circle cx="1280" cy="140" r="3" />
      </g>
    </svg>
  );
}

/* ───────── Charts ───────── */

const CHART = { width: 320, height: 150, padX: 16, padTop: 14, padBottom: 26 };

function TrendChart({ points, currency }: { points: TrendPoint[]; currency: string }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const max = Math.max(...points.map((point) => point.value), 1);
  const baseline = CHART.height - CHART.padBottom;
  const plotWidth = CHART.width - CHART.padX * 2;
  const step = plotWidth / Math.max(points.length - 1, 1);
  const coords = points.map((point, index) => ({
    x: CHART.padX + index * step,
    y: baseline - (point.value / max) * (baseline - CHART.padTop),
  }));
  const line = coords.map(({ x, y }, index) => `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L${coords[coords.length - 1].x} ${baseline} L${coords[0].x} ${baseline} Z`;
  const active = points[hovered ?? points.length - 1];

  return (
    <>
      <p className={s.readout} aria-live="polite">
        <strong>{formatMoney(active.value, currency)}</strong>
        <span>{shortDate(active.start)} · {active.count} paid {active.count === 1 ? "order" : "orders"}</span>
      </p>
      <svg className={s.chart} viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img" aria-label={`Paid revenue trend in ${currency}`}>
        <defs>
          <linearGradient id="orders-trend-fill" x1="0" y1="0" x2="0" y2="1">
            <stop className={s.stopTop} offset="0%" />
            <stop className={s.stopBottom} offset="100%" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((level) => (
          <line key={level} className={s.gridLine} x1={CHART.padX} x2={CHART.width - CHART.padX} y1={baseline - level * (baseline - CHART.padTop)} y2={baseline - level * (baseline - CHART.padTop)} />
        ))}
        <path className={s.trendArea} d={area} fill="url(#orders-trend-fill)" />
        <path className={s.trendLine} d={line} />
        {hovered !== null && <line className={s.cursor} x1={coords[hovered].x} x2={coords[hovered].x} y1={CHART.padTop} y2={baseline} />}
        {coords.map(({ x, y }, index) => (
          <circle key={points[index].start} className={cx(s.dot, index === (hovered ?? points.length - 1) && s.dotActive)} cx={x} cy={y} r="3.5" />
        ))}
        {coords.map(({ x }, index) => (
          <rect
            key={points[index].start}
            className={s.hit}
            x={x - step / 2}
            y="0"
            width={step}
            height={CHART.height}
            tabIndex={0}
            aria-label={`${shortDate(points[index].start)}: ${formatMoney(points[index].value, currency)}`}
            onMouseEnter={() => setHovered(index)}
            onFocus={() => setHovered(index)}
            onTouchStart={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
            onBlur={() => setHovered(null)}
          />
        ))}
        <text className={s.axisText} x={CHART.padX} y={CHART.height - 6}>{shortDate(points[0].start)}</text>
        <text className={s.axisText} x={CHART.width - CHART.padX} y={CHART.height - 6} textAnchor="end">{shortDate(points[points.length - 1].start)}</text>
      </svg>
    </>
  );
}

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function StatusDonut({ segments, total }: { segments: Array<{ key: string; count: number; tone: string }>; total: number }) {
  let offset = 0;
  return (
    <svg className={s.donut} viewBox="0 0 100 100" role="img" aria-label={`${total} orders by status`}>
      <circle className={s.donutTrack} cx="50" cy="50" r={RADIUS} />
      {segments.filter((segment) => segment.count > 0).map((segment) => {
        const length = (segment.count / total) * CIRCUMFERENCE;
        const circle = (
          <circle
            key={segment.key}
            className={cx(s.donutSegment, segment.tone)}
            cx="50"
            cy="50"
            r={RADIUS}
            strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
            strokeDashoffset={-offset}
            transform="rotate(-90 50 50)"
          />
        );
        offset += length;
        return circle;
      })}
      <text className={s.donutValue} x="50" y="52" textAnchor="middle">{total}</text>
      <text className={s.donutLabel} x="50" y="64" textAnchor="middle">orders</text>
    </svg>
  );
}

/* ───────── Section ───────── */

export default function AdminOrders({ orders }: { orders: AdminOrderRow[] }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [refundTarget, setRefundTarget] = useState<AdminOrderRow | null>(null);
  const [refunding, setRefunding] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [status, setStatus] = useState(ALL);
  const [course, setCourse] = useState<string | null>(null);
  const [days, setDays] = useState(0);
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [target, setTarget] = useState(ORIGINAL);
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [converting, setConverting] = useState(false);

  const handleRefund = async () => {
    if (!refundTarget) return;
    setRefunding(true);
    try {
      const res = await fetch("/api/admin/orders/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: refundTarget.id }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "Refund could not be completed.");
      }
      setNotice({ tone: "success", text: `Refunded ${refundTarget.customerEmail}.` });
      router.refresh();
    } catch (reason) {
      setNotice({ tone: "error", text: reason instanceof Error ? reason.message : "Refund could not be completed." });
    } finally {
      setRefundTarget(null);
      setRefunding(false);
    }
  };

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 1600);
    } catch {
      setNotice({ tone: "error", text: "Could not copy the order ID." });
    }
  };

  const changeCurrency = async (code: string) => {
    setTarget(code);
    const cached = quotes[code];
    if (code === ORIGINAL || (cached && cached.expiresAt > Date.now())) return;
    const sources = Array.from(new Set(orders.map(currencyOf))).filter((source) => source !== code);
    if (!sources.length) return;

    setConverting(true);
    try {
      const res = await fetch("/api/admin/orders/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: code, sources }),
      });
      const body = (await res.json().catch(() => null)) as (Partial<Quote> & { error?: string }) | null;
      if (!res.ok || !body?.rates || !body.expiresAt) throw new Error(body?.error || "Could not fetch Razorpay exchange rates.");
      const quote: Quote = { rates: body.rates, expiresAt: body.expiresAt };
      setQuotes((current) => ({ ...current, [code]: quote }));
    } catch (reason) {
      setTarget(ORIGINAL);
      setNotice({ tone: "error", text: reason instanceof Error ? reason.message : "Could not fetch Razorpay exchange rates." });
    } finally {
      setConverting(false);
    }
  };

  const quote = target === ORIGINAL ? undefined : quotes[target];

  /** Orders re-expressed in the chosen currency. Rows without a quoted rate keep their original currency. */
  const rows = useMemo(() => {
    if (!quote) return orders;
    return orders.map((order) => {
      const rate = currencyOf(order) === target ? 1 : quote.rates[currencyOf(order)];
      return rate ? { ...order, amountUsd: Math.round(order.amountUsd * rate), currency: target } : order;
    });
  }, [orders, quote, target]);

  const scoped = useMemo(() => {
    if (!days) return rows;
    const from = Date.now() - days * DAY;
    return rows.filter((order) => {
      const time = Date.parse(order.createdAt);
      return Number.isNaN(time) || time >= from;
    });
  }, [rows, days]);

  const insights = useMemo(() => {
    const paid = scoped.filter((order) => order.status === "PAID");
    const refunded = scoped.filter((order) => order.status === "REFUNDED");
    const currency = dominantCurrency(paid);
    const sameCurrency = paid.filter((order) => currencyOf(order) === currency);
    const average = sameCurrency.length ? sameCurrency.reduce((sum, order) => sum + order.amountUsd, 0) / sameCurrency.length : 0;
    const settled = paid.length + refunded.length;

    const byCourse = new Map<string, AdminOrderRow[]>();
    paid.forEach((order) => byCourse.set(order.courseTitle, [...(byCourse.get(order.courseTitle) ?? []), order]));
    const courses = Array.from(byCourse, ([title, rows]) => ({ title, count: rows.length, revenue: sumByCurrency(rows) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const statusCounts = new Map<string, number>();
    scoped.forEach((order) => statusCounts.set(order.status, (statusCounts.get(order.status) ?? 0) + 1));

    return {
      total: scoped.length,
      paidCount: paid.length,
      refundedCount: refunded.length,
      other: scoped.length - settled,
      revenue: sumByCurrency(paid),
      refundedValue: sumByCurrency(refunded),
      currency,
      average: formatMoney(Math.round(average), currency),
      refundRate: settled ? Math.round((refunded.length / settled) * 100) : 0,
      trend: buildTrend(sameCurrency, days),
      courses,
      topCount: courses[0]?.count ?? 1,
      statusCounts: Array.from(statusCounts).sort(([a], [b]) => a.localeCompare(b)),
    };
  }, [scoped, days]);

  const visibleOrders = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return scoped.filter(
      (order) =>
        (status === ALL || order.status === status) &&
        (!course || order.courseTitle === course) &&
        (!needle || [order.customerEmail, order.customerPhone || "", order.courseTitle, order.id, String(order.serialNumber)].some((value) => value.toLowerCase().includes(needle))),
    );
  }, [scoped, status, course, query]);

  const hasFilters = status !== ALL || course !== null || days !== 0 || query !== "";
  const resetFilters = () => {
    setStatus(ALL);
    setCourse(null);
    setDays(0);
    setQuery("");
  };

  const statCards = [
    { icon: Receipt, label: "Total orders", value: String(insights.total), hint: `${insights.other} pending or other` },
    { icon: Wallet, label: "Paid revenue", value: insights.revenue, hint: `${insights.paidCount} paid orders` },
    { icon: TrendingUp, label: "Average order", value: insights.average, hint: `In ${insights.currency}` },
    { icon: Undo2, label: "Refunded", value: insights.refundedValue, hint: `${insights.refundedCount} refunded orders` },
    { icon: Percent, label: "Refund rate", value: `${insights.refundRate}%`, hint: "Of paid and refunded orders" },
  ];

  const donutSegments = [
    { key: "PAID", label: "Paid", count: insights.paidCount, tone: s.segmentPaid },
    { key: "REFUNDED", label: "Refunded", count: insights.refundedCount, tone: s.segmentRefunded },
    { key: "OTHER", label: "Pending or other", count: insights.other, tone: s.segmentOther },
  ];

  return (
    <section className={s.shell}>
      <SkyScene />
      <PondScene />

      <div className={s.content}>
        <header className={s.header}>
          <div className={s.heading}>
            <span className={s.headingIcon}><Leaf size={22} aria-hidden="true" /></span>
            <div>
              <h2>Orders &amp; payments</h2>
              <p>Every course purchase, refund and payment in one calm view.</p>
            </div>
          </div>
          <div className={s.controls}>
            <label className={cx(s.currency, converting && s.spinning)}>
              <ArrowRightLeft size={16} aria-hidden="true" />
              <span className={s.srOnly}>Show amounts in</span>
              <select value={target} disabled={converting} onChange={(event) => void changeCurrency(event.target.value)}>
                <option value={ORIGINAL}>Original currency</option>
                {Array.from(new Set([...CURRENCIES, ...orders.map(currencyOf)])).map((code) => (
                  <option key={code} value={code}>{code}</option>
                ))}
              </select>
            </label>
            <div className={s.ranges} role="group" aria-label="Date range">
              <CalendarDays size={16} aria-hidden="true" />
              {RANGES.map((range) => (
                <button key={range.days} type="button" aria-pressed={days === range.days} className={cx(s.range, days === range.days && s.rangeActive)} onClick={() => setDays(range.days)}>
                  {range.label}
                </button>
              ))}
            </div>
            <button type="button" className={cx(s.iconBtn, refreshing && s.spinning)} onClick={() => startRefresh(() => router.refresh())} disabled={refreshing} aria-label="Refresh orders">
              <RefreshCw size={16} aria-hidden="true" />
            </button>
          </div>
        </header>

        {quote && (
          <p className={s.rateNote}>
            <ArrowRightLeft size={14} aria-hidden="true" />
            Amounts converted to {target} with Razorpay rates, valid until {new Date(quote.expiresAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}.
          </p>
        )}

        {notice && (
          <p className={cx(s.notice, notice.tone === "error" && s.noticeError)} role={notice.tone === "error" ? "alert" : "status"}>
            {notice.tone === "error" ? <AlertCircle size={17} aria-hidden="true" /> : <CheckCircle2 size={17} aria-hidden="true" />}
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message"><X size={15} aria-hidden="true" /></button>
          </p>
        )}

        <div className={s.stats}>
          {statCards.map(({ icon: Icon, label, value, hint }) => (
            <article key={label} className={cx(s.glass, s.stat)}>
              <span className={s.statIcon}><Icon size={18} aria-hidden="true" /></span>
              <div><span>{label}</span><strong>{value}</strong><small>{hint}</small></div>
            </article>
          ))}
        </div>

        <div className={s.charts}>
          <article className={cx(s.glass, s.card, s.cardTrend)}>
            <h3><BarChart3 size={16} aria-hidden="true" /> Paid revenue</h3>
            {insights.trend.some((point) => point.value > 0) ? (
              <TrendChart key={`${days}-${insights.trend.length}`} points={insights.trend} currency={insights.currency} />
            ) : (
              <p className={s.empty}>No paid orders in this period yet.</p>
            )}
          </article>

          <article className={cx(s.glass, s.card, s.cardStatus)}>
            <h3><PieChart size={16} aria-hidden="true" /> Order status</h3>
            {insights.total ? (
              <div className={s.donutWrap}>
                <StatusDonut segments={donutSegments} total={insights.total} />
                <ul className={s.legend}>
                  {donutSegments.map((segment) => (
                    <li key={segment.key}>
                      {segment.key === "OTHER" ? (
                        <span className={s.legendItem}><i className={cx(s.swatch, segment.tone)} />{segment.label}<b>{segment.count}</b></span>
                      ) : (
                        <button type="button" className={cx(s.legendItem, s.legendBtn, status === segment.key && s.legendActive)} aria-pressed={status === segment.key} onClick={() => setStatus(status === segment.key ? ALL : segment.key)}>
                          <i className={cx(s.swatch, segment.tone)} />{segment.label}<b>{segment.count}</b>
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className={s.empty}>No orders in this period.</p>
            )}
          </article>

          <article className={cx(s.glass, s.card, s.cardCourses)}>
            <h3><Trophy size={16} aria-hidden="true" /> Top courses</h3>
            {insights.courses.length ? (
              <ul className={s.courseList}>
                {insights.courses.map((item) => (
                  <li key={item.title}>
                    <button type="button" className={cx(s.courseRow, course === item.title && s.courseActive)} aria-pressed={course === item.title} onClick={() => setCourse(course === item.title ? null : item.title)}>
                      <span className={s.courseName}>{item.title}</span>
                      <span className={s.courseMeta}>{item.count} sold · {item.revenue}</span>
                      <svg className={s.bar} viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
                        <rect className={s.barTrack} width="100" height="6" rx="3" />
                        <rect className={s.barFill} width={(item.count / insights.topCount) * 100} height="6" rx="3" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={s.empty}>Courses appear here after the first paid order.</p>
            )}
          </article>
        </div>

        <div className={cx(s.glass, s.toolbar)}>
          <div className={s.tabs} role="group" aria-label="Filter by status">
            <button type="button" aria-pressed={status === ALL} className={cx(s.tab, status === ALL && s.tabActive)} onClick={() => setStatus(ALL)}>
              All <span>{insights.total}</span>
            </button>
            {insights.statusCounts.map(([name, count]) => (
              <button key={name} type="button" aria-pressed={status === name} className={cx(s.tab, status === name && s.tabActive)} onClick={() => setStatus(name)}>
                {titleCase(name)} <span>{count}</span>
              </button>
            ))}
          </div>
          <div className={s.toolbarEnd}>
            <label className={s.search}>
              <Search size={16} aria-hidden="true" />
              <span className={s.srOnly}>Search orders</span>
              <input type="search" placeholder="Search email, course or order ID…" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            {hasFilters && (
              <button type="button" className={s.resetBtn} onClick={resetFilters}>
                <FilterX size={15} aria-hidden="true" /> Clear filters
              </button>
            )}
          </div>
          {course && <p className={s.activeFilter}>Showing orders for <strong>{course}</strong></p>}
        </div>

        <div className={cx(s.glass, s.tableCard)}>
          <DataTable
            title="Orders & Payments"
            filename="serena-orders"
            data={visibleOrders}
            columns={[
              { key: "serial", header: "S. No.", exportValue: (o) => o.serialNumber, render: (o) => String(o.serialNumber).padStart(2, "0") },
              { key: "customer", header: "Customer", exportValue: (o) => o.customerEmail, render: (o) => o.customerEmail },
              { key: "phone", header: "Phone", exportValue: (o) => o.customerPhone || "", render: (o) => o.customerPhone || "—" },
              { key: "course", header: "Course", exportValue: (o) => o.courseTitle, render: (o) => o.courseTitle },
              { key: "amount", header: "Amount", exportValue: (o) => formatMoney(o.amountUsd, o.currency), render: (o) => formatMoney(o.amountUsd, o.currency) },
              { key: "status", header: "Status", exportValue: (o) => o.status, render: (o) => <span className={cx(s.badge, badgeClass(o.status))}>{o.status}</span> },
              { key: "date", header: "Date & time", exportValue: (o) => formatOrderDate(o.createdAt), render: (o) => formatOrderDate(o.createdAt) },
              {
                key: "action",
                header: "Action",
                render: (o) => (
                  <div className={s.actions}>
                    {o.status === "PAID" && (
                      <button type="button" onClick={() => setRefundTarget(o)} className={s.refundBtn}>Refund</button>
                    )}
                    <a className={s.copyBtn} href={mailHref(o)} aria-label={`Email ${o.customerEmail}`} title="Send email">
                      <Mail size={15} aria-hidden="true" />
                    </a>
                    {whatsappHref(o) ? (
                      <a className={s.copyBtn} href={whatsappHref(o) ?? undefined} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${o.customerEmail}`} title="Chat on WhatsApp">
                        <MessageCircle size={15} aria-hidden="true" />
                      </a>
                    ) : (
                      <button type="button" className={s.copyBtn} disabled aria-label="No phone number on file" title="No phone number on file">
                        <MessageCircle size={15} aria-hidden="true" />
                      </button>
                    )}
                    <button type="button" className={s.copyBtn} onClick={() => copyId(o.id)} aria-label={`Copy order ID for ${o.customerEmail}`}>
                      {copiedId === o.id ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>

      <ConfirmModal
        open={Boolean(refundTarget)}
        title="Refund order"
        message={`Refund order for ${refundTarget?.customerEmail || "customer"} (${refundTarget?.courseTitle || "course"})? This will mark the order REFUNDED and remove course enrollment.`}
        loading={refunding}
        onConfirm={handleRefund}
        onCancel={() => setRefundTarget(null)}
      />
    </section>
  );
}