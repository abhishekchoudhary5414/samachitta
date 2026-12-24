"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, AlertTriangle, BarChart3, CalendarClock, Database, Download, Gauge, Hash, MessageSquareText, PieChart, Radio, RefreshCw, Server, Timer, TrendingUp, Users } from "lucide-react";
import styles from "./AdminAblyUsage.module.css";

type Usage = {
  periodDays: number; messages: number; connections: number; channels: number; apiRequests: number | null;
  monthlyUsed: number; monthlyAllowance: number; monthlyRemaining: number; monthlyUsagePercent: number; renewsAt: string;
};
type Health = { database: "available" | "unavailable"; ably: "connected" | "disconnected"; usage: Usage | null; checkedAt: string };
type Period = 7 | 30;
type Check = { id: number; ms: number; ok: boolean };

const PERIODS: Period[] = [7, 30];
const INTERVALS = [0, 30, 60, 300];
const DAY = 86_400_000;
const METRICS = [
  { key: "messages", label: "Persisted messages", short: "Messages", icon: MessageSquareText },
  { key: "connections", label: "Presence users", short: "Presence", icon: Users },
  { key: "channels", label: "New conversations", short: "Chats", icon: Hash },
  { key: "apiRequests", label: "Ably API requests", short: "API", icon: Server },
] as const;

const format = (value: number | null | undefined, digits = 0) =>
  value == null ? "Unavailable" : value.toLocaleString("en-US", { maximumFractionDigits: digits });
const longDate = (value: Date) => value.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

async function fetchHealth(days: Period): Promise<Health> {
  const response = await fetch(`/api/admin/messaging-health?days=${days}`, { cache: "no-store" });
  const data = await response.json();
  if (!response.ok && response.status !== 503) throw new Error(data.error || "Unable to check messaging services.");
  return data;
}

/** Month-to-date pace. Assumes the allowance renews once a month. */
function getPace(usage: Usage, checkedAt: string) {
  const renews = new Date(usage.renewsAt);
  const start = new Date(renews);
  start.setUTCMonth(start.getUTCMonth() - 1);
  const now = new Date(checkedAt).getTime();
  const total = (renews.getTime() - start.getTime()) / DAY;
  const elapsed = Math.min(total, Math.max(1, (now - start.getTime()) / DAY));
  const daysLeft = Math.max(0, Math.ceil((renews.getTime() - now) / DAY));
  return {
    renews, now, total, elapsed, daysLeft,
    perDay: usage.monthlyUsed / elapsed,
    safePerDay: usage.monthlyRemaining / Math.max(1, daysLeft),
  };
}

export default function AdminMessagingHealth() {
  const [data, setData] = useState<Record<Period, Health> | null>(null);
  const [period, setPeriod] = useState<Period>(7);
  const [metric, setMetric] = useState<(typeof METRICS)[number]["key"]>("messages");
  const [checks, setChecks] = useState<Check[]>([]);
  const [every, setEvery] = useState(0);
  const [scale, setScale] = useState(100);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError("");
    const started = performance.now();
    let ok = false;
    try {
      const [week, month] = await Promise.all(PERIODS.map(fetchHealth));
      setData({ 7: week, 30: month });
      ok = week.ably === "connected" && week.database === "available";
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to check messaging services.");
    } finally {
      const check = { id: Date.now(), ms: Math.round(performance.now() - started), ok };
      setChecks((current) => [...current.slice(-19), check]);
      setLoading(false);
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  useEffect(() => {
    if (!every) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, every * 1000);
    return () => window.clearInterval(timer);
  }, [every, load]);

  const health = data?.[period];
  const usage = health?.usage;
  const pace = usage && health ? getPace(usage, health.checkedAt) : null;
  const week = data?.[7].usage;
  const month = data?.[30].usage;
  const selected = METRICS.find((item) => item.key === metric) ?? METRICS[0];

  const exportCsv = () => {
    const rows = [["Metric", "Last 7 days", "Last 30 days"], ...METRICS.map(({ key, label }) => [label, week?.[key] ?? "", month?.[key] ?? ""])];
    const url = URL.createObjectURL(new Blob([rows.map((row) => row.join(",")).join("\n")], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "messaging-usage.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const services = [
    { label: "Ably realtime", icon: Radio, ok: health?.ably === "connected", on: "Connected", off: "Disconnected" },
    { label: "Database", icon: Database, ok: health?.database === "available", on: "Available", off: "Unavailable" },
  ];

  // Burn chart geometry (viewBox 320 x 150)
  const rate = pace ? (pace.perDay * scale) / 100 : 0;
  const projected = usage && pace ? usage.monthlyUsed + rate * (pace.total - pace.elapsed) : 0;
  const top = usage ? Math.max(usage.monthlyAllowance, projected, 1) * 1.1 : 1;
  const x = (day: number) => (pace ? 10 + (day / pace.total) * 300 : 10);
  const y = (value: number) => 135 - (value / top) * 125;
  const daysToLimit = usage && rate > 0 ? usage.monthlyRemaining / rate : Infinity;
  const limitDate = pace && daysToLimit < pace.daysLeft ? longDate(new Date(pace.now + daysToLimit * DAY)) : null;
  const percent = usage ? Math.min(100, usage.monthlyUsagePercent) : 0;
  const level = percent >= 90 ? "high" : percent >= 70 ? "medium" : "low";

  const earlier = week && month ? Math.max(0, month.messages - week.messages) : 0;
  const recentShare = week && month?.messages ? Math.min(100, (week.messages / month.messages) * 100) : 0;
  const trend = week && earlier ? ((week.messages / 7) / (earlier / 23) - 1) * 100 : null;
  const slowest = Math.max(1, ...checks.map((check) => check.ms));

  return (
    <section className={styles.section} aria-labelledby="messaging-health-heading" aria-busy={loading}>
      <Sky />
      <div className={styles.content}>
        <header className={styles.header}>
          <div>
            <h2 id="messaging-health-heading"><Activity aria-hidden="true" />Messaging services</h2>
            <p>{health ? <>Checked <time dateTime={health.checkedAt}>{new Date(health.checkedAt).toLocaleString()}</time></> : "Service status and Ably account usage"}</p>
          </div>
          <div className={styles.controls}>
            <div className={styles.segment} role="group" aria-label="Usage period">
              {PERIODS.map((days) => <button key={days} type="button" aria-pressed={period === days} onClick={() => setPeriod(days)}>{days} days</button>)}
            </div>
            <label className={styles.button}>
              <Timer size={16} aria-hidden="true" />
              <select value={every} onChange={(event) => setEvery(Number(event.target.value))} aria-label="Auto refresh">
                {INTERVALS.map((seconds) => <option key={seconds} value={seconds}>{seconds ? `Every ${seconds}s` : "Auto off"}</option>)}
              </select>
            </label>
            <button type="button" className={styles.button} onClick={exportCsv} disabled={!week && !month}><Download size={16} aria-hidden="true" />Export</button>
            <button type="button" className={styles.button} onClick={() => void load()} disabled={loading}><RefreshCw size={16} className={loading ? styles.spinning : undefined} aria-hidden="true" />Refresh</button>
          </div>
        </header>

        {error && <p className={styles.alert} role="alert"><AlertTriangle size={18} aria-hidden="true" />{error}</p>}
        {limitDate && <p className={styles.alert}><AlertTriangle size={18} aria-hidden="true" />{scale === 100 ? "At this pace" : "In this scenario"}, the allowance runs out around {limitDate}.</p>}

        {loading && !data ? <Skeleton /> : (
          <>
            <div className={styles.statusGrid}>
              {services.map(({ label, icon: Icon, ok, on, off }) => (
                <article key={label} className={styles.status} data-ok={ok}>
                  <span className={styles.icon}><Icon size={20} aria-hidden="true" /></span>
                  <div><p>{label}</p><strong>{!health ? "Unknown" : ok ? on : off}</strong></div>
                  <span className={styles.dot} aria-hidden="true" />
                </article>
              ))}
            </div>

            <div className={styles.metricGrid}>
              {METRICS.map(({ key, label, icon: Icon }) => (
                <button key={key} type="button" className={styles.metric} aria-pressed={metric === key} onClick={() => setMetric(key)}>
                  <span className={styles.icon}><Icon size={19} aria-hidden="true" /></span>
                  <span>{label}</span>
                  <strong>{usage ? format(usage[key]) : "—"}</strong>
                </button>
              ))}
            </div>

            <div className={styles.chartGrid}>
              {usage && pace && (
                <>
                  <article className={`${styles.card} ${styles.wide}`}>
                    <h3><TrendingUp size={18} aria-hidden="true" />Allowance forecast</h3>
                    <svg className={styles.chart} viewBox="0 0 320 150" role="img" aria-label={`${format(usage.monthlyUsed)} used, ${format(projected)} projected, allowance ${format(usage.monthlyAllowance)}`}>
                      <polygon className={styles.area} points={`${x(0)},135 ${x(pace.elapsed)},${y(usage.monthlyUsed)} ${x(pace.elapsed)},135`} />
                      <path className={styles.limit} d={`M10 ${y(usage.monthlyAllowance)}H310`} />
                      <path className={styles.line} d={`M${x(0)} 135L${x(pace.elapsed)} ${y(usage.monthlyUsed)}`} />
                      <path className={styles.forecast} d={`M${x(pace.elapsed)} ${y(usage.monthlyUsed)}L310 ${y(projected)}`} />
                      <circle className={styles.point} cx={x(pace.elapsed)} cy={y(usage.monthlyUsed)} r="4" />
                      <text x="10" y={y(usage.monthlyAllowance) - 4}>Allowance</text>
                      <text x="10" y="147">Cycle start</text>
                      <text x="310" y="147" textAnchor="end">{longDate(pace.renews)}</text>
                    </svg>
                    <label className={styles.slider}>
                      What if daily usage is {scale}% of average?
                      <input type="range" min="0" max="500" step="10" value={scale} onChange={(event) => setScale(Number(event.target.value))} />
                    </label>
                    <p className={styles.muted}>{format(projected)} projected by renewal. Lines show average pace, not daily history.</p>
                  </article>

                  <article className={styles.card} data-level={level}>
                    <h3><Gauge size={18} aria-hidden="true" />Monthly allowance</h3>
                    <Donut percent={percent} label={`${format(usage.monthlyUsagePercent, 1)}%`} caption="used" />
                    <p className={styles.muted}>{format(usage.monthlyUsed)} of {format(usage.monthlyAllowance)} messages, {format(usage.monthlyRemaining)} remaining</p>
                  </article>
                </>
              )}

              <article className={`${styles.card} ${styles.wide}`}>
                <h3><BarChart3 size={18} aria-hidden="true" />Daily average, 7 vs 30 days</h3>
                <div className={styles.columns}>
                  {METRICS.map(({ key, short, label }) => {
                    const values = [week?.[key], month?.[key]].map((value, i) => (value == null ? null : value / PERIODS[i]));
                    const max = Math.max(1e-9, ...values.map((value) => value ?? 0));
                    return (
                      <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)} aria-label={`${label}: ${format(values[0], 1)} per day over 7 days, ${format(values[1], 1)} over 30 days`}>
                        <svg viewBox="0 0 60 100" aria-hidden="true">
                          {values.map((value, i) => {
                            const height = ((value ?? 0) / max) * 96;
                            return <rect key={PERIODS[i]} className={i ? styles.second : styles.first} x={8 + i * 24} y={100 - height} width="20" height={height} rx="4" />;
                          })}
                        </svg>
                        <span>{short}</span>
                      </button>
                    );
                  })}
                </div>
                <p className={styles.muted}>{selected.label}: {format(week ? week[metric] : null)} in 7 days, {format(month ? month[metric] : null)} in 30 days. Green is 7 days, gold is 30.</p>
              </article>

              {week && month && (
                <article className={styles.card}>
                  <h3><PieChart size={18} aria-hidden="true" />Recent message share</h3>
                  <Donut percent={recentShare} label={`${format(recentShare)}%`} caption="last 7 days" />
                  <p className={styles.muted}>{trend == null ? "No earlier messages to compare." : `Daily volume is ${trend >= 0 ? "up" : "down"} ${format(Math.abs(trend))}% on the previous 23 days.`}</p>
                </article>
              )}

              <article className={`${styles.card} ${styles.full}`}>
                <h3><Activity size={18} aria-hidden="true" />Check response time</h3>
                <svg className={styles.history} viewBox="0 0 400 80" preserveAspectRatio="none" role="img" aria-label={`Last ${checks.length} checks, slowest ${slowest} milliseconds`}>
                  {checks.map(({ id, ms, ok }, i) => (
                    <rect key={id} className={ok ? styles.first : styles.failed} x={i * 20 + 3} y={80 - (ms / slowest) * 76} width="14" height={(ms / slowest) * 76} rx="3">
                      <title>{`${ms} ms, ${ok ? "healthy" : "problem"}`}</title>
                    </rect>
                  ))}
                </svg>
                <p className={styles.muted}>Latest {format(checks.at(-1)?.ms)} ms. {checks.filter((check) => check.ok).length} of {checks.length} checks healthy this visit.</p>
              </article>
            </div>

            {usage && health && <Renewal usage={usage} checkedAt={health.checkedAt} week={week?.messages} month={month?.messages} />}

            {health && !usage && (
              <p className={styles.alert}>{health.ably === "connected" ? "Ably is connected, but usage statistics are not available for this key or period." : "Ably could not be reached. Usage will return when the connection is restored."}</p>
            )}
          </>
        )}
      </div>
      <Scene />
    </section>
  );
}

function Compare({ rows, digits = 0 }: { rows: [string, number | undefined][]; digits?: number }) {
  const max = Math.max(1e-9, ...rows.map(([, value]) => value ?? 0));
  return (
    <ul className={styles.compare}>
      {rows.map(([label, value]) => (
        <li key={label}>
          <span>{label}</span>
          <strong>{format(value, digits)}</strong>
          <svg aria-hidden="true"><rect className={styles.first} width={`${((value ?? 0) / max) * 100}%`} height="100%" rx="5" /></svg>
        </li>
      ))}
    </ul>
  );
}

function Renewal({ usage, checkedAt, week, month }: { usage: Usage; checkedAt: string; week?: number; month?: number }) {
  const [picked, setPicked] = useState<number | null>(null);
  const { renews, now, total, elapsed, daysLeft, perDay, safePerDay } = getPace(usage, checkedAt);
  const { monthlyUsed: used, monthlyAllowance: allowance, monthlyRemaining: remaining } = usage;
  const start = renews.getTime() - total * DAY;
  const days = Math.round(total);
  const today = Math.min(days, Math.max(1, Math.ceil(elapsed)));
  const day = picked ?? today;
  const expected = (allowance * elapsed) / total;
  const gap = expected - used;
  const projected = perDay * total;
  const hours = Math.max(0, Math.floor((renews.getTime() - now) / 3_600_000));
  const runOut = (rate: number) =>
    rate > 0 && remaining / rate < (renews.getTime() - now) / DAY ? longDate(new Date(now + (remaining / rate) * DAY)) : "Lasts until renewal";
  const x = (d: number) => 10 + (d / total) * 300;
  const y = (value: number) => 130 - (Math.max(0, value) / Math.max(1, allowance)) * 120;
  const upcoming = [0, 1, 2, 3, 4, 5].map((i) => {
    const date = new Date(renews);
    date.setUTCMonth(date.getUTCMonth() + i);
    return date;
  });
  const details = [
    ["Cycle started", longDate(new Date(start))],
    ["Renews on", renews.toLocaleString()],
    ["Time left", `${Math.floor(hours / 24)} days ${hours % 24} hours`],
    ["Cycle length", `${days} days`],
    ["Allowance", format(allowance)],
    ["Used", format(used)],
    ["Remaining", format(remaining)],
    ["Even pace by today", format(expected)],
    [gap >= 0 ? "Under even pace by" : "Over even pace by", format(Math.abs(gap))],
    ["Average per day", format(perDay, 1)],
    ["Safe per day", format(safePerDay, 1)],
    ["Projected at renewal", format(projected)],
    [projected > allowance ? "Projected shortfall" : "Projected unused", format(Math.abs(allowance - projected))],
    ["Run-out date", runOut(perDay)],
  ];

  return (
    <>
      <h3 className={styles.heading}><CalendarClock size={20} aria-hidden="true" />Renewal in {daysLeft} days</h3>
      <div className={styles.chartGrid}>
        <article className={`${styles.card} ${styles.wide}`}>
          <h3><TrendingUp size={18} aria-hidden="true" />Allowance remaining</h3>
          <svg className={styles.chart} viewBox="0 0 320 145" role="img" aria-label={`${format(remaining)} of ${format(allowance)} remaining`}>
            <path className={styles.limit} d={`M10 10L310 130`} />
            <path className={styles.line} d={`M10 10L${x(elapsed)} ${y(remaining)}`} />
            <path className={styles.forecast} d={`M${x(elapsed)} ${y(remaining)}L310 ${y(allowance - projected)}`} />
            <circle className={styles.point} cx={x(elapsed)} cy={y(remaining)} r="4" />
            <text x="10" y="143">{longDate(new Date(start))}</text>
            <text x="310" y="143" textAnchor="end">{longDate(renews)}</text>
          </svg>
          <p className={styles.muted}>Gold is even spending, green is your average so far, dashed is the forecast.</p>
        </article>

        <article className={styles.card}>
          <h3><Timer size={18} aria-hidden="true" />Cycle time passed</h3>
          <Donut percent={(elapsed / total) * 100} label={`${format((elapsed / total) * 100)}%`} caption="of cycle" />
          <p className={styles.muted}>{format((used / Math.max(1, allowance)) * 100, 1)}% of the allowance is used.</p>
        </article>

        <article className={styles.card}>
          <h3><Gauge size={18} aria-hidden="true" />Allowance breakdown</h3>
          <Compare rows={[["Used", used], ["Remaining", remaining], ["Even pace by today", expected], ["Projected", projected]]} />
        </article>

        <article className={styles.card}>
          <h3><BarChart3 size={18} aria-hidden="true" />Daily rates</h3>
          <Compare digits={1} rows={[
            ["This cycle", perDay],
            ["Safe budget", safePerDay],
            ["Messages, 7 days", week == null ? undefined : week / 7],
            ["Messages, 30 days", month == null ? undefined : month / 30],
          ]} />
        </article>

        <article className={styles.card}>
          <h3><CalendarClock size={18} aria-hidden="true" />Cycle calendar</h3>
          <div className={styles.calendar}>
            {Array.from({ length: days }, (_, i) => i + 1).map((d) => (
              <button key={d} type="button" data-state={d < today ? "past" : d === today ? "today" : "next"} aria-pressed={d === day} onClick={() => setPicked(d)}>{d}</button>
            ))}
          </div>
          <p className={styles.muted}>Day {day}, {longDate(new Date(start + (day - 1) * DAY))}: even pace totals {format((allowance * day) / days)} by day end.</p>
        </article>

        <article className={`${styles.card} ${styles.full}`}>
          <h3><Activity size={18} aria-hidden="true" />What happens at different speeds</h3>
          <div className={styles.scroll}>
            <table className={styles.table}>
              <thead><tr><th>Speed</th><th>Per day</th><th>Total at renewal</th><th>Left over</th><th>Run-out date</th></tr></thead>
              <tbody>
                {[0.5, 1, 1.5, 2, 3].map((factor) => {
                  const end = used + perDay * factor * (total - elapsed);
                  return (
                    <tr key={factor}>
                      <th>{factor * 100}%</th><td>{format(perDay * factor, 1)}</td><td>{format(end)}</td>
                      <td>{format(Math.max(0, allowance - end))}</td><td>{runOut(perDay * factor)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>
      </div>

      <article className={styles.card}>
        <h3>Renewal details</h3>
        <dl className={styles.details}>
          {details.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}
        </dl>
      </article>

      <article className={styles.card}>
        <h3>Upcoming renewals</h3>
        <ol className={styles.upcoming}>
          {upcoming.map((date) => <li key={date.getTime()}>{longDate(date)}</li>)}
        </ol>
        <p className={styles.muted}>Dates after the next one assume a monthly cycle.</p>
      </article>
    </>
  );
}

function Donut({ percent, label, caption }: { percent: number; label: string; caption: string }) {
  return (
    <svg className={styles.donut} viewBox="0 0 120 120" role="img" aria-label={`${label} ${caption}`}>
      <circle cx="60" cy="60" r="50" />
      <circle cx="60" cy="60" r="50" pathLength="100" strokeDasharray={`${percent} 100`} transform="rotate(-90 60 60)" />
      <text x="60" y="62">{label}</text>
      <text x="60" y="78">{caption}</text>
    </svg>
  );
}

function Skeleton() {
  return (
    <div className={styles.skeleton} role="status" aria-label="Loading messaging services">
      <div className={styles.statusGrid}><span /><span /></div>
      <div className={styles.metricGrid}>{METRICS.map(({ key }) => <span key={key} />)}</div>
      <div className={styles.chartGrid}><span className={styles.wide} /><span /><span className={styles.wide} /><span /></div>
    </div>
  );
}

function Sky() {
  return (
    <svg className={styles.sky} viewBox="0 0 1200 300" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
      <circle className={styles.sunGlow} cx="1100" cy="70" r="55" />
      <circle className={styles.sun} cx="1100" cy="70" r="28" />
      {[[180, 70], [620, 40], [900, 150]].map(([cx, cy]) => (
        <g key={cx} transform={`translate(${cx} ${cy})`}>
          <path className={styles.cloud} d="M0 30a22 22 0 0 1 28-20 30 30 0 0 1 55 4 18 18 0 0 1 8 34H12A16 16 0 0 1 0 30Z" />
        </g>
      ))}
      <path className={styles.bird} d="M780 90q10-10 20 0q10-10 20 0M835 115q7-7 14 0q7-7 14 0" />
    </svg>
  );
}

function Scene() {
  return (
    <svg className={styles.scene} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path className={styles.hillFar} d="M0 170 200 80l150 70 190-90 220 110 170-85 270 95v40H0Z" />
      <path className={styles.hillNear} d="M0 180q200-60 400-5t400-5 400-10v60H0Z" />
      <path className={styles.water} d="M0 188h1200v32H0Z" />
      {[198, 210].map((cy) => <path key={cy} className={styles.ripple} d={`M-100 ${cy}${"q25-5 50 0t50 0 ".repeat(14)}`} />)}

      {[370, 395, 820].map((bx) => (
        <g key={bx} transform={`translate(${bx} 70)`}>
          <g className={styles.sway}>
            <path className={styles.stalk} d="M0 120V0" />
            <path className={styles.leaf} d="M0 30q18-20 36-12Q18 36 0 30ZM0 65q-18-20-36-12Q-18 71 0 65Z" />
          </g>
        </g>
      ))}

      <ellipse className={styles.rock} cx="600" cy="188" rx="85" ry="15" />
      <circle className={styles.aura} cx="600" cy="130" r="55" />
      <g className={styles.breathe}>
        <path className={styles.robe} d="M575 170q0-55 25-55t25 55Z" />
        <path className={styles.arms} d="M580 138q-12 28 18 34M620 138q12 28-18 34" />
        <ellipse className={styles.legs} cx="600" cy="174" rx="48" ry="12" />
        <circle className={styles.skin} cx="600" cy="102" r="14" />
        <path className={styles.hair} d="M586 101a14 14 0 0 1 28 0q-14-9-28 0ZM594 86a7 7 0 1 1 12 0Z" />
        <circle className={styles.skin} cx="600" cy="170" r="6" />
      </g>

      {[480, 720].map((lx) => (
        <g key={lx} transform={`translate(${lx} 194)`}>
          <ellipse className={styles.leaf} cy="4" rx="30" ry="6" />
          <path className={styles.petal} d="M0 2q-12-12 0-26 12 14 0 26ZM0 2q-24 0-24-18 18 0 24 18ZM0 2q24 0 24-18-18 0-24 18Z" />
        </g>
      ))}

      {[430, 540, 680, 770].map((lx) => (
        <g key={lx} transform={`translate(${lx} 60)`}>
          <path className={styles.falling} d="M0 0q10-10 18 0-8 10-18 0Z" />
        </g>
      ))}
    </svg>
  );
}