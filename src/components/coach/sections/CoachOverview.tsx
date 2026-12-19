"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Flame,
  LineChart,
  MapPin,
  NotebookPen,
  Pause,
  PieChart,
  Play,
  Sprout,
  Target,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  Video,
  Wind,
  ClipboardCheck,
  Activity,
  type LucideIcon,
} from "lucide-react";
import type { CoachTab } from "../CoachSidebar";
import styles from "./CoachOverview.module.css";

/* ---------- Types ---------- */
type Tone = "primary" | "secondary" | "accent" | "water";
interface Point {
  label: string;
  value: number;
}
interface ScheduleItem {
  id: string;
  student: string;
  course: string;
  time: string;
  mode: "video" | "in-person";
}
interface ActivityItem {
  id: string;
  text: string;
  time: string;
  kind: "student" | "course" | "note";
}
interface StudentProgress {
  id: string;
  name: string;
  progress: number;
}

interface CoachOverviewProps {
  assignedStudentsCount: number;
  activeAssignmentsCount: number;
  assignedCoursesCount: number;
  notesCount: number;
  weeklyGoal?: number;
  weeklySessions?: Point[];
  monthlySessions?: Point[];
  progressTrend?: Point[];
  studentProgress?: StudentProgress[];
  schedule?: ScheduleItem[];
  activity?: ActivityItem[];
  /** 84 values (12 weeks x 7 days), each 0-4 */
  practiceLevels?: number[];
  onNavigate?: (tab: CoachTab) => void;
}

const TONE: Record<Tone, string> = {
  primary: styles.tonePrimary,
  secondary: styles.toneSecondary,
  accent: styles.toneAccent,
  water: styles.toneWater,
};

const ACTIVITY_ICON: Record<ActivityItem["kind"], LucideIcon> = {
  student: UserPlus,
  course: BookOpen,
  note: FileText,
};

/* ---------- Chart helpers ---------- */
const W = 320;
const H = 170;
const PX = 30;
const TOP = 14;
const BASE = H - 26;

const smoothPath = (pts: { x: number; y: number }[]) =>
  pts.reduce((d, p, i, a) => {
    if (i === 0) return `M${p.x} ${p.y}`;
    const mx = (a[i - 1].x + p.x) / 2;
    return `${d} C${mx} ${a[i - 1].y} ${mx} ${p.y} ${p.x} ${p.y}`;
  }, "");

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

/* ---------- Small building blocks ---------- */
function Panel({
  title,
  Icon,
  tone = "primary",
  className = "",
  action,
  children,
}: {
  title: string;
  Icon: LucideIcon;
  tone?: Tone;
  className?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`${styles.panel} ${TONE[tone]} ${className}`}>
      <header className={styles.panelHead}>
        <h2 className={styles.panelTitle}>
          <span className={styles.panelIcon}>
            <Icon aria-hidden="true" />
          </span>
          {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}

function KpiCard({
  label,
  value,
  series,
  tone,
  Icon,
  onClick,
}: {
  label: string;
  value: number;
  series: number[];
  tone: Tone;
  Icon: LucideIcon;
  onClick: () => void;
}) {
  const shown = useCountUp(value);
  const first = series[0];
  const last = series[series.length - 1];
  const delta = first ? Math.round(((last - first) / first) * 100) : 0;
  const up = delta >= 0;
  const max = Math.max(...series, 1);
  const pts = series.map((v, i) => ({
    x: 4 + (i * 92) / (series.length - 1),
    y: 28 - (v / max) * 24,
  }));
  const line = smoothPath(pts);

  return (
    <button type="button" className={`${styles.kpi} ${TONE[tone]}`} onClick={onClick}>
      <span className={styles.kpiTop}>
        <span className={styles.kpiIcon}>
          <Icon aria-hidden="true" />
        </span>
        <span className={`${styles.delta} ${up ? styles.deltaUp : styles.deltaDown}`}>
          {up ? <TrendingUp aria-hidden="true" /> : <TrendingDown aria-hidden="true" />}
          {Math.abs(delta)}%
        </span>
      </span>
      <span className={styles.kpiLabel}>{label}</span>
      <strong className={styles.kpiValue}>{shown}</strong>
      <svg className={styles.spark} viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
        <path className={styles.sparkArea} d={`${line} L96 32 L4 32 Z`} />
        <path className={styles.sparkLine} d={line} pathLength={1} />
      </svg>
    </button>
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className={styles.seg} role="group">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          className={`${styles.segBtn} ${value === o.id ? styles.segBtnActive : ""}`}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function BreathingCard() {
  const [running, setRunning] = useState(false);
  const [inhale, setInhale] = useState(true);

  useEffect(() => {
    if (!running) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInhale(true);
    const id = setInterval(() => setInhale((p) => !p), 4000);
    return () => clearInterval(id);
  }, [running]);

  return (
    <Panel title="Mindful minute" Icon={Wind} tone="water" className={styles.span4}>
      <div className={styles.breathe}>
        <div className={`${styles.orb} ${running ? styles.orbRunning : ""}`}>
          <Wind aria-hidden="true" />
        </div>
        <p className={styles.breatheText} aria-live="polite">
          {running ? (inhale ? "Breathe in…" : "Breathe out…") : "Reset before your next session"}
        </p>
        <button type="button" className={styles.primaryBtn} onClick={() => setRunning((r) => !r)}>
          {running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          {running ? "Pause" : "Start"}
        </button>
      </div>
    </Panel>
  );
}

/* ---------- Main ---------- */
export default function CoachOverview({
  assignedStudentsCount,
  activeAssignmentsCount,
  assignedCoursesCount,
  notesCount,
  weeklyGoal = 0,
  weeklySessions = [],
  monthlySessions = [],
  progressTrend = [],
  studentProgress = [],
  schedule = [],
  activity = [],
  practiceLevels = Array.from({ length: 84 }, () => 0),
  onNavigate,
}: CoachOverviewProps) {
  const [range, setRange] = useState<"week" | "month">("week");
  const [barHover, setBarHover] = useState<number | null>(null);
  const [lineHover, setLineHover] = useState<number | null>(null);
  const [segHover, setSegHover] = useState<number | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());

  const go = (tab: CoachTab) => () => onNavigate?.(tab);

  /* Bar chart */
  const bars = range === "week" ? weeklySessions : monthlySessions;
  const barMax = Math.max(...bars.map((b) => b.value), 1);
  const slot = bars.length > 0 ? (W - PX - 8) / bars.length : W - PX - 8;
  const barW = slot * 0.55;
  const barActive = bars[barHover ?? Math.max(bars.length - 1, 0)] ?? { label: "No data", value: 0 };
  const barTotal = bars.reduce((s, b) => s + b.value, 0);

  /* Weekly goal */
  const weekTotal = weeklySessions.reduce((s, b) => s + b.value, 0);
  const goalPct = Math.min(Math.round((weekTotal / weeklyGoal) * 100), 100);
  const bestDay = weeklySessions.length > 0
    ? weeklySessions.reduce((a, b) => (b.value > a.value ? b : a), weeklySessions[0])
    : { label: "No sessions", value: 0 };

  /* Line chart */
  const lineMax = Math.max(...progressTrend.map((p) => p.value), 1);
  const lineStep = (W - PX - 14) / Math.max(progressTrend.length - 1, 1);
  const linePts = progressTrend.map((p, i) => ({
    x: PX + 4 + i * lineStep,
    y: BASE - (p.value / lineMax) * (BASE - TOP),
  }));
  const line = smoothPath(linePts);
  const lineActive = progressTrend[lineHover ?? Math.max(progressTrend.length - 1, 0)] ?? { label: "No data", value: 0 };

  /* Donut */
  const mix: { label: string; value: number; tone: Tone }[] = [
    { label: "Students", value: assignedStudentsCount, tone: "primary" },
    { label: "Active assignments", value: activeAssignmentsCount, tone: "secondary" },
    { label: "Courses", value: assignedCoursesCount, tone: "accent" },
    { label: "Notes", value: notesCount, tone: "water" },
  ];
  const mixTotal = mix.reduce((s, m) => s + m.value, 0);
  let offset = 0;

  const toggleDone = (id: string) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <div className={styles.overview}>
      {/* KPI row */}
      <div className={styles.kpis}>
        <KpiCard label="Assigned Students" value={assignedStudentsCount} series={[assignedStudentsCount]} tone="primary" Icon={Users} onClick={go("students")} />
        <KpiCard label="Active Assignments" value={activeAssignmentsCount} series={[activeAssignmentsCount]} tone="secondary" Icon={ClipboardCheck} onClick={go("students")} />
        <KpiCard label="Assigned Courses" value={assignedCoursesCount} series={[assignedCoursesCount]} tone="accent" Icon={BookOpen} onClick={go("courses")} />
        <KpiCard label="Session Notes" value={notesCount} series={[notesCount]} tone="water" Icon={NotebookPen} onClick={go("notes")} />
      </div>

      <div className={styles.grid}>
        {/* Sessions bar chart */}
        <Panel
          title="Sessions"
          Icon={BarChart3}
          className={styles.span7}
          action={
            <Segmented
              value={range}
              onChange={(r) => {
                setRange(r);
                setBarHover(null);
              }}
              options={[
                { id: "week", label: "Week" },
                { id: "month", label: "6 weeks" },
              ]}
            />
          }
        >
          <p className={styles.readout} aria-live="polite">
            <strong>{barActive.value}</strong> sessions on {barActive.label}
            <span className={styles.muted}> · {barTotal} in total</span>
          </p>
          <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sessions bar chart">
            {[0, 0.5, 1].map((f) => {
              const y = BASE - f * (BASE - TOP);
              return (
                <g key={f}>
                  <line className={styles.grid_line} x1={PX} x2={W - 4} y1={y} y2={y} />
                  <text className={styles.axis} x={PX - 6} y={y + 3} textAnchor="end">
                    {Math.round(barMax * f)}
                  </text>
                </g>
              );
            })}
            <g key={range}>
              {bars.map((b, i) => {
                const h = (b.value / barMax) * (BASE - TOP);
                const x = PX + i * slot + (slot - barW) / 2;
                return (
                  <g key={b.label}>
                    <rect
                      className={`${styles.bar} ${barHover === i ? styles.barActive : ""}`}
                      x={x}
                      y={BASE - h}
                      width={barW}
                      height={h}
                      rx={4}
                      tabIndex={0}
                      onMouseEnter={() => setBarHover(i)}
                      onMouseLeave={() => setBarHover(null)}
                      onFocus={() => setBarHover(i)}
                      onBlur={() => setBarHover(null)}
                    >
                      <title>{`${b.label}: ${b.value}`}</title>
                    </rect>
                    <text className={styles.axis} x={x + barW / 2} y={H - 8} textAnchor="middle">
                      {b.label}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </Panel>

        {/* Weekly goal ring */}
        <Panel title="Weekly goal" Icon={Target} tone="secondary" className={styles.span5}>
          <div className={styles.goal}>
            <svg className={styles.ring} viewBox="0 0 120 120" role="img" aria-label={`${goalPct}% of weekly goal`}>
              <g transform="rotate(-90 60 60)">
                <circle className={styles.ringTrack} cx="60" cy="60" r="48" pathLength={100} />
                <circle className={styles.ringValue} cx="60" cy="60" r="48" pathLength={100} strokeDasharray={`${goalPct} 100`} />
              </g>
              <text className={styles.ringNumber} x="60" y="62" textAnchor="middle">
                {goalPct}%
              </text>
              <text className={styles.axis} x="60" y="78" textAnchor="middle">
                of goal
              </text>
            </svg>
            <ul className={styles.goalStats}>
              <li>
                <span className={styles.muted}>Completed</span>
                <strong>{weekTotal} sessions</strong>
              </li>
              <li>
                <span className={styles.muted}>Target</span>
                <strong>{weeklyGoal} sessions</strong>
              </li>
              <li>
                <span className={styles.chip}>
                  <Flame aria-hidden="true" />
                  Busiest day: {bestDay.label}
                </span>
              </li>
            </ul>
          </div>
        </Panel>

        {/* Progress trend line */}
        <Panel title="Student progress" Icon={LineChart} tone="water" className={styles.span7}>
          <p className={styles.readout} aria-live="polite">
            <strong>{lineActive.value}%</strong> average on {lineActive.label}
          </p>
          <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Average progress trend">
            {[0, 0.5, 1].map((f) => {
              const y = BASE - f * (BASE - TOP);
              return (
                <g key={f}>
                  <line className={styles.grid_line} x1={PX} x2={W - 4} y1={y} y2={y} />
                  <text className={styles.axis} x={PX - 6} y={y + 3} textAnchor="end">
                    {Math.round(lineMax * f)}
                  </text>
                </g>
              );
            })}
            {linePts.length > 0 && (
              <>
                <path className={styles.area} d={`${line} L${linePts[linePts.length - 1].x} ${BASE} L${linePts[0].x} ${BASE} Z`} />
                <path className={styles.lineStroke} d={line} pathLength={1} />
              </>
            )}
            {linePts.map((p, i) => (
              <g key={progressTrend[i].label}>
                <text className={styles.axis} x={p.x} y={H - 8} textAnchor="middle">
                  {progressTrend[i].label}
                </text>
                <circle className={`${styles.dot} ${lineHover === i ? styles.dotActive : ""}`} cx={p.x} cy={p.y} r={lineHover === i ? 5 : 3.5} />
                <circle
                  className={styles.hit}
                  cx={p.x}
                  cy={p.y}
                  r={12}
                  tabIndex={0}
                  onMouseEnter={() => setLineHover(i)}
                  onMouseLeave={() => setLineHover(null)}
                  onFocus={() => setLineHover(i)}
                  onBlur={() => setLineHover(null)}
                />
              </g>
            ))}
          </svg>
        </Panel>

        {/* Workload donut */}
        <Panel title="Workload mix" Icon={PieChart} tone="accent" className={styles.span5}>
          <div className={styles.donutWrap}>
            <svg className={styles.donut} viewBox="0 0 120 120" role="img" aria-label="Workload distribution">
              <g transform="rotate(-90 60 60)">
                <circle className={styles.ringTrack} cx="60" cy="60" r="42" pathLength={100} />
                {mixTotal > 0 &&
                  mix.map((m, i) => {
                    const pct = (m.value / mixTotal) * 100;
                    const seg = Math.max(pct - 1, 0);
                    const el = (
                      <circle
                        key={m.label}
                        className={`${styles.seg_} ${TONE[m.tone]} ${segHover !== null && segHover !== i ? styles.segDim : ""}`}
                        cx="60"
                        cy="60"
                        r="42"
                        pathLength={100}
                        strokeDasharray={`${seg} ${100 - seg}`}
                        strokeDashoffset={-offset}
                      />
                    );
                    offset += pct;
                    return el;
                  })}
              </g>
              <text className={styles.ringNumber} x="60" y="62" textAnchor="middle">
                {segHover !== null ? mix[segHover].value : mixTotal}
              </text>
              <text className={styles.axis} x="60" y="77" textAnchor="middle">
                {segHover !== null ? mix[segHover].label : "Total"}
              </text>
            </svg>
            <ul className={styles.legend}>
              {mix.map((m, i) => (
                <li key={m.label}>
                  <button
                    type="button"
                    className={`${styles.legendBtn} ${TONE[m.tone]}`}
                    onMouseEnter={() => setSegHover(i)}
                    onMouseLeave={() => setSegHover(null)}
                    onFocus={() => setSegHover(i)}
                    onBlur={() => setSegHover(null)}
                  >
                    <span className={styles.legendDot} />
                    {m.label}
                    <strong>{m.value}</strong>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Panel>

        {/* Today's schedule */}
        <Panel
          title="Today"
          Icon={CalendarClock}
          className={styles.span4}
          action={
            <span className={styles.chip}>
              {done.size}/{schedule.length} done
            </span>
          }
        >
          {schedule.length === 0 ? (
            <p className={styles.muted}>No sessions scheduled for today.</p>
          ) : (
          <ul className={styles.list}>
            {schedule.map((s) => {
              const isDone = done.has(s.id);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    className={`${styles.row} ${isDone ? styles.rowDone : ""}`}
                    aria-pressed={isDone}
                    onClick={() => toggleDone(s.id)}
                  >
                    {isDone ? <CheckCircle2 className={styles.check} aria-hidden="true" /> : <Circle className={styles.check} aria-hidden="true" />}
                    <span className={styles.rowText}>
                      <strong>{s.student}</strong>
                      <span className={styles.muted}>{s.course}</span>
                    </span>
                    <span className={styles.meta}>
                      <Clock aria-hidden="true" />
                      {s.time}
                      {s.mode === "video" ? <Video aria-hidden="true" /> : <MapPin aria-hidden="true" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          )}
        </Panel>

        {/* Student progress bars */}
        <Panel
          title="Top students"
          Icon={Sprout}
          tone="secondary"
          className={styles.span4}
          action={
            <button type="button" className={styles.linkBtn} onClick={go("students")}>
              View all
            </button>
          }
        >
          {studentProgress.length === 0 ? (
            <p className={styles.muted}>No student progress data available.</p>
          ) : (
          <ul className={styles.list}>
            {studentProgress.map((s) => (
              <li key={s.id} className={styles.progressRow}>
                <span className={styles.progressHead}>
                  <strong>{s.name}</strong>
                  <span className={styles.muted}>{s.progress}%</span>
                </span>
                <progress className={styles.progress} value={s.progress} max={100} aria-label={`${s.name} progress`} />
              </li>
            ))}
          </ul>
          )}
        </Panel>

        <BreathingCard />

        {/* Practice heatmap */}
        <Panel title="Session consistency" Icon={Flame} className={styles.span8} action={<span className={styles.muted}>Last 12 weeks</span>}>
          <svg className={styles.heat} viewBox="0 0 192 112" role="img" aria-label="Session consistency heatmap">
            {practiceLevels.slice(0, 84).map((lvl, i) => (
              <rect
                key={i}
                className={styles[`lvl${Math.min(Math.max(lvl, 0), 4)}` as "lvl0"]}
                x={Math.floor(i / 7) * 16}
                y={(i % 7) * 16}
                width={13}
                height={13}
                rx={3}
              >
                <title>{`${lvl} sessions`}</title>
              </rect>
            ))}
          </svg>
          <div className={styles.heatLegend} aria-hidden="true">
            <span className={styles.muted}>Less</span>
            {[0, 1, 2, 3, 4].map((n) => (
              <svg key={n} viewBox="0 0 13 13" className={styles.swatch}>
                <rect className={styles[`lvl${n}` as "lvl0"]} width="13" height="13" rx="3" />
              </svg>
            ))}
            <span className={styles.muted}>More</span>
          </div>
        </Panel>

        {/* Activity feed */}
        <Panel title="Recent activity" Icon={Activity} tone="water" className={styles.span4}>
          {activity.length === 0 ? (
            <p className={styles.muted}>No recent activity.</p>
          ) : (
          <ul className={styles.list}>
            {activity.map((a) => {
              const Icon = ACTIVITY_ICON[a.kind];
              return (
                <li key={a.id} className={styles.feed}>
                  <span className={styles.feedIcon}>
                    <Icon aria-hidden="true" />
                  </span>
                  <span className={styles.rowText}>
                    <strong>{a.text}</strong>
                    <span className={styles.muted}>{new Date(a.time).toLocaleString()}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          )}
        </Panel>
      </div>

      {/* Bottom nature scene */}
      <svg className={styles.scene} viewBox="0 0 1200 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <circle className={styles.sunGlow} cx="220" cy="92" r="54" />
        <circle className={styles.sun} cx="220" cy="92" r="26" />
        <path className={styles.hillBack} d="M0 96C200 62 380 90 580 78S980 50 1200 84V150H0Z" />
        <path className={styles.hillFront} d="M0 116C240 90 460 112 700 102S1040 88 1200 108V150H0Z" />
        <g transform="translate(0 122)">
          <g className={styles.waveA}>
            <path className={styles.waveAShape} d="M0 12Q150 0 300 12T600 12T900 12T1200 12T1500 12T1800 12T2100 12T2400 12V30H0Z" />
          </g>
          <g className={styles.waveB}>
            <path className={styles.waveBShape} d="M0 16Q150 6 300 16T600 16T900 16T1200 16T1500 16T1800 16T2100 16T2400 16V30H0Z" />
          </g>
        </g>
        {[
          { x: 960, cls: styles.reedA },
          { x: 990, cls: styles.reedB },
          { x: 1130, cls: styles.reedC },
        ].map((r) => (
          <g key={r.x} transform={`translate(${r.x} 146)`}>
            <g className={`${styles.reed} ${r.cls}`}>
              <path className={styles.reedStem} d="M0 0C-3-26 2-46 6-64" />
              <ellipse className={styles.reedHead} cx="6" cy="-70" rx="3.5" ry="9" />
            </g>
          </g>
        ))}
        <g transform="translate(560 142)">
          <g className={styles.lotus}>
            <path className={styles.petal} d="M0 0C-12-12-10-28 0-36 8-26 10-12 0 0Z" transform="rotate(-50)" />
            <path className={styles.petal} d="M0 0C-12-12-10-28 0-36 8-26 10-12 0 0Z" transform="rotate(50)" />
            <path className={styles.petalMain} d="M0 0C-10-12-8-30 0-40 8-30 10-12 0 0Z" />
          </g>
        </g>
        <path className={`${styles.leaf} ${styles.leafOne}`} d="M0 0C6-8 16-8 22 0 16 8 6 8 0 0Z" />
        <path className={`${styles.leaf} ${styles.leafTwo}`} d="M0 0C6-8 16-8 22 0 16 8 6 8 0 0Z" />
      </svg>
    </div>
  );
}