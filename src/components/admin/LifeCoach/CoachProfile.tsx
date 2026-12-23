"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Trash2,
  Award,
  BadgeCheck,
  BookOpen,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Coffee,
  Copy,
  Flower2,
  Gauge,
  GraduationCap,
  Globe2,
  Languages,
  Loader2,
  Mail,
  Pause,
  Pencil,
  Phone,
  Play,
  Quote,
  Search,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
  Users,
  Video,
  Wind,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  ASSIGNMENT_STATUSES,
  AssignStudentsDrawer,
  Avatar,
  COACH_ROUTE,
  CoachFormDrawer,
  ErrorNotice,
  Segmented,
  Toast,
  WEEK_DAYS,
  WEEK_ORDER,
  addDays,
  buildWeek,
  formatDateKey,
  formatMinutes,
  formatTime,
  liveState,
  normalizeMeetings,
  safeTz,
  sendJson,
  toZoned,
  useCoachData,
  type AssignmentRow,
  type BookedSession,
  type CoachRow,
  type DaySlot,
} from "./coach-shared";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import shared from "../LifeCoachManagement.module.css";
import styles from "./CoachProfile.module.css";

/* ============================ Nature scenes ============================ */

/* ------------------------------- Data -------------------------------- */

const FRONT_PLUMES = [-72, -60, -48, -36, -24, -12, 0, 12, 24, 36, 48, 60, 72];
const BACK_PLUMES = [-66, -54, -42, -30, -18, -6, 6, 18, 30, 42, 54, 66];
const DELAYS = [styles.d0, styles.d1, styles.d2, styles.d3];
const RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const PETAL_ANGLES = [-64, -32, 32, 64, 0];

const BLADES = Array.from({ length: 48 }, (_, i) => {
  const x = 8 + i * 21;
  const height = 12 + ((i * 7) % 11);
  const lean = ((i % 3) - 1) * 4;
  return { x, d: `M${x} 259 Q${x + lean} ${259 - height / 2} ${x + lean * 1.6} ${259 - height}`, delay: DELAYS[i % 4] };
});

const FIREFLIES = [
  { x: 150, y: 175, delay: styles.d0 },
  { x: 330, y: 150, delay: styles.d2 },
  { x: 485, y: 190, delay: styles.d1 },
  { x: 590, y: 140, delay: styles.d3 },
  { x: 740, y: 178, delay: styles.d1 },
  { x: 830, y: 150, delay: styles.d0 },
  { x: 920, y: 190, delay: styles.d2 },
];

/* ------------------------------ Pieces ------------------------------- */

function Feather({ angle, index, back = false }: { angle: number; index: number; back?: boolean }) {
  return (
    <g transform={`rotate(${angle} 120 150)`}>
      <g className={`${styles.plume} ${back ? styles.plumeBack : ""} ${DELAYS[index % 4]}`}>
        <line className={styles.stem} x1="120" y1="150" x2="120" y2="54" />
        <ellipse className={styles.eyeOuter} cx="120" cy="62" rx="15" ry="26" />
        <ellipse className={styles.eyeMid} cx="120" cy="64" rx="9.5" ry="17" />
        <ellipse className={styles.eyeCore} cx="120" cy="66" rx="5" ry="9" />
        <circle className={styles.eyeDot} cx="120" cy="67" r="2.6" />
      </g>
    </g>
  );
}

/** Peacock facing front. Hover to fan the tail wider. */
function Peacock() {
  return (
    <g className={styles.peacock}>
      <g className={styles.spread}>
        {BACK_PLUMES.map((angle, i) => (
          <Feather key={`b${angle}`} angle={angle} index={i} back />
        ))}
        {FRONT_PLUMES.map((angle, i) => (
          <Feather key={`f${angle}`} angle={angle} index={i + 1} />
        ))}
      </g>

      <path className={styles.legs} d="M112 188 L109 202 M128 188 L131 202 M109 202 L103 203 M131 202 L137 203" />
      <ellipse className={styles.pBody} cx="120" cy="168" rx="23" ry="26" />
      <ellipse className={styles.pChest} cx="120" cy="172" rx="13" ry="18" />
      <path className={styles.pNeck} d="M108 160 C108 134 112 118 114 106 L126 106 C128 118 132 134 132 160 Z" />

      <g className={styles.pHead}>
        <circle cx="120" cy="99" r="9" />
        <path className={styles.pCrest} d="M120 91 L112 75 M120 91 L120 71 M120 91 L128 75" />
        <circle className={styles.pCrestTip} cx="112" cy="74" r="2.4" />
        <circle className={styles.pCrestTip} cx="120" cy="70" r="2.4" />
        <circle className={styles.pCrestTip} cx="128" cy="74" r="2.4" />
        <path className={styles.pBeak} d="M117 102 L120 110 L123 102 Z" />
        <circle className={styles.pEye} cx="115.5" cy="97" r="1.5" />
        <circle className={styles.pEye} cx="124.5" cy="97" r="1.5" />
      </g>
    </g>
  );
}

function Tree({ x, scale = 1, delay = styles.d0 }: { x: number; scale?: number; delay?: string }) {
  return (
    <g transform={`translate(${x} 252) scale(${scale})`}>
      <rect className={styles.trunk} x="-5" y="-62" width="10" height="62" rx="3" />
      <g className={`${styles.sway} ${delay}`}>
        <circle className={styles.canopyDark} cx="0" cy="-94" r="30" />
        <circle className={styles.canopy} cx="-21" cy="-74" r="22" />
        <circle className={styles.canopy} cx="21" cy="-72" r="23" />
      </g>
    </g>
  );
}

function Lotus({ x, y, scale = 1, delay }: { x: number; y: number; scale?: number; delay: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={`${styles.bob} ${delay}`}>
        <ellipse className={styles.pad} cx="0" cy="2" rx="24" ry="5" />
        {PETAL_ANGLES.map((angle) => (
          <path
            key={angle}
            className={`${styles.petal} ${angle === 0 ? styles.petalFront : ""}`}
            transform={`rotate(${angle})`}
            d="M0 0 C-7 -6 -6 -17 0 -23 C6 -17 7 -6 0 0 Z"
          />
        ))}
      </g>
    </g>
  );
}

function Meditator() {
  return (
    <g>
      <circle className={styles.aura} cx="50" cy="46" r="52" />
      <circle className={`${styles.auraRing} ${styles.d0}`} cx="50" cy="46" r="52" />
      <circle className={`${styles.auraRing} ${styles.d2}`} cx="50" cy="46" r="52" />

      <ellipse className={styles.rockDark} cx="50" cy="106" rx="50" ry="10" />
      <ellipse className={styles.rock} cx="50" cy="103" rx="46" ry="9" />
      <ellipse className={styles.cushion} cx="50" cy="98" rx="34" ry="6" />

      <g className={styles.breathe}>
        <path className={styles.robe} d="M50 38 C34 40 28 62 26 88 L74 88 C72 62 66 40 50 38 Z" />
        <path className={styles.arm} d="M37 50 C28 64 30 78 44 80 M63 50 C72 64 70 78 56 80" />
        <ellipse className={styles.skin} cx="50" cy="80" rx="8" ry="4" />
        <circle className={styles.skin} cx="50" cy="26" r="11" />
        <path className={styles.hair} d="M38.5 25 C38.5 11 61.5 11 61.5 25 C57 18 43 18 38.5 25 Z" />
      </g>
      <path className={styles.robeDark} d="M16 96 C18 82 82 82 84 96 C84 103 16 103 16 96 Z" />
    </g>
  );
}

function Butterfly() {
  return (
    <g className={styles.butterfly}>
      <ellipse className={styles.wing} cx="-6" cy="0" rx="7" ry="5" />
      <ellipse className={`${styles.wing} ${styles.wingRight}`} cx="6" cy="0" rx="7" ry="5" />
      <path className={styles.bugBody} d="M0 -4 L0 5" />
    </g>
  );
}

function Bird({ x, y, scale, motion }: { x: number; y: number; scale: number; motion: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={`${styles.flyer} ${motion}`}>
        <g className={styles.flap}>
          <path className={styles.birdWing} d="M-14 0 Q-7 -9 0 0 Q7 -9 14 0" />
        </g>
      </g>
    </g>
  );
}

/* ------------------------------ Scenes ------------------------------- */

/** Morning sky behind the profile header: sun, clouds, mountains and birds. */
export function HeroScene() {
  return (
    <svg className={styles.scene} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <circle className={styles.sunGlow} cx="800" cy="80" r="62" />
      <g className={styles.rays}>
        {RAY_ANGLES.map((angle) => (
          <line key={angle} x1="800" y1="38" x2="800" y2="22" transform={`rotate(${angle} 800 80)`} />
        ))}
      </g>
      <circle className={styles.sun} cx="800" cy="80" r="30" />

      <g transform="translate(-160 50)">
        <g className={styles.cloud}>
          <ellipse className={styles.cloudShade} cx="0" cy="14" rx="56" ry="12" />
          <circle cx="-18" cy="2" r="16" />
          <circle cx="8" cy="-6" r="21" />
          <circle cx="34" cy="4" r="15" />
        </g>
      </g>
      <g transform="translate(-300 110)">
        <g className={`${styles.cloud} ${styles.cloudSlow}`}>
          <ellipse className={styles.cloudShade} cx="0" cy="12" rx="44" ry="10" />
          <circle cx="-12" cy="2" r="13" />
          <circle cx="12" cy="-3" r="16" />
        </g>
      </g>

      <path
        className={styles.mountFar}
        d="M0 220 L0 150 L120 90 L220 150 L330 70 L460 160 L560 110 L700 170 L820 100 L960 160 L1080 95 L1200 150 L1200 220 Z"
      />
      <path
        className={styles.mountNear}
        d="M0 220 L0 182 C150 142 300 178 450 162 C650 142 800 188 1000 162 C1100 152 1150 166 1200 172 L1200 220 Z"
      />

      <Bird x={0} y={60} scale={1} motion="" />
      <Bird x={0} y={38} scale={0.75} motion={styles.flyerB} />
      <Bird x={0} y={92} scale={1.15} motion={styles.flyerC} />
    </svg>
  );
}

/** Meditation garden for the bottom of the page: pond, lotus, meditator, peacock, trees and fireflies. */
export function GroundScene() {
  return (
    <svg className={styles.scene} viewBox="0 0 1000 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path
        className={styles.hillFar}
        d="M0 190 C120 150 240 150 360 185 C480 215 560 140 700 160 C820 178 900 150 1000 175 L1000 260 L0 260 Z"
      />
      <path className={styles.hillMid} d="M0 215 C150 190 300 205 450 218 C600 230 760 195 1000 210 L1000 260 L0 260 Z" />
      <path className={styles.hillNear} d="M0 240 C200 230 400 242 600 238 C800 234 900 242 1000 236 L1000 260 L0 260 Z" />

      <Tree x={60} scale={1.1} />
      <Tree x={905} delay={styles.d2} />
      <Tree x={810} scale={0.65} delay={styles.d1} />

      <ellipse className={styles.water} cx="270" cy="247" rx="125" ry="13" />
      <ellipse className={styles.waterDeep} cx="270" cy="249" rx="95" ry="8" />
      <ellipse className={`${styles.ripple} ${styles.d0}`} cx="215" cy="248" rx="26" ry="5" />
      <ellipse className={`${styles.ripple} ${styles.d2}`} cx="320" cy="247" rx="26" ry="5" />
      <g transform="translate(190 249)">
        <g className={styles.koi}>
          <ellipse className={styles.koiBody} cx="0" cy="0" rx="9" ry="3.2" />
          <path className={styles.koiTail} d="M-8 0 L-15 -4 L-13 0 L-15 4 Z" />
        </g>
      </g>
      <Lotus x={225} y={243} delay={styles.d0} />
      <Lotus x={318} y={246} scale={0.8} delay={styles.d2} />

      <g transform="translate(392 145)">
        <Meditator />
      </g>

      <g transform="translate(540 90) scale(0.8)">
        <Peacock />
      </g>

      <g transform="translate(500 196)">
        <Butterfly />
      </g>

      {BLADES.map(({ x, d, delay }) => (
        <path key={x} className={`${styles.blade} ${delay}`} d={d} />
      ))}

      {FIREFLIES.map(({ x, y, delay }) => (
        <circle key={x} className={`${styles.firefly} ${delay}`} cx={x} cy={y} r="2.6" />
      ))}
    </svg>
  );
}

/* ============================== Page parts ============================== */

/* ------------------------------ Helpers ------------------------------- */

type TabId = "overview" | "schedule" | "sessions" | "students";
type DrawerType = "edit" | "assign" | null;

const TABS: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
  { id: "overview", label: "Overview", icon: User },
  { id: "schedule", label: "Schedule", icon: CalendarDays },
  { id: "sessions", label: "Sessions", icon: Video },
  { id: "students", label: "Students", icon: Users },
];

const LIVE_LABELS = {
  "in-session": "In a session now",
  free: "Free right now",
  off: "Outside working hours",
} as const;

const BREATH_STEPS = ["inhale", "hold", "exhale"] as const;
const BREATH_LABELS = { inhale: "Breathe in", hold: "Hold", exhale: "Breathe out" } as const;

const slotRange = (slot: DaySlot) => `${formatMinutes(slot.start)} – ${formatMinutes(slot.end)}`;

const matches = (query: string, ...fields: Array<string | null | undefined>) => {
  const needle = query.trim().toLowerCase();
  return !needle || fields.some((field) => field?.toLowerCase().includes(needle));
};

/** Counts up to the target once, unless the visitor prefers reduced motion. */
function useCountUp(target: number) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (time: number) => {
      const progress = Math.min((time - start) / 700, 1);
      setValue(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}

function StatTile({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number }) {
  const shown = useCountUp(value);
  return (
    <div className={styles.stat}>
      <span className={styles.statIcon}>
        <Icon size={17} aria-hidden="true" />
      </span>
      <div>
        <strong className={styles.statValue}>{shown}</strong>
        <span className={styles.statLabel}>{label}</span>
      </div>
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (next: string) => void; placeholder: string }) {
  return (
    <label className={styles.search}>
      <Search size={15} aria-hidden="true" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </label>
  );
}

/* ------------------------------ Schedule ------------------------------ */

type SlotView = "ALL" | "FREE" | "BOOKED";

const SLOT_VIEWS: Array<{ id: SlotView; label: string }> = [
  { id: "ALL", label: "All" },
  { id: "FREE", label: "Free" },
  { id: "BOOKED", label: "Booked" },
];

const isVisible = (slot: DaySlot, view: SlotView) =>
  view === "ALL" || (view === "FREE" ? slot.state === "free" : slot.state === "booked");

interface ScheduleProps {
  coach: CoachRow;
  sessions: BookedSession[];
  nowTs: number;
}

export function ScheduleTab({ coach, sessions, nowTs }: ScheduleProps) {
  const timezone = safeTz(coach.user.timezone);
  const clock = toZoned(nowTs, timezone);

  const [offset, setOffset] = useState(0);
  const [view, setView] = useState<SlotView>("ALL");
  const [selected, setSelected] = useState<BookedSession | null>(null);

  const week = useMemo(
    () => buildWeek(coach, sessions, addDays(clock.dateKey, offset * 7)),
    [coach, sessions, clock.dateKey, offset]
  );

  const totals = useMemo(() => {
    const free = week.reduce((sum, day) => sum + day.free, 0);
    const booked = week.reduce((sum, day) => sum + day.booked, 0);
    return {
      free,
      booked,
      working: week.filter((day) => day.working).length,
      load: free + booked ? Math.round((booked / (free + booked)) * 100) : 0,
    };
  }, [week]);

  const moveWeek = (next: number) => {
    setOffset(next);
    setSelected(null);
  };

  const toggleSession = (session: BookedSession) =>
    setSelected((current) => (current?.bookingId === session.bookingId ? null : session));

  const rangeLabel = `${formatDateKey(week[0].dateKey, { month: "short", day: "numeric" })} – ${formatDateKey(week[6].dateKey, { month: "short", day: "numeric", year: "numeric" })}`;

  const tiles: Array<{ icon: LucideIcon; label: string; value: string | number; tone?: string }> = [
    { icon: CalendarDays, label: "Free slots", value: totals.free, tone: "free" },
    { icon: Video, label: "Booked sessions", value: totals.booked, tone: "booked" },
    { icon: CalendarClock, label: "Working days", value: totals.working },
    { icon: Gauge, label: "Week load", value: `${totals.load}%` },
  ];

  return (
    <div className={styles.stack}>
      <div className={styles.scheduleBar}>
        <div className={styles.weekNav}>
          <button type="button" className={shared.iconBtn} aria-label="Previous week" onClick={() => moveWeek(offset - 1)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <strong className={styles.rangeLabel}>{rangeLabel}</strong>
          <button type="button" className={shared.iconBtn} aria-label="Next week" onClick={() => moveWeek(offset + 1)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <button type="button" className={shared.ghostBtn} onClick={() => moveWeek(0)} disabled={offset === 0}>
            Today
          </button>
        </div>
        <Segmented label="Show slots" options={SLOT_VIEWS} value={view} onChange={setView} />
      </div>

      <div className={styles.summaryRow}>
        {tiles.map(({ icon: Icon, label, value, tone }) => (
          <div key={label} className={styles.summaryTile} data-tone={tone}>
            <Icon size={20} aria-hidden="true" />
            <div>
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          </div>
        ))}
      </div>

      <ul className={styles.legend} aria-label="Legend">
        <li><span className={styles.legendDot} />Free</li>
        <li><span className={styles.legendDot} data-tone="booked" />Booked</li>
        <li><span className={styles.legendDot} data-tone="break" />Break</li>
      </ul>

      <div className={styles.dayGrid}>
        {week.map((day) => {
          const isToday = day.dateKey === clock.dateKey;
          const slotCount = day.slots.filter((slot) => slot.state !== "break").length;
          const visibleSlots = day.slots.filter((slot) => isVisible(slot, view));
          const visibleExtra = view === "FREE" ? [] : day.extra;
          const isEmpty = visibleSlots.length === 0 && visibleExtra.length === 0;

          return (
            <section key={day.dateKey} className={styles.day} data-today={isToday} data-off={!day.working}>
              <header className={styles.dayHead}>
                <div>
                  <h4 className={styles.dayName}>{formatDateKey(day.dateKey, { weekday: "short" })}</h4>
                  <span className={styles.dayDate}>{formatDateKey(day.dateKey, { month: "short", day: "numeric" })}</span>
                </div>
                {isToday && <span className={styles.todayBadge}>Today</span>}
              </header>

              {day.working && (
                <>
                  <progress
                    className={styles.dayMeter}
                    max={Math.max(slotCount, 1)}
                    value={Math.min(day.booked, slotCount)}
                    aria-label="Booked share of the day"
                  />
                  <p className={styles.dayCounts}>
                    {day.free} free, {day.booked} booked{day.max ? `, max ${day.max}` : ""}
                  </p>
                </>
              )}

              {!day.working && day.extra.length === 0 ? (
                <p className={styles.dayOff}>
                  <Coffee size={15} aria-hidden="true" />
                  Day off
                </p>
              ) : isEmpty ? (
                <p className={styles.dayOff}>No {view === "FREE" ? "free" : "booked"} slots</p>
              ) : (
                <ul className={styles.slotList}>
                  {visibleSlots.map((slot) => {
                    const past = day.dateKey < clock.dateKey || (isToday && slot.end <= clock.minutes);
                    const label = formatMinutes(slot.start);

                    if (slot.state === "booked" && slot.session) {
                      const session = slot.session;
                      return (
                        <li key={`${slot.start}-s`}>
                          <button
                            type="button"
                            className={styles.slot}
                            data-state="booked"
                            data-past={past}
                            data-selected={selected?.bookingId === session.bookingId}
                            title={`${slotRange(slot)}, ${session.customerName}`}
                            onClick={() => toggleSession(session)}
                          >
                            <User size={12} aria-hidden="true" />
                            {label}
                          </button>
                        </li>
                      );
                    }

                    return (
                      <li key={`${slot.start}-${slot.state}`}>
                        <span
                          className={styles.slot}
                          data-state={slot.state}
                          data-past={past}
                          title={slot.state === "break" ? `Break ${slotRange(slot)}` : slotRange(slot)}
                        >
                          {slot.state === "break" && <Coffee size={12} aria-hidden="true" />}
                          {label}
                        </span>
                      </li>
                    );
                  })}

                  {visibleExtra.map((session) => (
                    <li key={session.bookingId}>
                      <button
                        type="button"
                        className={styles.slot}
                        data-state="booked"
                        data-selected={selected?.bookingId === session.bookingId}
                        title={`Outside regular hours, ${session.customerName}`}
                        onClick={() => toggleSession(session)}
                      >
                        <User size={12} aria-hidden="true" />
                        {formatMinutes(session.minutes)}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {selected && (
        <aside className={styles.sessionDetail} aria-live="polite">
          <header className={styles.sessionDetailHead}>
            <h4>
              <Video size={16} aria-hidden="true" />
              {selected.sessionName}
            </h4>
            <button type="button" className={shared.iconBtn} aria-label="Close details" onClick={() => setSelected(null)}>
              <X size={16} aria-hidden="true" />
            </button>
          </header>
          <dl className={styles.detailGrid}>
            <div>
              <dt>Client</dt>
              <dd>{selected.customerName}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>
                <a className={styles.mailLink} href={`mailto:${selected.customerEmail}`}>
                  <Mail size={13} aria-hidden="true" />
                  {selected.customerEmail}
                </a>
              </dd>
            </div>
            <div>
              <dt>When</dt>
              <dd>
                {formatDateKey(selected.dateKey, { weekday: "long", month: "long", day: "numeric" })} at {formatMinutes(selected.minutes)}
              </dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <span className={styles.statusBadge} data-status={selected.meetingStatus}>
                  {selected.meetingStatus}
                </span>
              </dd>
            </div>
          </dl>
        </aside>
      )}

      <p className={styles.note}>
        <CalendarClock size={14} aria-hidden="true" />
        All times are in the coach&apos;s time zone ({timezone}).
      </p>
    </div>
  );
}

/* ------------------------------ Sessions ------------------------------ */

type SessionView = "UPCOMING" | "PAST" | "ALL";

interface SessionsProps {
  sessions: BookedSession[];
  nowTs: number;
  timezone: string;
}

export function SessionsTab({ sessions, nowTs, timezone }: SessionsProps) {
  const [view, setView] = useState<SessionView>("UPCOMING");
  const [query, setQuery] = useState("");

  const { upcoming, past } = useMemo(() => {
    const isUpcoming = (session: BookedSession) => session.timestamp >= nowTs && session.meetingStatus !== "CANCELLED";
    return {
      upcoming: sessions.filter(isUpcoming).sort((a, b) => a.timestamp - b.timestamp),
      past: sessions.filter((session) => !isUpcoming(session)).sort((a, b) => b.timestamp - a.timestamp),
    };
  }, [sessions, nowTs]);

  const views: Array<{ id: SessionView; label: string }> = [
    { id: "UPCOMING", label: `Upcoming (${upcoming.length})` },
    { id: "PAST", label: `Past (${past.length})` },
    { id: "ALL", label: `All (${sessions.length})` },
  ];

  const base = view === "UPCOMING" ? upcoming : view === "PAST" ? past : [...upcoming, ...past];
  const list = base.filter((s) => matches(query, s.customerName, s.customerEmail, s.sessionName));

  return (
    <div className={styles.stack}>
      <div className={styles.toolbar}>
        <Segmented label="Filter sessions" options={views} value={view} onChange={setView} />
        <SearchBox value={query} onChange={setQuery} placeholder="Search client or session" />
      </div>
      <span className={styles.note}>
        <CalendarClock size={14} aria-hidden="true" />
        Times in {timezone}
      </span>

      {list.length === 0 ? (
        <div className={shared.empty}>
          <CalendarDays size={28} aria-hidden="true" />
          <p>{query ? "No sessions match your search." : `No ${view === "ALL" ? "" : view.toLowerCase() + " "}client sessions.`}</p>
        </div>
      ) : (
        <ul className={styles.sessionList}>
          {list.map((session) => (
            <li key={session.bookingId} className={styles.sessionItem} data-status={session.meetingStatus}>
              <div className={styles.dateBlock}>
                <span>{formatDateKey(session.dateKey, { month: "short" })}</span>
                <strong>{formatDateKey(session.dateKey, { day: "numeric" })}</strong>
              </div>
              <div className={styles.sessionInfo}>
                <strong>{session.sessionName}</strong>
                <span>{session.customerName}</span>
                <a className={styles.mailLink} href={`mailto:${session.customerEmail}`}>
                  <Mail size={12} aria-hidden="true" />
                  {session.customerEmail}
                </a>
                <span>
                  {formatDateKey(session.dateKey, { weekday: "long" })} at {formatMinutes(session.minutes)}
                </span>
              </div>
              <span className={styles.statusBadge} data-status={session.meetingStatus}>
                {session.meetingStatus}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------ Overview ------------------------------ */

/** A 4-4-4 breathing guide. The orb grows on inhale and shrinks on exhale. */
function BreathCard({ name }: { name: string }) {
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!running) {
      setStep(0);
      return;
    }
    const timer = setInterval(() => setStep((current) => (current + 1) % BREATH_STEPS.length), 4000);
    return () => clearInterval(timer);
  }, [running]);

  const phase = running ? BREATH_STEPS[step] : "rest";

  return (
    <article className={`${styles.card} ${styles.breath}`}>
      <h4 className={styles.cardTitle}>
        <Wind size={16} aria-hidden="true" />
        Take a mindful pause
      </h4>
      <div className={styles.breathStage}>
        <span className={styles.breathOrb} data-step={phase} />
        <Flower2 className={styles.breathIcon} size={30} aria-hidden="true" />
      </div>
      <strong className={styles.breathLabel} aria-live="polite">
        {phase === "rest" ? "Ready when you are" : BREATH_LABELS[phase]}
      </strong>
      <p className={styles.breathHint}>One minute of slow breathing before you meet {name.split(" ")[0]}.</p>
      <button type="button" className={shared.secondaryBtn} onClick={() => setRunning((value) => !value)}>
        {running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
        <span>{running ? "Stop" : "Start breathing"}</span>
      </button>
    </article>
  );
}

function OverviewTab({ coach }: { coach: CoachRow }) {
  const hoursByDay = useMemo(
    () => new Map(coach.weeklyAvailability.filter((row) => row.isActive !== false).map((row) => [row.dayOfWeek, row])),
    [coach.weeklyAvailability]
  );
  const rule = coach.weeklyAvailability[0];

  const credentials: Array<{ icon: LucideIcon; label: string; value: string | null }> = [
    { icon: GraduationCap, label: "Qualifications", value: coach.qualifications },
    { icon: BadgeCheck, label: "Certifications", value: coach.certifications },
    { icon: Languages, label: "Languages", value: coach.languages.join(", ") },
  ];

  return (
    <div className={styles.overviewGrid}>
      <div className={styles.stack}>
        <article className={styles.card}>
          <h4 className={styles.cardTitle}>
            <User size={16} aria-hidden="true" />
            About
          </h4>
          <p className={styles.lead}>{coach.shortBio || "No short bio added."}</p>
          {coach.biography && <p className={styles.prose}>{coach.biography}</p>}
          {coach.philosophy && (
            <blockquote className={styles.quote}>
              <Quote size={16} aria-hidden="true" />
              {coach.philosophy}
            </blockquote>
          )}
        </article>

        <article className={styles.card}>
          <h4 className={styles.cardTitle}>
            <Award size={16} aria-hidden="true" />
            Expertise
          </h4>
          {coach.specializations.length > 0 && (
            <div className={shared.tagRow}>
              {coach.specializations.map((item) => (
                <span key={item} className={shared.tag}>
                  {item}
                </span>
              ))}
            </div>
          )}
          {credentials
            .filter((item) => item.value)
            .map(({ icon: Icon, label, value }) => (
              <p key={label} className={styles.credential}>
                <Icon size={15} aria-hidden="true" />
                <span>
                  <strong>{label}</strong>
                  {value}
                </span>
              </p>
            ))}
        </article>

        <article className={styles.card}>
          <h4 className={styles.cardTitle}>
            <BookOpen size={16} aria-hidden="true" />
            Courses
          </h4>
          {coach.courses.length === 0 ? (
            <p className={shared.muted}>No courses assigned to this coach.</p>
          ) : (
            <div className={shared.tagRow}>
              {coach.courses.map(({ course }) => (
                <span key={course.id} className={shared.tag}>
                  {course.title}
                </span>
              ))}
            </div>
          )}
        </article>
      </div>

      <div className={styles.sideStack}>
        <article className={styles.card}>
          <h4 className={styles.cardTitle}>
            <CalendarClock size={16} aria-hidden="true" />
            Weekly hours
          </h4>
          {rule && (
            <p className={shared.muted}>
              {rule.sessionMinutes} min sessions{rule.maxSessions ? `, up to ${rule.maxSessions} per day` : ""}
            </p>
          )}
          {coach.weeklyAvailability.length === 0 ? (
            <p className={shared.muted}>No weekly availability configured.</p>
          ) : (
            <ul className={styles.hoursList}>
              {WEEK_ORDER.map((dayIndex) => {
                const row = hoursByDay.get(dayIndex);
                return (
                  <li key={dayIndex} className={styles.hoursRow} data-off={!row}>
                    <span className={styles.hoursDay}>{WEEK_DAYS[dayIndex].label}</span>
                    {row ? (
                      <span className={styles.hoursTime}>
                        {formatTime(row.startLocal)} – {formatTime(row.endLocal)}
                        {row.breakStartLocal && row.breakEndLocal && (
                          <em>
                            <Coffee size={12} aria-hidden="true" />
                            {formatTime(row.breakStartLocal)} – {formatTime(row.breakEndLocal)}
                          </em>
                        )}
                      </span>
                    ) : (
                      <span className={styles.hoursOff}>Off</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </article>

        <BreathCard name={coach.user.name} />
      </div>
    </div>
  );
}

/* ------------------------------ Students ------------------------------ */

interface StudentsTabProps {
  assignments: AssignmentRow[];
  onAssign: () => void;
  onStatusChange: (assignmentId: string, status: string) => void;
}

function StudentsTab({ assignments, onAssign, onStatusChange }: StudentsTabProps) {
  const [status, setStatus] = useState("ALL");
  const [query, setQuery] = useState("");

  const options = useMemo(
    () => [
      { id: "ALL", label: `All (${assignments.length})` },
      ...ASSIGNMENT_STATUSES.map((item) => ({
        id: item,
        label: `${item} (${assignments.filter((a) => a.assignmentStatus === item).length})`,
      })),
    ],
    [assignments]
  );

  const visible = assignments.filter(
    (a) =>
      (status === "ALL" || a.assignmentStatus === status) &&
      matches(query, a.student.name, a.student.email, a.course?.title)
  );

  return (
    <div className={styles.stack}>
      <div className={styles.toolbar}>
        <h4 className={styles.cardTitle}>
          <UserCheck size={16} aria-hidden="true" />
          Students
        </h4>
        <button type="button" className={shared.secondaryBtn} onClick={onAssign}>
          <UserPlus size={16} aria-hidden="true" />
          <span>Assign students</span>
        </button>
      </div>

      <div className={styles.toolbar}>
        <Segmented label="Filter by status" options={options} value={status} onChange={setStatus} />
        <SearchBox value={query} onChange={setQuery} placeholder="Search student or course" />
      </div>

      {visible.length === 0 ? (
        <div className={shared.empty}>
          <ClipboardList size={28} aria-hidden="true" />
          <p>{assignments.length === 0 ? "No students assigned yet." : "No students match these filters."}</p>
        </div>
      ) : (
        <ul className={styles.studentList}>
          {visible.map((assignment) => (
            <li key={assignment.id} className={styles.studentItem}>
              <Avatar name={assignment.student.name} size="sm" />
              <div className={styles.studentMeta}>
                <strong>{assignment.student.name}</strong>
                <span>{assignment.student.email}</span>
              </div>
              <span className={shared.tag}>{assignment.course?.title || "General Mentorship"}</span>
              <select
                value={assignment.assignmentStatus}
                onChange={(e) => onStatusChange(assignment.id, e.target.value)}
                className={`${shared.input} ${styles.statusSelect}`}
                data-status={assignment.assignmentStatus}
                aria-label={`Status for ${assignment.student.name}`}
              >
                {ASSIGNMENT_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* -------------------------------- Page -------------------------------- */

export default function CoachProfile({
  coachId,
  onBack,
}: {
  coachId?: string;
  onBack?: () => void;
} = {}) {
  const params = useParams<{ id: string }>();
  const id = coachId || params?.id;
  const { coaches, courses, students, assignments, meetings, loading, error, setError, reload } = useCoachData(true);

  const [tab, setTab] = useState<TabId>("overview");
  const [drawer, setDrawer] = useState<DrawerType>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawer(null);
    setError(null);
  }, [setError]);
  const dismissNotice = useCallback(() => setNotice(null), []);

  const coach = coaches.find((item) => item.id === id) ?? null;
  const timezone = safeTz(coach?.user.timezone);
  const clock = toZoned(now, timezone);

  const sessions = useMemo(
    () => (coach ? normalizeMeetings(meetings.filter((m) => m.coachName === coach.user.name), timezone) : []),
    [coach, meetings, timezone]
  );
  const week = useMemo(() => (coach ? buildWeek(coach, sessions, clock.dateKey) : []), [coach, sessions, clock.dateKey]);
  const coachAssignments = useMemo(() => assignments.filter((a) => a.coach.id === id), [assignments, id]);

  const nextFree = useMemo(() => {
    for (const day of week) {
      const slot = day.slots.find(
        (item) => item.state === "free" && (day.dateKey > clock.dateKey || item.start >= clock.minutes)
      );
      if (slot) return { dateKey: day.dateKey, start: slot.start };
    }
    return null;
  }, [week, clock.dateKey, clock.minutes]);

  const upcomingCount = sessions.filter((s) => s.timestamp >= now && s.meetingStatus !== "CANCELLED").length;
  const activeStudents = coachAssignments.filter((a) => a.assignmentStatus === "ACTIVE").length;
  const live = liveState(week[0], clock.minutes);
  const weekFree = week.reduce((sum, day) => sum + day.free, 0);
  const weekBooked = week.reduce((sum, day) => sum + day.booked, 0);

  const handleSaved = (message: string) => {
    setDrawer(null);
    setNotice(message);
    void reload();
  };

  const toggleStatus = async () => {
    if (!coach) return;
    const { ok, data } = await sendJson(`/api/admin/coaches/${coach.id}`, "PATCH", {
      status: coach.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
    });
    if (!ok) setError(data.error || "Failed to update coach status.");
    await reload();
  };

  const updateAssignmentStatus = async (assignmentId: string, assignmentStatus: string) => {
    const { ok, data } = await sendJson("/api/admin/coaches/assignments", "PATCH", { assignmentId, assignmentStatus });
    if (!ok) setError(data.error || "Failed to update assignment.");
    await reload();
  };

  const copyEmail = async () => {
    if (!coach) return;
    try {
      await navigator.clipboard.writeText(coach.user.email);
      setNotice("Email copied to clipboard.");
    } catch {
      setError("Could not copy the email. Select it and copy manually.");
    }
  };

  const onTabKeyDown = (event: React.KeyboardEvent) => {
    const index = TABS.findIndex((item) => item.id === tab);
    const last = TABS.length - 1;
    const target =
      event.key === "ArrowRight" ? (index + 1) % TABS.length
      : event.key === "ArrowLeft" ? (index + last) % TABS.length
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : -1;
    if (target < 0) return;
    event.preventDefault();
    setTab(TABS[target].id);
    document.getElementById(`coach-tab-${TABS[target].id}`)?.focus();
  };

  const backLink = onBack ? (
    <button type="button" onClick={onBack} className={styles.backLink}>
      <ArrowLeft size={16} aria-hidden="true" />
      <span>All coaches</span>
    </button>
  ) : (
    <Link href={COACH_ROUTE} className={styles.backLink}>
      <ArrowLeft size={16} aria-hidden="true" />
      <span>All coaches</span>
    </Link>
  );

  if (loading) {
    return (
      <div className={styles.state} role="status">
        <Loader2 size={20} className={shared.spin} aria-hidden="true" />
        <span>Loading coach profile...</span>
      </div>
    );
  }

  if (!coach) {
    return (
      <div className={styles.page}>
        {backLink}
        <div className={shared.empty}>
          <Users size={28} aria-hidden="true" />
          <p>{error || "This life coach could not be found."}</p>
        </div>
      </div>
    );
  }

  const isActive = coach.status === "ACTIVE";
  const counts: Partial<Record<TabId, number>> = { sessions: upcomingCount, students: coachAssignments.length };

  const stats: Array<{ icon: LucideIcon; label: string; value: number }> = [
    { icon: UserCheck, label: "Active students", value: activeStudents },
    { icon: ClipboardList, label: "Total assignments", value: coach.assignments.length },
    { icon: BookOpen, label: "Courses", value: coach.courses.length },
    { icon: Video, label: "Booked this week", value: weekBooked },
    { icon: CalendarDays, label: "Free slots this week", value: weekFree },
  ];

  return (
    <div className={styles.page}>
      {backLink}

      <header className={styles.hero}>
        <div className={styles.banner}>
          <HeroScene />
        </div>

        <div className={styles.heroBody}>
          <span className={styles.avatarWrap}>
            <Avatar name={coach.user.name} size="xl" />
          </span>
          <div className={styles.identity}>
            <h2 className={styles.name}>{coach.user.name}</h2>
            <p className={styles.role}>
              {coach.designation}, {coach.experienceYears} yrs experience
            </p>
            <ul className={styles.contacts}>
              <li>
                <Mail size={14} aria-hidden="true" />
                <span>{coach.user.email}</span>
                <button type="button" className={styles.contactBtn} aria-label="Copy email" onClick={copyEmail}>
                  <Copy size={13} aria-hidden="true" />
                </button>
              </li>
              <li>
                <Phone size={14} aria-hidden="true" />
                <span>{coach.user.phone || coach.phone || "Phone not provided"}</span>
              </li>
              <li>
                <Globe2 size={14} aria-hidden="true" />
                <span>
                  {coach.user.countryCode || "Location incomplete"}, {timezone}, {formatMinutes(clock.minutes)} now
                </span>
              </li>
            </ul>
          </div>

          <div className={styles.actions}>
            <span className={styles.liveBadge} data-state={isActive ? live : "inactive"}>
              <span className={styles.liveDot} aria-hidden="true" />
              {isActive ? LIVE_LABELS[live] : "Inactive"}
            </span>
            <button type="button" role="switch" aria-checked={isActive} className={styles.switch} onClick={toggleStatus}>
              <span className={styles.switchTrack}>
                <span className={styles.switchThumb} />
              </span>
              <span>{isActive ? "Active" : "Inactive"}</span>
            </button>
            <button
              type="button"
              className={shared.secondaryBtn}
              onClick={async () => {
                const current = Boolean((coach as { showOnHomepage?: boolean }).showOnHomepage ?? true);
                const res = await fetch(`/api/admin/coaches/${coach.id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ showOnHomepage: !current }),
                });
                if (res.ok) reload();
              }}
              title="Toggle Homepage Visibility"
            >
              <span>
                {(coach as { showOnHomepage?: boolean }).showOnHomepage === false
                  ? "Hidden on Home"
                  : "Shown on Home"}
              </span>
            </button>
            <button type="button" className={shared.primaryBtn} onClick={() => setDrawer("edit")}>
              <Pencil size={15} aria-hidden="true" />
              <span>Edit settings</span>
            </button>
            <button
              type="button"
              className={shared.secondaryBtn}
              onClick={() => setConfirmDelete(true)}
              title="Delete Life Coach"
            >
              <Trash2 size={15} aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        <div className={styles.nextUp}>
          <Sparkles size={16} aria-hidden="true" />
          <p className={styles.nextText}>
            {nextFree ? (
              <>
                Next free slot:{" "}
                <strong>
                  {formatDateKey(nextFree.dateKey, { weekday: "long", month: "short", day: "numeric" })} at {formatMinutes(nextFree.start)}
                </strong>
              </>
            ) : (
              "No free slots left this week."
            )}
          </p>
          <button type="button" className={shared.ghostBtn} onClick={() => setTab("schedule")}>
            Open schedule
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.statGrid}>
          {stats.map((stat) => (
            <StatTile key={stat.label} {...stat} />
          ))}
        </div>
      </header>

      {error && !drawer && <ErrorNotice message={error} onClose={() => setError(null)} />}

      <div className={styles.tabs} role="tablist" aria-label="Coach sections" onKeyDown={onTabKeyDown}>
        {TABS.map(({ id: tabId, label, icon: Icon }) => {
          const count = counts[tabId];
          return (
            <button
              key={tabId}
              type="button"
              role="tab"
              id={`coach-tab-${tabId}`}
              aria-selected={tab === tabId}
              aria-controls={`coach-panel-${tabId}`}
              tabIndex={tab === tabId ? 0 : -1}
              className={styles.tab}
              data-active={tab === tabId}
              onClick={() => setTab(tabId)}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
              {count ? <em className={styles.tabCount}>{count}</em> : null}
            </button>
          );
        })}
      </div>

      <div key={tab} role="tabpanel" id={`coach-panel-${tab}`} aria-labelledby={`coach-tab-${tab}`} className={styles.panel}>
        {tab === "overview" && <OverviewTab coach={coach} />}
        {tab === "schedule" && <ScheduleTab coach={coach} sessions={sessions} nowTs={now} />}
        {tab === "sessions" && <SessionsTab sessions={sessions} nowTs={now} timezone={timezone} />}
        {tab === "students" && (
          <StudentsTab assignments={coachAssignments} onAssign={() => setDrawer("assign")} onStatusChange={updateAssignmentStatus} />
        )}
      </div>

      <footer className={styles.ground} aria-hidden="true">
        <GroundScene />
      </footer>

      <ConfirmModal
        open={confirmDelete}
        title="Delete Life Coach"
        message={`Are you sure you want to permanently delete "${coach.user.name}"?`}
        loading={deleting}
        onConfirm={async () => {
          setDeleting(true);
          try {
            const res = await fetch(`/api/admin/coaches/${coach.id}`, { method: "DELETE" });
            if (res.ok) {
              setConfirmDelete(false);
              if (onBack) onBack();
              else window.location.href = "/admin";
            }
          } finally {
            setDeleting(false);
          }
        }}
        onCancel={() => setConfirmDelete(false)}
      />
      {drawer === "edit" && <CoachFormDrawer coach={coach} courses={courses} onClose={closeDrawer} onSaved={handleSaved} />}
      {drawer === "assign" && (
        <AssignStudentsDrawer
          coach={coach}
          courses={courses}
          students={students}
          assignments={assignments}
          onClose={closeDrawer}
          onSaved={handleSaved}
        />
      )}
      {notice && <Toast message={notice} onClose={dismissNotice} />}
    </div>
  );
}