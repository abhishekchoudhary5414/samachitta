"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  CalendarDays,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Flower2,
  Globe,
  ListFilter,
  Mail,
  MessageCircle,
  Monitor,
  MousePointerClick,
  RotateCcw,
  Search,
  Smartphone,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import DataTable from "@/components/common/DataTable";
import styles from "./AdminClickLogs.module.css";

export interface AdminClickLogRow {
  id: string;
  channel: string;
  ipAddress: string;
  browser: string;
  pageUrl: string;
  clickedAt: string;
  clickedAtIso?: string;
}

type Range = "ALL" | "1D" | "7D" | "30D" | "CUSTOM";
type Channel = "ALL" | "WHATSAPP" | "EMAIL";
type SortKey = "default" | "oldest" | "channel" | "ip";

interface ClickView extends AdminClickLogRow {
  ts: number;
  hour: number;
  day: string;
  path: string;
  browserName: string;
  device: "Mobile" | "Desktop";
}

const DAY_MS = 24 * 60 * 60 * 1000;

const RANGES: { value: Range; label: string; ms?: number }[] = [
  { value: "ALL", label: "All time" },
  { value: "1D", label: "24 hours", ms: DAY_MS },
  { value: "7D", label: "7 days", ms: 7 * DAY_MS },
  { value: "30D", label: "30 days", ms: 30 * DAY_MS },
  { value: "CUSTOM", label: "Custom" },
];

const CHANNELS: { value: Channel; label: string; Icon: LucideIcon; tone: string }[] = [
  { value: "ALL", label: "All Clicks", Icon: MousePointerClick, tone: styles.toneAll },
  { value: "WHATSAPP", label: "WhatsApp", Icon: MessageCircle, tone: styles.toneWhatsapp },
  { value: "EMAIL", label: "Email", Icon: Mail, tone: styles.toneEmail },
];

const browserOf = (ua: string) => {
  if (/Edg\//.test(ua)) return "Edge";
  if (/OPR\/|Opera/.test(ua)) return "Opera";
  if (/Firefox|FxiOS/.test(ua)) return "Firefox";
  if (/Chrome|CriOS/.test(ua)) return "Chrome";
  if (/Safari/.test(ua)) return "Safari";
  return "Other";
};

const pathOf = (url: string) => {
  try {
    const u = new URL(url);
    return `${u.pathname}${u.search}` || "/";
  } catch {
    return url || "/";
  }
};

const formatHour = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
const formatDay = (key: string) =>
  new Date(`${key}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const LANTERNS = [0, 1, 2, 3];
const BIRDS = [0, 1, 2];
const BIRD_PATH = "M0 0 Q8 -9 16 0 Q24 -9 32 0";
const PETAL_ANGLES = [-55, -28, 0, 28, 55];
const PETAL_PATH = "M0 0 C-12 -16 -12 -40 0 -56 C12 -40 12 -16 0 0Z";
const MOUNTAIN_FAR = "M0 230 L180 140 L300 200 L470 100 L620 210 L780 130 L940 220 L1080 120 L1200 220 V320 H0Z";
const MOUNTAIN_NEAR = "M0 270 L220 190 L380 250 L560 180 L760 260 L960 190 L1200 260 V320 H0Z";

const DAY_W = 420;
const DAY_H = 200;
const DAY_BASE = 30;
const DAY_TOP = 24;
const HOUR_W = 360;
const HOUR_H = 120;
const HOUR_BASE = 22;
const HOUR_LABELS: Record<number, string> = { 0: "12a", 6: "6a", 12: "12p", 18: "6p", 23: "11p" };

function Bar({ width, className }: { width: number; className: string }) {
  return (
    <svg className={styles.barSvg} viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect width="100" height="6" rx="3" className={styles.barBg} />
      <rect width={Math.max(width, 0)} height="6" rx="3" className={className} />
    </svg>
  );
}

function Donut({
  arcs,
  total,
  unit,
  label,
}: {
  arcs: { key: string; pct: number; className: string; title: string }[];
  total: string;
  unit: string;
  label: string;
}) {
  const gap = arcs.length > 1 ? 1.2 : 0;
  let cursor = 0;
  return (
    <div className={styles.donut}>
      <svg className={styles.donutSvg} viewBox="0 0 120 120" fill="none" role="img" aria-label={label}>
        <circle className={styles.donutTrack} cx="60" cy="60" r="48" />
        {arcs.map((arc) => {
          const length = Math.max(arc.pct - gap, 0.5);
          const start = cursor + gap / 2;
          cursor += arc.pct;
          return (
            <circle
              key={arc.key}
              className={`${styles.segment} ${arc.className}`}
              cx="60"
              cy="60"
              r="48"
              pathLength={100}
              strokeDasharray={`${length} ${100 - length}`}
              strokeDashoffset={-start}
            >
              <title>{arc.title}</title>
            </circle>
          );
        })}
      </svg>
      <div className={styles.donutCenter}>
        <strong>{total}</strong>
        <span>{unit}</span>
      </div>
    </div>
  );
}

function SkyScene() {
  return (
    <svg className={styles.fill} viewBox="0 0 1200 320" preserveAspectRatio="xMidYMin slice" focusable="false">
      <path d={MOUNTAIN_FAR} className={styles.mountainFar} />
      <path d={MOUNTAIN_NEAR} className={styles.mountainNear} />

      <g transform="translate(980 120)">
        <g className={styles.rays}>
          {RAY_ANGLES.map((angle) => (
            <line key={angle} x1="0" y1="-64" x2="0" y2="-88" transform={`rotate(${angle})`} className={styles.ray} />
          ))}
        </g>
        <circle r="68" className={styles.sunGlow} />
        <circle r="44" className={styles.sun} />
      </g>

      <g className={styles.cloudSlow}>
        <ellipse cx="320" cy="80" rx="72" ry="20" className={styles.cloud} />
        <ellipse cx="368" cy="68" rx="46" ry="20" className={styles.cloud} />
        <ellipse cx="276" cy="88" rx="40" ry="14" className={styles.cloudShade} />
      </g>
      <g className={styles.cloudFast}>
        <ellipse cx="700" cy="60" rx="58" ry="17" className={styles.cloud} />
        <ellipse cx="736" cy="48" rx="36" ry="17" className={styles.cloud} />
      </g>

      {BIRDS.map((i) => (
        <path
          key={i}
          d={BIRD_PATH}
          transform={`translate(${520 + i * 54} ${120 + (i % 2) * 24})`}
          className={`${styles.bird} ${styles[`delay${i}`]}`}
        />
      ))}

      {LANTERNS.map((i) => (
        <g key={i} transform={`translate(${120 + i * 150} ${250 - (i % 2) * 40})`}>
          <g className={`${styles.lantern} ${styles[`delay${i % 3}`]}`}>
            <rect x="-9" y="-12" width="18" height="22" rx="7" className={styles.lanternBody} />
            <rect x="-6" y="10" width="12" height="3" rx="1.5" className={styles.lanternBase} />
          </g>
        </g>
      ))}
    </svg>
  );
}

function GroundScene() {
  return (
    <>
      <svg className={styles.fill} viewBox="0 0 1200 200" preserveAspectRatio="none" focusable="false">
        <path className={styles.hillBack} d="M0 100 C200 40 380 50 560 100 C740 150 900 50 1060 70 C1130 80 1170 70 1200 60 V200 H0Z" />
        <path className={styles.hillFront} d="M0 146 C160 112 340 120 520 148 C700 176 880 112 1060 132 C1130 140 1170 134 1200 128 V200 H0Z" />
        <path className={styles.water} d="M0 178 C220 168 420 190 620 178 C820 166 1000 188 1200 176 V200 H0Z" />
        <path className={styles.wave} d="M0 186 C150 180 300 192 450 186 S750 180 900 186 S1100 190 1200 184" />
      </svg>

      <svg className={styles.fill} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax meet" focusable="false">
        <g transform="translate(110 0)">
          <rect x="-6" y="118" width="12" height="82" rx="4" className={styles.trunk} />
          <g className={styles.sway}>
            <circle cx="0" cy="98" r="40" className={styles.canopyDark} />
            <circle cx="-22" cy="120" r="28" className={styles.canopyLight} />
            <circle cx="24" cy="120" r="26" className={styles.canopyLight} />
          </g>
        </g>
        <g transform="translate(1090 20)">
          <rect x="-5" y="108" width="10" height="72" rx="4" className={styles.trunk} />
          <g className={styles.swayReverse}>
            <circle cx="0" cy="90" r="34" className={styles.canopyLight} />
            <circle cx="-18" cy="110" r="24" className={styles.canopyDark} />
          </g>
        </g>

        <g transform="translate(900 210)">
          <ellipse cx="0" cy="0" rx="34" ry="11" className={styles.rock} />
          <ellipse cx="0" cy="-14" rx="24" ry="9" className={styles.rockDark} />
          <ellipse cx="0" cy="-26" rx="14" ry="7" className={styles.rock} />
        </g>
        <ellipse cx="310" cy="208" rx="28" ry="10" className={styles.rock} />

        <g transform="translate(600 198)">
          <ellipse cx="0" cy="6" rx="170" ry="13" className={styles.pond} />
          <circle cx="-110" cy="5" r="13" className={styles.pad} />
          <circle cx="116" cy="7" r="11" className={styles.pad} />
          <g className={styles.lotus}>
            {PETAL_ANGLES.map((angle) => (
              <path
                key={angle}
                d={PETAL_PATH}
                transform={`rotate(${angle})`}
                className={angle === 0 ? styles.petalCenter : styles.petal}
              />
            ))}
          </g>
        </g>

        <circle cx="440" cy="140" r="3" className={styles.firefly} />
        <circle cx="780" cy="120" r="3" className={styles.fireflyLate} />
      </svg>
    </>
  );
}

export default function AdminClickLogs({ clickLogs }: { clickLogs: AdminClickLogRow[] }) {
  const [channel, setChannel] = useState<Channel>("ALL");
  const [range, setRange] = useState<Range>("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("default");
  const [copiedId, setCopiedId] = useState("");

  const rows = useMemo<ClickView[]>(
    () =>
      clickLogs.map((c) => {
        const ts = c.clickedAtIso ? Date.parse(c.clickedAtIso) : Date.parse(c.clickedAt);
        const valid = !Number.isNaN(ts);
        return {
          ...c,
          ts,
          hour: valid ? new Date(ts).getHours() : -1,
          day: valid ? new Date(ts).toLocaleDateString("en-CA") : "",
          path: pathOf(c.pageUrl),
          browserName: browserOf(c.browser),
          device: /Mobi|Android|iPhone|iPad/i.test(c.browser) ? "Mobile" : "Desktop",
        };
      }),
    [clickLogs]
  );

  const invalidRange = range === "CUSTOM" && !!fromDate && !!toDate && fromDate > toDate;

  const searched = useMemo(() => {
    const now = Date.now();
    const q = search.trim().toLowerCase();
    const windowMs = RANGES.find((r) => r.value === range)?.ms;
    return rows.filter((c) => {
      if (q && ![c.ipAddress, c.browser, c.pageUrl].some((v) => v.toLowerCase().includes(q))) return false;
      if (range === "ALL" || Number.isNaN(c.ts)) return true;
      if (windowMs) return now - c.ts <= windowMs;
      const afterFrom = !fromDate || c.ts >= Date.parse(fromDate);
      const beforeTo = !toDate || c.ts <= Date.parse(toDate) + DAY_MS - 1;
      return afterFrom && beforeTo;
    });
  }, [rows, search, range, fromDate, toDate]);

  const counts = useMemo<Record<Channel, number>>(
    () => ({
      ALL: searched.length,
      WHATSAPP: searched.filter((c) => c.channel === "WHATSAPP").length,
      EMAIL: searched.filter((c) => c.channel === "EMAIL").length,
    }),
    [searched]
  );

  const filtered = useMemo(() => {
    const list = channel === "ALL" ? searched : searched.filter((c) => c.channel === channel);
    if (sort === "oldest") return [...list].reverse();
    if (sort === "channel") return [...list].sort((a, b) => a.channel.localeCompare(b.channel));
    if (sort === "ip") return [...list].sort((a, b) => a.ipAddress.localeCompare(b.ipAddress));
    return list;
  }, [searched, channel, sort]);

  const stats = useMemo(() => {
    const hours = Array<number>(24).fill(0);
    const dayMap = new Map<string, { wa: number; em: number; other: number }>();
    const pages = new Map<string, number>();
    const browsers = new Map<string, number>();
    let mobile = 0;

    filtered.forEach((c) => {
      if (c.hour >= 0) hours[c.hour] += 1;
      if (c.day) {
        const e = dayMap.get(c.day) ?? { wa: 0, em: 0, other: 0 };
        if (c.channel === "WHATSAPP") e.wa += 1;
        else if (c.channel === "EMAIL") e.em += 1;
        else e.other += 1;
        dayMap.set(c.day, e);
      }
      pages.set(c.path, (pages.get(c.path) ?? 0) + 1);
      browsers.set(c.browserName, (browsers.get(c.browserName) ?? 0) + 1);
      if (c.device === "Mobile") mobile += 1;
    });

    const top = (map: Map<string, number>) =>
      [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
    const peakCount = Math.max(...hours);
    const wa = filtered.filter((c) => c.channel === "WHATSAPP").length;
    const em = filtered.filter((c) => c.channel === "EMAIL").length;

    return {
      hours,
      peakHour: peakCount > 0 ? hours.indexOf(peakCount) : -1,
      days: [...dayMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-14)
        .map(([day, v]) => ({ day, ...v, total: v.wa + v.em + v.other })),
      pages: top(pages),
      browsers: top(browsers),
      uniqueIps: new Set(filtered.map((c) => c.ipAddress)).size,
      mobile,
      wa,
      em,
      other: filtered.length - wa - em,
    };
  }, [filtered]);

  const total = filtered.length;
  const maxHour = Math.max(1, ...stats.hours);
  const maxDay = Math.max(1, ...stats.days.map((d) => d.total));
  const maxPage = Math.max(1, ...stats.pages.map(([, n]) => n));
  const maxBrowser = Math.max(1, ...stats.browsers.map(([, n]) => n));
  const mobilePct = total ? Math.round((stats.mobile / total) * 100) : 0;
  const isFiltered = channel !== "ALL" || range !== "ALL" || Boolean(search) || sort !== "default";

  const resetAll = () => {
    setChannel("ALL");
    setRange("ALL");
    setFromDate("");
    setToDate("");
    setSearch("");
    setSort("default");
  };

  const copyIp = async (row: ClickView) => {
    try {
      await navigator.clipboard.writeText(row.ipAddress);
      setCopiedId(row.id);
      setTimeout(() => setCopiedId(""), 1600);
    } catch {
      setCopiedId("");
    }
  };

  const insights = [
    { label: "Unique visitors (IPs)", value: String(stats.uniqueIps), Icon: Users },
    { label: "Peak hour", value: stats.peakHour >= 0 ? formatHour(stats.peakHour) : "—", Icon: Clock },
    { label: "Top page", value: stats.pages[0]?.[0] ?? "—", Icon: FileText },
    { label: "Mobile share", value: total ? `${mobilePct}%` : "—", Icon: Smartphone },
  ];

  const arcs = [
    { key: "wa", count: stats.wa, className: styles.toneWhatsapp, title: "WhatsApp" },
    { key: "em", count: stats.em, className: styles.toneEmail, title: "Email" },
    { key: "other", count: stats.other, className: styles.toneOther, title: "Other" },
  ]
    .filter((a) => a.count > 0)
    .map((a) => ({ ...a, pct: (a.count / total) * 100, title: `${a.title}: ${a.count}` }));

  return (
    <section className={styles.panel}>
      <div className={styles.sky} aria-hidden="true">
        <SkyScene />
      </div>

      <div className={styles.content}>
        <header className={styles.header}>
          <span className={styles.eyebrow}>
            <Flower2 size={16} aria-hidden="true" />
            Footprints of Curiosity
          </span>
          <p className={styles.subtitle}>
            See when and where visitors reach out. Spot the busiest hours, the favourite pages and the devices they use.
          </p>
        </header>

        <div className={styles.rangeCard}>
          <div className={styles.segmented} role="group" aria-label="Date range">
            {RANGES.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={range === value}
                onClick={() => setRange(value)}
                className={`${styles.segBtn} ${range === value ? styles.segActive : ""}`}
              >
                {value === "CUSTOM" && <CalendarDays size={15} aria-hidden="true" />}
                {label}
              </button>
            ))}
          </div>

          {range === "CUSTOM" && (
            <div className={styles.dates}>
              <label className={styles.dateField}>
                <span>From</span>
                <input type="date" value={fromDate} max={toDate || undefined} onChange={(e) => setFromDate(e.target.value)} className={styles.dateInput} />
              </label>
              <label className={styles.dateField}>
                <span>To</span>
                <input type="date" value={toDate} min={fromDate || undefined} onChange={(e) => setToDate(e.target.value)} className={styles.dateInput} />
              </label>
            </div>
          )}

          {invalidRange && (
            <p className={styles.warning} role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              The start date is after the end date.
            </p>
          )}
        </div>

        <div className={styles.filters} role="group" aria-label="Filter by channel">
          {CHANNELS.map(({ value, label, Icon, tone }) => (
            <button
              key={value}
              type="button"
              aria-pressed={channel === value}
              onClick={() => setChannel(value)}
              className={`${styles.filter} ${tone} ${channel === value ? styles.filterActive : ""}`}
            >
              <span className={styles.filterIcon}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className={styles.filterBody}>
                <strong className={styles.filterCount}>{counts[value]}</strong>
                <span className={styles.filterLabel}>{label}</span>
              </span>
            </button>
          ))}
        </div>

        <dl className={styles.insights}>
          {insights.map(({ label, value, Icon }) => (
            <div key={label} className={styles.insight}>
              <span className={styles.insightIcon}>
                <Icon size={18} aria-hidden="true" />
              </span>
              <div className={styles.insightBody}>
                <dt className={styles.insightLabel}>{label}</dt>
                <dd className={styles.insightValue}>{value}</dd>
              </div>
            </div>
          ))}
        </dl>

        <div className={styles.chartsGrid}>
          <section className={`${styles.card} ${styles.wide}`} aria-labelledby="days-title">
            <div className={styles.cardHead}>
              <h2 id="days-title" className={styles.cardTitle}>
                Clicks per day
              </h2>
              <p className={styles.cardMeta}>Latest {stats.days.length || 14} days with activity</p>
            </div>
            {stats.days.length === 0 ? (
              <p className={styles.emptyText}>No clicks in this period.</p>
            ) : (
              <>
                <svg
                  className={styles.chartSvg}
                  viewBox={`0 0 ${DAY_W} ${DAY_H}`}
                  role="img"
                  aria-label={`Clicks per day: ${stats.days.map((d) => `${formatDay(d.day)} ${d.total}`).join(", ")}`}
                >
                  <line x1="0" x2={DAY_W} y1={DAY_H - DAY_BASE} y2={DAY_H - DAY_BASE} className={styles.axis} />
                  {stats.days.map((d, i) => {
                    const slot = DAY_W / stats.days.length;
                    const barW = Math.min(slot * 0.62, 34);
                    const x = i * slot + (slot - barW) / 2;
                    const avail = DAY_H - DAY_BASE - DAY_TOP;
                    const hWa = (d.wa / maxDay) * avail;
                    const hEm = (d.em / maxDay) * avail;
                    const hOther = (d.other / maxDay) * avail;
                    const base = DAY_H - DAY_BASE;
                    return (
                      <g key={d.day} className={styles.dayGroup}>
                        <title>{`${formatDay(d.day)}: ${d.total} (WhatsApp ${d.wa}, Email ${d.em})`}</title>
                        {hWa > 0 && <rect x={x} y={base - hWa} width={barW} height={hWa} rx="4" className={styles.colWa} />}
                        {hEm > 0 && <rect x={x} y={base - hWa - hEm} width={barW} height={hEm} rx="4" className={styles.colEm} />}
                        {hOther > 0 && <rect x={x} y={base - hWa - hEm - hOther} width={barW} height={hOther} rx="4" className={styles.colOther} />}
                        <text x={x + barW / 2} y={base - hWa - hEm - hOther - 6} textAnchor="middle" className={styles.chartValue}>
                          {d.total}
                        </text>
                        {(stats.days.length <= 7 || i % 2 === 0) && (
                          <text x={x + barW / 2} y={DAY_H - 10} textAnchor="middle" className={styles.chartLabel}>
                            {formatDay(d.day)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
                <p className={styles.keyRow}>
                  <span className={styles.key}>
                    <span className={styles.dotWa} /> WhatsApp
                  </span>
                  <span className={styles.key}>
                    <span className={styles.dotEm} /> Email
                  </span>
                </p>
              </>
            )}
          </section>

          <section className={styles.card} aria-labelledby="split-title">
            <h2 id="split-title" className={styles.cardTitle}>
              Channel split
            </h2>
            {total === 0 ? (
              <p className={styles.emptyText}>No clicks yet.</p>
            ) : (
              <div className={styles.donutLayout}>
                <Donut
                  arcs={arcs}
                  total={String(total)}
                  unit={total === 1 ? "click" : "clicks"}
                  label={`WhatsApp ${stats.wa}, Email ${stats.em}`}
                />
                <ul className={styles.legend}>
                  {arcs.map((a) => (
                    <li key={a.key} className={`${styles.legendItem} ${a.className}`}>
                      <span className={styles.swatch} aria-hidden="true" />
                      <span className={styles.legendName}>{a.title.split(":")[0]}</span>
                      <span className={styles.legendCount}>{a.count}</span>
                      <span className={styles.legendPct}>{Math.round(a.pct)}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className={styles.card} aria-labelledby="hours-title">
            <div className={styles.cardHead}>
              <h2 id="hours-title" className={styles.cardTitle}>
                Activity by hour
              </h2>
              <p className={styles.cardMeta}>Your local time</p>
            </div>
            {total === 0 ? (
              <p className={styles.emptyText}>No clicks yet.</p>
            ) : (
              <svg className={styles.chartSvg} viewBox={`0 0 ${HOUR_W} ${HOUR_H}`} role="img" aria-label="Clicks by hour of day">
                <line x1="0" x2={HOUR_W} y1={HOUR_H - HOUR_BASE} y2={HOUR_H - HOUR_BASE} className={styles.axis} />
                {stats.hours.map((count, h) => {
                  const slot = HOUR_W / 24;
                  const barH = (count / maxHour) * (HOUR_H - HOUR_BASE - 14);
                  return (
                    <g key={h} className={styles.dayGroup}>
                      <title>{`${formatHour(h)}: ${count}`}</title>
                      <rect
                        x={h * slot + 2}
                        y={HOUR_H - HOUR_BASE - Math.max(barH, 2)}
                        width={slot - 4}
                        height={Math.max(barH, 2)}
                        rx="3"
                        className={h === stats.peakHour ? styles.hourPeak : styles.hourBar}
                      />
                      {HOUR_LABELS[h] && (
                        <text x={h * slot + slot / 2} y={HOUR_H - 6} textAnchor="middle" className={styles.chartLabel}>
                          {HOUR_LABELS[h]}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            )}
          </section>

          <section className={styles.card} aria-labelledby="pages-title">
            <h2 id="pages-title" className={styles.cardTitle}>
              Top pages
            </h2>
            {stats.pages.length === 0 ? (
              <p className={styles.emptyText}>No pages yet.</p>
            ) : (
              <ul className={styles.barList}>
                {stats.pages.map(([page, count]) => (
                  <li key={page} className={styles.barRow}>
                    <div className={styles.barLabelRow}>
                      <span className={styles.barName} title={page}>
                        {page}
                      </span>
                      <strong className={styles.barValue}>{count}</strong>
                    </div>
                    <Bar width={(count / maxPage) * 100} className={styles.barFill} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={styles.card} aria-labelledby="browsers-title">
            <div className={styles.cardHead}>
              <h2 id="browsers-title" className={styles.cardTitle}>
                Browsers &amp; devices
              </h2>
            </div>
            {stats.browsers.length === 0 ? (
              <p className={styles.emptyText}>No visitors yet.</p>
            ) : (
              <>
                <ul className={styles.barList}>
                  {stats.browsers.map(([name, count]) => (
                    <li key={name} className={styles.barRow}>
                      <div className={styles.barLabelRow}>
                        <span className={styles.barName}>
                          <Globe size={14} aria-hidden="true" />
                          {name}
                        </span>
                        <strong className={styles.barValue}>{count}</strong>
                      </div>
                      <Bar width={(count / maxBrowser) * 100} className={styles.barAccent} />
                    </li>
                  ))}
                </ul>
                <div className={styles.devices}>
                  <span className={styles.device}>
                    <Smartphone size={16} aria-hidden="true" />
                    Mobile {mobilePct}%
                  </span>
                  <span className={styles.device}>
                    <Monitor size={16} aria-hidden="true" />
                    Desktop {100 - mobilePct}%
                  </span>
                </div>
              </>
            )}
          </section>
        </div>

        <div className={styles.tableCard}>
          <div className={styles.toolbar}>
            <div className={styles.searchWrap}>
              <Search size={18} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search IP, browser or page..."
                aria-label="Search click logs"
                className={styles.search}
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className={styles.clear}>
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            <label className={styles.selectWrap}>
              <ArrowUpDown size={16} aria-hidden="true" />
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort click logs" className={styles.select}>
                <option value="default">Default order</option>
                <option value="oldest">Oldest first</option>
                <option value="channel">Channel</option>
                <option value="ip">IP address</option>
              </select>
            </label>

            <div className={styles.toolbarFoot}>
              <span className={styles.resultCount} aria-live="polite">
                Showing {filtered.length} of {rows.length}
              </span>
              {isFiltered && (
                <button type="button" onClick={resetAll} className={styles.resetBtn}>
                  <RotateCcw size={14} aria-hidden="true" />
                  Reset filters
                </button>
              )}
            </div>
          </div>

          <DataTable
            title="Floating WhatsApp & Email Click Logs"
            filename="serena-floating-clicks"
            data={filtered}
            columns={[
              {
                key: "channel",
                header: "Channel",
                exportValue: (c) => c.channel,
                render: (c) => (
                  <span className={`${styles.badge} ${c.channel === "WHATSAPP" ? styles.toneWhatsapp : styles.toneEmail}`}>
                    {c.channel === "WHATSAPP" ? <MessageCircle size={14} aria-hidden="true" /> : <Mail size={14} aria-hidden="true" />}
                    {c.channel}
                  </span>
                ),
              },
              {
                key: "ipAddress",
                header: "IP Address",
                exportValue: (c) => c.ipAddress,
                render: (c) => <span className={styles.mono}>{c.ipAddress}</span>,
              },
              {
                key: "browser",
                header: "Browser",
                exportValue: (c) => c.browser,
                render: (c) => (
                  <span className={styles.chip} title={c.browser.slice(0, 120)}>
                    {c.device === "Mobile" ? <Smartphone size={14} aria-hidden="true" /> : <Monitor size={14} aria-hidden="true" />}
                    {c.browserName}
                  </span>
                ),
              },
              {
                key: "pageUrl",
                header: "Page",
                exportValue: (c) => c.pageUrl,
                render: (c) => (
                  <a href={c.pageUrl} target="_blank" rel="noreferrer" className={styles.pageLink} title={c.pageUrl}>
                    {c.path}
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                ),
              },
              {
                key: "clickedAt",
                header: "Date & Time (IST)",
                exportValue: (c) => c.clickedAt,
                render: (c) => c.clickedAt,
              },
              {
                key: "actions",
                header: "Actions",
                render: (c) => (
                  <div className={styles.actions}>
                    <button type="button" onClick={() => copyIp(c)} className={styles.action} title="Copy IP" aria-label={`Copy IP ${c.ipAddress}`}>
                      {copiedId === c.id ? <Check size={16} /> : <Copy size={16} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearch(c.ipAddress)}
                      className={styles.action}
                      title="Show only this IP"
                      aria-label={`Show only clicks from ${c.ipAddress}`}
                    >
                      <ListFilter size={16} />
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>

      <div className={styles.ground} aria-hidden="true">
        <GroundScene />
      </div>
    </section>
  );
}