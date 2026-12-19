"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  BookOpen,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Coffee,
  GraduationCap,
  Globe2,
  Languages,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Quote,
  User,
  UserCheck,
  UserPlus,
  Users,
  Video,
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
import shared from "../LifeCoach.module.css";
import styles from "./CoachProfile.module.css";

/* ------------------------------ Schedule ------------------------------ */

type SlotView = "ALL" | "FREE" | "BOOKED";

const SLOT_VIEWS: Array<{ id: SlotView; label: string }> = [
  { id: "ALL", label: "All" },
  { id: "FREE", label: "Free" },
  { id: "BOOKED", label: "Booked" },
];

const slotRange = (slot: DaySlot) => `${formatMinutes(slot.start)} – ${formatMinutes(slot.end)}`;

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

  const totals = useMemo(
    () => ({
      free: week.reduce((sum, day) => sum + day.free, 0),
      booked: week.reduce((sum, day) => sum + day.booked, 0),
      working: week.filter((day) => day.working).length,
    }),
    [week]
  );

  const moveWeek = (next: number) => {
    setOffset(next);
    setSelected(null);
  };

  const rangeLabel = `${formatDateKey(week[0].dateKey, { month: "short", day: "numeric" })} – ${formatDateKey(week[6].dateKey, { month: "short", day: "numeric", year: "numeric" })}`;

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
        <div className={styles.summaryTile} data-tone="free">
          <strong>{totals.free}</strong>
          <span>Free slots</span>
        </div>
        <div className={styles.summaryTile} data-tone="booked">
          <strong>{totals.booked}</strong>
          <span>Booked sessions</span>
        </div>
        <div className={styles.summaryTile}>
          <strong>{totals.working}</strong>
          <span>Working days</span>
        </div>
      </div>

      <ul className={styles.legend} aria-label="Legend">
        <li><span className={styles.legendDot} data-tone="free" />Free</li>
        <li><span className={styles.legendDot} data-tone="booked" />Occupied</li>
        <li><span className={styles.legendDot} data-tone="full" />Day full</li>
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
                    {day.free} free · {day.booked} booked{day.max ? ` · max ${day.max}` : ""}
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
                            title={`${slotRange(slot)} · ${session.customerName}`}
                            onClick={() => setSelected((current) => (current?.bookingId === session.bookingId ? null : session))}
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
                        title={`Outside regular hours · ${session.customerName}`}
                        onClick={() => setSelected((current) => (current?.bookingId === session.bookingId ? null : session))}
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
                <Mail size={13} aria-hidden="true" /> {selected.customerEmail}
              </dd>
            </div>
            <div>
              <dt>When</dt>
              <dd>
                {formatDateKey(selected.dateKey, { weekday: "long", month: "long", day: "numeric" })} · {formatMinutes(selected.minutes)}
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

const SESSION_VIEWS: Array<{ id: SessionView; label: string }> = [
  { id: "UPCOMING", label: "Upcoming" },
  { id: "PAST", label: "Past" },
  { id: "ALL", label: "All" },
];

interface SessionsProps {
  sessions: BookedSession[];
  nowTs: number;
  timezone: string;
}

export function SessionsTab({ sessions, nowTs, timezone }: SessionsProps) {
  const [view, setView] = useState<SessionView>("UPCOMING");

  const { upcoming, past } = useMemo(() => {
    const isUpcoming = (session: BookedSession) => session.timestamp >= nowTs && session.meetingStatus !== "CANCELLED";
    return {
      upcoming: sessions.filter(isUpcoming).sort((a, b) => a.timestamp - b.timestamp),
      past: sessions.filter((session) => !isUpcoming(session)).sort((a, b) => b.timestamp - a.timestamp),
    };
  }, [sessions, nowTs]);

  const list = view === "UPCOMING" ? upcoming : view === "PAST" ? past : [...upcoming, ...past];

  return (
    <div className={styles.stack}>
      <div className={styles.scheduleBar}>
        <Segmented label="Filter sessions" options={SESSION_VIEWS} value={view} onChange={setView} />
        <span className={styles.note}>
          <CalendarClock size={14} aria-hidden="true" />
          Times in {timezone}
        </span>
      </div>

      {list.length === 0 ? (
        <div className={shared.empty}>
          <CalendarDays size={28} aria-hidden="true" />
          <p>No {view === "ALL" ? "" : view.toLowerCase() + " "}client sessions.</p>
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
                <span>
                  {session.customerName} · {session.customerEmail}
                </span>
                <span>
                  {formatDateKey(session.dateKey, { weekday: "long" })} · {formatMinutes(session.minutes)}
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

type TabId = "overview" | "schedule" | "sessions" | "students";
type DrawerType = "edit" | "assign" | null;

const LIVE_LABELS = {
  "in-session": "In a session now",
  free: "Free right now",
  off: "Outside working hours",
} as const;

/* ------------------------------ Overview ------------------------------ */

function OverviewTab({ coach }: { coach: CoachRow }) {
  const hoursByDay = useMemo(
    () => new Map(coach.weeklyAvailability.filter((row) => row.isActive !== false).map((row) => [row.dayOfWeek, row])),
    [coach.weeklyAvailability]
  );
  const rule = coach.weeklyAvailability[0];

  const credentials: Array<{ icon: LucideIcon; label: string; value: string | null }> = [
    { icon: GraduationCap, label: "Qualifications", value: coach.qualifications },
    { icon: BadgeCheck, label: "Certifications", value: coach.certifications },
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
          {coach.languages.length > 0 && (
            <p className={styles.credential}>
              <Languages size={15} aria-hidden="true" />
              <span>
                <strong>Languages</strong>
                {coach.languages.join(", ")}
              </span>
            </p>
          )}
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

      <article className={`${styles.card} ${styles.hoursCard}`}>
        <h4 className={styles.cardTitle}>
          <CalendarClock size={16} aria-hidden="true" />
          Weekly hours
        </h4>
        {rule && (
          <p className={shared.muted}>
            {rule.sessionMinutes} min sessions{rule.maxSessions ? ` · up to ${rule.maxSessions} per day` : ""}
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
  return (
    <div className={styles.stack}>
      <div className={styles.sectionHead}>
        <h4 className={styles.cardTitle}>
          <UserCheck size={16} aria-hidden="true" />
          Students ({assignments.length})
        </h4>
        <button type="button" className={shared.secondaryBtn} onClick={onAssign}>
          <UserPlus size={16} aria-hidden="true" />
          <span>Assign students</span>
        </button>
      </div>

      {assignments.length === 0 ? (
        <div className={shared.empty}>
          <ClipboardList size={28} aria-hidden="true" />
          <p>No students assigned yet.</p>
        </div>
      ) : (
        <ul className={styles.studentList}>
          {assignments.map((assignment) => (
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
                {ASSIGNMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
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

  const stats: Array<{ icon: LucideIcon; label: string; value: number }> = [
    { icon: UserCheck, label: "Active students", value: activeStudents },
    { icon: ClipboardList, label: "Total assignments", value: coach.assignments.length },
    { icon: BookOpen, label: "Courses", value: coach.courses.length },
    { icon: Video, label: "Booked this week", value: weekBooked },
    { icon: CalendarDays, label: "Free slots this week", value: weekFree },
  ];

  const tabs: Array<{ id: TabId; label: string; icon: LucideIcon; count?: number }> = [
    { id: "overview", label: "Overview", icon: User },
    { id: "schedule", label: "Schedule", icon: CalendarDays },
    { id: "sessions", label: "Sessions", icon: Video, count: upcomingCount },
    { id: "students", label: "Students", icon: Users, count: coachAssignments.length },
  ];

  const isActive = coach.status === "ACTIVE";

  return (
    <div className={styles.page}>
      {backLink}

      <header className={styles.hero}>
        <div className={styles.banner} aria-hidden="true" />
        <div className={styles.heroBody}>
          <Avatar name={coach.user.name} size="xl" />
          <div className={styles.identity}>
            <h2 className={styles.name}>{coach.user.name}</h2>
            <p className={styles.role}>
              {coach.designation} · {coach.experienceYears} yrs experience
            </p>
            <ul className={styles.contacts}>
              <li>
                <Mail size={14} aria-hidden="true" />
                <span>{coach.user.email}</span>
              </li>
              <li>
                <Phone size={14} aria-hidden="true" />
                <span>{coach.user.phone || coach.phone || "Phone not provided"}</span>
              </li>
              <li>
                <Globe2 size={14} aria-hidden="true" />
                <span>
                  {coach.user.countryCode || "Location incomplete"} · {timezone} · {formatMinutes(clock.minutes)} now
                </span>
              </li>
            </ul>
          </div>

          <div className={styles.actions}>
            <span className={styles.liveBadge} data-state={isActive ? live : "inactive"}>
              <span className={styles.liveDot} aria-hidden="true" />
              {isActive ? LIVE_LABELS[live] : "Inactive"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              className={styles.switch}
              onClick={toggleStatus}
            >
              <span className={styles.switchTrack}>
                <span className={styles.switchThumb} />
              </span>
              <span>{isActive ? "Active" : "Inactive"}</span>
            </button>
            <button type="button" className={shared.primaryBtn} onClick={() => setDrawer("edit")}>
              <Pencil size={15} aria-hidden="true" />
              <span>Edit settings</span>
            </button>
          </div>
        </div>

        <div className={styles.statGrid}>
          {stats.map(({ icon: Icon, label, value }) => (
            <div key={label} className={styles.stat}>
              <span className={styles.statIcon}>
                <Icon size={17} aria-hidden="true" />
              </span>
              <div>
                <strong className={styles.statValue}>{value}</strong>
                <span className={styles.statLabel}>{label}</span>
              </div>
            </div>
          ))}
        </div>
      </header>

      {error && !drawer && <ErrorNotice message={error} onClose={() => setError(null)} />}

      <div className={styles.tabs} role="tablist" aria-label="Coach sections">
        {tabs.map(({ id: tabId, label, icon: Icon, count }) => (
          <button
            key={tabId}
            type="button"
            role="tab"
            id={`coach-tab-${tabId}`}
            aria-selected={tab === tabId}
            aria-controls={`coach-panel-${tabId}`}
            className={styles.tab}
            data-active={tab === tabId}
            onClick={() => setTab(tabId)}
          >
            <Icon size={16} aria-hidden="true" />
            <span>{label}</span>
            {count !== undefined && count > 0 && <em className={styles.tabCount}>{count}</em>}
          </button>
        ))}
      </div>

      <div key={tab} role="tabpanel" id={`coach-panel-${tab}`} aria-labelledby={`coach-tab-${tab}`} className={styles.panel}>
        {tab === "overview" && <OverviewTab coach={coach} />}
        {tab === "schedule" && <ScheduleTab coach={coach} sessions={sessions} nowTs={now} />}
        {tab === "sessions" && <SessionsTab sessions={sessions} nowTs={now} timezone={timezone} />}
        {tab === "students" && (
          <StudentsTab
            assignments={coachAssignments}
            onAssign={() => setDrawer("assign")}
            onStatusChange={updateAssignmentStatus}
          />
        )}
      </div>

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