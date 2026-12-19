"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Ban,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  ExternalLink,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  TriangleAlert,
  UserRound,
  Video,
  X,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import styles from "./SessionMeetingManagement.module.css";

interface MeetingRow {
  bookingId: string;
  customerName: string;
  customerEmail: string;
  sessionName: string;
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  durationMinutes: number;
  paymentStatus: string;
  meetingStatus: string;
  googleMeetUrl: string | null;
  googleEventId: string | null;
  lastError: string | null;
  notes?: string | null;
  coachId?: string | null;
  coachName?: string | null;
}

interface SessionType {
  id: string;
  name: string;
  durationMinutes: number;
}

interface Coach {
  id: string;
  name: string;
}

type Quick = "ALL" | "UPCOMING" | "COMPLETED" | "CANCELLED";
type Range = "ALL" | "DAY" | "WEEK" | "MONTH";

const STATUS_OPTIONS = [
  "PENDING",
  "SCHEDULED",
  "LINK_GENERATION_FAILED",
  "RESCHEDULED",
  "COMPLETED",
  "CANCELLED",
];

const STATUS_CLASS: Record<string, string> = {
  PENDING: styles.stPending,
  SCHEDULED: styles.stScheduled,
  RESCHEDULED: styles.stPending,
  LINK_GENERATION_FAILED: styles.stFailed,
  COMPLETED: styles.stCompleted,
  CANCELLED: styles.stCancelled,
};

const UPCOMING = ["PENDING", "SCHEDULED", "RESCHEDULED"];
const LOCKED = ["COMPLETED", "CANCELLED"];

const RANGES: Array<{ value: Range; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "DAY", label: "Today" },
  { value: "WEEK", label: "Week" },
  { value: "MONTH", label: "Month" },
];

const label = (s: string) => s.replace(/_/g, " ");

/** "14:30" -> "2:30 PM" (format the API expects) */
const to12h = (v: string) => {
  const [h, m] = v.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

/** "2:30 PM" -> "14:30" (for <input type="time">) */
const to24h = (v: string) => {
  const match = v.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return "";
  let h = Number(match[1]) % 12;
  if (match[3].toUpperCase() === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${match[2]}`;
};

const inRange = (iso: string, range: Range) => {
  if (range === "ALL") return true;
  const d = new Date(iso);
  const now = new Date();
  if (range === "DAY") return d.toDateString() === now.toDateString();
  if (range === "WEEK") {
    const diff = (d.getTime() - now.getTime()) / 86_400_000;
    return diff >= -1 && diff <= 7;
  }
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
};

export default function SessionMeetingManagement() {
  const [rows, setRows] = useState<MeetingRow[]>([]);
  const [sessionTypes, setSessionTypes] = useState<SessionType[]>([]);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [quick, setQuick] = useState<Quick>("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [page, setPage] = useState(1);
  const [assignTarget, setAssignTarget] = useState<(typeof rows)[number] | null>(null);
  const [assignCoachId, setAssignCoachId] = useState("");
  const [assignDate, setAssignDate] = useState("");
  const [assignTime, setAssignTime] = useState("");
  const pageSize = 10;
  const [pendingAction, setPendingAction] = useState<{
    bookingId: string;
    payload: Record<string, unknown>;
    title: string;
    message: string;
    okLabel: string;
  } | null>(null);
  const [range, setRange] = useState<Range>("ALL");

  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    sessionTypeId: "",
    name: "",
    email: "",
    date: "",
    time: "10:00",
  });

  const [detailId, setDetailId] = useState<string | null>(null);
  const [resDate, setResDate] = useState("");
  const [resTime, setResTime] = useState("");
  const [coachId, setCoachId] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const detail = rows.find((r) => r.bookingId === detailId) ?? null;

  const notify = useCallback((ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const loadMeetings = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/meetings");
      if (!res.ok) throw new Error();
      const data = await res.json();
      setRows(data.meetings ?? []);
      setSessionTypes(data.sessionTypes ?? []);
      setCoaches(data.coaches ?? []);
      setForm((f) => ({ ...f, sessionTypeId: f.sessionTypeId || data.sessionTypes?.[0]?.id || "" }));
    } catch {
      notify(false, "Could not load sessions.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMeetings();
  }, [loadMeetings]);

  useEffect(() => {
    if (!detailId) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDetailId(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detailId]);

  const runAction = async (bookingId: string, payload: Record<string, unknown>, success: string) => {
    setBusyId(bookingId);
    try {
      const res = await fetch(`/api/admin/meetings/${bookingId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error();
      await loadMeetings();
      notify(true, success);
    } catch {
      notify(false, "Action failed. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const openDetail = (row: MeetingRow) => {
    setDetailId(row.bookingId);
    setResDate(row.scheduledDate.slice(0, 10));
    setResTime(to24h(row.scheduledTime));
    setCoachId(row.coachId ?? "");
  };

  const handleCopy = async (id: string, url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionTypeId: form.sessionTypeId,
          guestName: form.name,
          guestEmail: form.email,
          scheduledDate: form.date,
          scheduledTime: to12h(form.time),
        }),
      });
      if (!res.ok) throw new Error();
      setForm((f) => ({ ...f, name: "", email: "", date: "" }));
      setShowCreate(false);
      await loadMeetings();
      notify(true, "Session scheduled.");
    } catch {
      notify(false, "Could not schedule the session.");
    } finally {
      setCreating(false);
    }
  };

  const summary = useMemo(
    () => ({
      ALL: rows.length,
      UPCOMING: rows.filter((r) => UPCOMING.includes(r.meetingStatus)).length,
      COMPLETED: rows.filter((r) => r.meetingStatus === "COMPLETED").length,
      CANCELLED: rows.filter((r) => r.meetingStatus === "CANCELLED").length,
    }),
    [rows]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return rows.filter((r) => {
      const matchesSearch =
        r.customerName.toLowerCase().includes(q) ||
        r.customerEmail.toLowerCase().includes(q) ||
        r.sessionName.toLowerCase().includes(q) ||
        (r.coachName ?? "").toLowerCase().includes(q);
      const matchesQuick =
        quick === "ALL" ||
        (quick === "UPCOMING" ? UPCOMING.includes(r.meetingStatus) : r.meetingStatus === quick);
      const matchesStatus = statusFilter === "ALL" || r.meetingStatus === statusFilter;
      const matchesCustomDate = (() => {
        if (!customFrom && !customTo) return true;
        const dateStr = new Date(r.scheduledDate).toISOString().slice(0, 10);
        if (customFrom && !customTo) return dateStr === customFrom;
        if (!customFrom && customTo) return dateStr <= customTo;
        return dateStr >= customFrom && dateStr <= customTo;
      })();
      return (
        matchesSearch &&
        matchesQuick &&
        matchesStatus &&
        inRange(r.scheduledDate, range) &&
        matchesCustomDate
      );
    });
  }, [rows, search, quick, statusFilter, range, customFrom, customTo]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [search, quick, statusFilter, range, customFrom, customTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const tiles: Array<{ key: Quick; text: string }> = [
    { key: "ALL", text: "Total" },
    { key: "UPCOMING", text: "Upcoming" },
    { key: "COMPLETED", text: "Completed" },
    { key: "CANCELLED", text: "Cancelled" },
  ];

  return (
    <section className={styles.section} aria-labelledby="session-meeting-heading">
      <header className={styles.header}>
        <div className={styles.titleWrap}>
          <span className={styles.headerIcon}>
            <Video size={22} />
          </span>
          <div>
            <h2 id="session-meeting-heading" className={styles.heading}>
              Sessions &amp; Meetings
            </h2>
            <p className={styles.tagline}>Schedule, reschedule and assign coaches to live sessions.</p>
          </div>
        </div>
        <button type="button" className={styles.primaryBtn} onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? <X size={16} /> : <CalendarPlus size={16} />}
          {showCreate ? "Close" : "Schedule Session"}
        </button>
      </header>

      <div className={styles.tiles}>
        {tiles.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={quick === t.key}
            onClick={() => setQuick(t.key)}
            className={`${styles.tile} ${quick === t.key ? styles.tileActive : ""}`}
          >
            <strong>{summary[t.key]}</strong>
            <span>{t.text}</span>
          </button>
        ))}
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className={styles.createForm}>
          <select
            value={form.sessionTypeId}
            onChange={(e) => setForm({ ...form, sessionTypeId: e.target.value })}
            className={styles.field}
            aria-label="Session type"
            required
          >
            {sessionTypes.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name} ({st.durationMinutes} min)
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Customer name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={styles.field}
            required
          />
          <input
            type="email"
            placeholder="Customer email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={styles.field}
            required
          />
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className={styles.field}
            aria-label="Date"
            required
          />
          <input
            type="time"
            value={form.time}
            onChange={(e) => setForm({ ...form, time: e.target.value })}
            className={styles.field}
            aria-label="Time"
            required
          />
          <button type="submit" disabled={creating} className={styles.primaryBtn}>
            {creating ? <Loader2 size={16} className={styles.spin} /> : <Video size={16} />}
            {creating ? "Scheduling..." : "Schedule & Generate Meet"}
          </button>
        </form>
      )}

      <div className={styles.filters}>
        <label className={styles.searchWrap}>
          <Search size={16} />
          <input
            type="search"
            placeholder="Search customer, email, session or coach..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />
        </label>
        <div className={styles.segment} role="group" aria-label="Filter by time range">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              aria-pressed={range === r.value}
              onClick={() => setRange(r.value)}
              className={`${styles.segBtn} ${range === r.value ? styles.segActive : ""}`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <input
          type="date"
          value={customFrom}
          onChange={(e) => setCustomFrom(e.target.value)}
          className={styles.field}
          aria-label="Filter from or exact date"
          title="Select a particular date or start date"
        />
        <input
          type="date"
          value={customTo}
          onChange={(e) => setCustomTo(e.target.value)}
          className={styles.field}
          aria-label="Filter to date"
          title="Optional end date for range"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={styles.field}
          aria-label="Filter by meeting status"
        >
          <option value="ALL">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <ul className={styles.grid} aria-busy="true" aria-label="Loading sessions">
          {[0, 1, 2].map((n) => (
            <li key={n} className={`${styles.card} ${styles.skeletonCard}`}>
              <div className={styles.skeletonLine} style={{ width: "45%" }} />
              <div className={styles.skeletonLine} style={{ width: "70%" }} />
              <div className={styles.skeletonLine} style={{ width: "55%" }} />
            </li>
          ))}
        </ul>
      ) : filtered.length === 0 ? (
        <p className={styles.empty}>No sessions or meetings found.</p>
      ) : (
        <>
        <ul className={styles.grid}>
          {paged.map((row) => {
            const busy = busyId === row.bookingId;
            const date = new Date(row.scheduledDate);
            return (
              <li key={row.bookingId} className={styles.card}>
                <div className={styles.cardTop}>
                  <div className={styles.dateBlock} aria-hidden="true">
                    <span>{date.toLocaleDateString(undefined, { month: "short" })}</span>
                    <strong>{date.getDate()}</strong>
                  </div>
                  <div className={styles.cardTitle}>
                    <span className={styles.primaryText}>{row.sessionName}</span>
                    <span className={styles.subText}>
                      <Clock size={12} /> {row.scheduledTime} ({row.timezone}) · {row.durationMinutes} min
                    </span>
                  </div>
                  <span className={`${styles.status} ${STATUS_CLASS[row.meetingStatus] ?? ""}`}>
                    {label(row.meetingStatus)}
                  </span>
                </div>

                <div className={styles.person}>
                  <span className={styles.primaryText}>{row.customerName}</span>
                  <span className={styles.subText}>{row.customerEmail}</span>
                </div>

                <div className={styles.metaRow}>
                  <span className={styles.badge}>{row.paymentStatus}</span>
                  <span className={row.coachName ? styles.coachChip : styles.coachChipEmpty}>
                    <UserRound size={13} />
                    {row.coachName ?? "No coach assigned"}
                  </span>
                </div>

                <div className={styles.meetRow}>
                  {row.googleMeetUrl ? (
                    <>
                      <a href={row.googleMeetUrl} target="_blank" rel="noopener noreferrer" className={styles.meetLink}>
                        Join Meet <ExternalLink size={14} />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(row.bookingId, row.googleMeetUrl!)}
                        className={styles.iconBtn}
                        title="Copy Meet link"
                        aria-label="Copy Meet link"
                      >
                        {copiedId === row.bookingId ? <Check size={15} /> : <Copy size={15} />}
                      </button>
                    </>
                  ) : (
                    <span className={row.lastError ? styles.errorText : styles.subText}>
                      {row.lastError && <TriangleAlert size={13} />}
                      {row.lastError ? "Link generation failed" : "Meet link not generated"}
                    </span>
                  )}
                </div>

                <div className={styles.actions}>
                  {row.meetingStatus !== "COMPLETED" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setPendingAction({
                          bookingId: row.bookingId,
                          payload: { action: "status", meetingStatus: "COMPLETED" },
                          title: "Mark Session Complete",
                          message: `Mark "${row.sessionName}" for ${row.customerName} as completed?`,
                          okLabel: "Session marked as completed.",
                        })
                      }
                      className={styles.iconBtn}
                      title="Mark Complete"
                      aria-label={`Mark ${row.sessionName} as completed`}
                    >
                      <CheckCircle2 size={16} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAssignTarget(row);
                      setAssignCoachId("");
                      setAssignDate(new Date(row.scheduledDate).toISOString().slice(0, 10));
                      setAssignTime(row.scheduledTime);
                    }}
                    className={styles.iconBtn}
                    title="Assign Coach & Time"
                    aria-label={`Assign coach for ${row.customerName}`}
                  >
                    <UserRound size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => openDetail(row)}
                    className={styles.iconBtn}
                    title="Details, reschedule & coach"
                    aria-label={`Open details for ${row.customerName}`}
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      setPendingAction({
                        bookingId: row.bookingId,
                        payload: { action: row.googleMeetUrl ? "regenerate" : "generate" },
                        title: row.googleMeetUrl ? "Regenerate Meet Link" : "Generate Meet Link",
                        message: `${row.googleMeetUrl ? "Regenerate" : "Generate"} Google Meet link for "${row.sessionName}" (${row.customerName})?`,
                        okLabel: "Meet link updated.",
                      })
                    }
                    className={styles.iconBtn}
                    title={row.googleMeetUrl ? "Regenerate Meet link" : "Generate Meet link"}
                    aria-label={row.googleMeetUrl ? "Regenerate Meet link" : "Generate Meet link"}
                  >
                    <RefreshCw size={16} className={busy ? styles.spin : ""} />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction(row.bookingId, { action: "resend_email" }, "Email sent.")}
                    className={styles.iconBtn}
                    title="Resend meeting email"
                    aria-label="Resend meeting email"
                  >
                    <Mail size={16} />
                  </button>
                  {row.meetingStatus !== "CANCELLED" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runAction(row.bookingId, { action: "cancel" }, "Session cancelled.")}
                      className={`${styles.iconBtn} ${styles.danger}`}
                      title="Cancel meeting"
                      aria-label="Cancel meeting"
                    >
                      <Ban size={16} />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {filtered.length > pageSize && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: "1rem",
              fontSize: "0.88rem",
              color: "var(--text-muted)",
            }}
          >
            <span>
              Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <button
                type="button"
                className="btnSecondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btnSecondary"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        )}
        </>
      )}

      {detail && (
        <div className={styles.overlay} onClick={() => setDetailId(null)}>
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Session details"
            className={styles.drawer}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.drawerHead}>
              <div>
                <h3 className={styles.drawerTitle}>{detail.sessionName}</h3>
                <span className={`${styles.status} ${STATUS_CLASS[detail.meetingStatus] ?? ""}`}>
                  {label(detail.meetingStatus)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDetailId(null)}
                className={styles.iconBtn}
                aria-label="Close details"
              >
                <X size={18} />
              </button>
            </div>

            <dl className={styles.info}>
              <div>
                <dt>Student</dt>
                <dd>
                  {detail.customerName}
                  <span className={styles.subText}>{detail.customerEmail}</span>
                </dd>
              </div>
              <div>
                <dt>Schedule</dt>
                <dd>
                  {new Date(detail.scheduledDate).toLocaleDateString()} · {detail.scheduledTime}
                  <span className={styles.subText}>
                    {detail.timezone} · {detail.durationMinutes} min
                  </span>
                </dd>
              </div>
              <div>
                <dt>Payment</dt>
                <dd>{detail.paymentStatus}</dd>
              </div>
              {detail.googleEventId && (
                <div>
                  <dt>Event ID</dt>
                  <dd className={styles.mono}>{detail.googleEventId}</dd>
                </div>
              )}
            </dl>

            <div className={styles.note}>
              <strong>What will be taught</strong>
              <p>
                {detail.notes ||
                  "Guided 1-on-1 meditation, mindful breathing techniques, and personalized reflection."}
              </p>
            </div>

            <div className={styles.panel}>
              <h4 className={styles.panelTitle}>
                <CalendarClock size={16} /> Reschedule
              </h4>
              {LOCKED.includes(detail.meetingStatus) ? (
                <p className={styles.subText}>
                  {label(detail.meetingStatus)} sessions can no longer be rescheduled.
                </p>
              ) : (
                <>
                  <div className={styles.twoCol}>
                    <input
                      type="date"
                      value={resDate}
                      onChange={(e) => setResDate(e.target.value)}
                      className={styles.field}
                      aria-label="New date"
                    />
                    <input
                      type="time"
                      value={resTime}
                      onChange={(e) => setResTime(e.target.value)}
                      className={styles.field}
                      aria-label="New time"
                    />
                  </div>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    disabled={!resDate || !resTime || busyId === detail.bookingId}
                    onClick={() =>
                      runAction(
                        detail.bookingId,
                        { action: "reschedule", scheduledDate: resDate, scheduledTime: to12h(resTime) },
                        "Session rescheduled."
                      )
                    }
                  >
                    <CalendarClock size={16} /> Save new time
                  </button>
                </>
              )}
            </div>

            <div className={styles.panel}>
              <h4 className={styles.panelTitle}>
                <UserRound size={16} /> Assign coach
              </h4>
              <select
                value={coachId}
                onChange={(e) => setCoachId(e.target.value)}
                className={styles.field}
                aria-label="Coach"
              >
                <option value="">Select a coach...</option>
                {coaches.map((c) => {
                  const coachExt = c as typeof c & {
                    weeklyAvailability?: Array<{
                      dayOfWeek: number;
                      startLocal: string;
                      endLocal: string;
                    }>;
                    unavailableDates?: string[];
                  };
                  const sessionDateObj = detail ? new Date(detail.scheduledDate) : null;
                  const dateStr = sessionDateObj ? sessionDateObj.toISOString().slice(0, 10) : "";
                  const dow = sessionDateObj ? sessionDateObj.getDay() : -1;
                  const isLeave = Boolean(dateStr && coachExt.unavailableDates?.includes(dateStr));
                  const isOccupied = Boolean(
                    detail &&
                      rows.some(
                        (r) =>
                          r.bookingId !== detail.bookingId &&
                          r.coachName === c.name &&
                          r.scheduledDate.slice(0, 10) === dateStr &&
                          r.scheduledTime === detail.scheduledTime &&
                          r.meetingStatus !== "CANCELLED"
                      )
                  );
                  const daySlot = coachExt.weeklyAvailability?.find((w) => w.dayOfWeek === dow);
                  const statusLabel = isLeave
                    ? "Unavailable (Leave)"
                    : isOccupied
                      ? "Occupied"
                      : daySlot
                        ? `Free (${daySlot.startLocal}–${daySlot.endLocal})`
                        : "Free";
                  return (
                    <option key={c.id} value={c.id}>
                      {c.name} — {statusLabel}
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={!coachId || coachId === detail.coachId || busyId === detail.bookingId}
                onClick={() =>
                  runAction(detail.bookingId, { action: "assign_coach", coachId }, "Coach assigned.")
                }
              >
                <Check size={16} /> {detail.coachId ? "Change coach" : "Assign coach"}
              </button>
            </div>
          </aside>
        </div>
      )}

      {toast && (
        <div role="status" className={`${styles.toast} ${toast.ok ? styles.toastOk : styles.toastErr}`}>
          {toast.ok ? <Check size={16} /> : <TriangleAlert size={16} />}
          {toast.text}
        </div>
      )}
      {assignTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Assign Coach and Schedule"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 60,
            background: "rgba(0, 0, 0, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
          onClick={() => setAssignTarget(null)}
        >
          <div
            style={{
              background: "var(--card-bg, var(--background, #ffffff))",
              border: "1px solid var(--border)",
              borderRadius: "1.25rem",
              padding: "1.75rem",
              maxWidth: "480px",
              width: "100%",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.18)",
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: 0, color: "var(--text-main)" }}>Assign Coach &amp; Time</h3>
            <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.88rem" }}>
              {assignTarget.sessionName} • {assignTarget.customerName}
            </p>
            <select
              value={assignCoachId}
              onChange={(e) => setAssignCoachId(e.target.value)}
              className={styles.field}
              aria-label="Select Life Coach"
            >
              <option value="">Select a coach...</option>
              {coaches.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {assignCoachId && (() => {
              const selectedCoach = coaches.find((c) => c.id === assignCoachId) as
                | ((typeof coaches)[number] & {
                    weeklyAvailability?: Array<{
                      dayOfWeek: number;
                      startLocal: string;
                      endLocal: string;
                    }>;
                    unavailableDates?: string[];
                  })
                | undefined;
              const dow = assignDate ? new Date(`${assignDate}T00:00:00`).getDay() : -1;
              const isLeave = Boolean(
                assignDate && selectedCoach?.unavailableDates?.includes(assignDate)
              );
              const daySlots =
                selectedCoach?.weeklyAvailability?.filter((w) => w.dayOfWeek === dow) || [];
              const freeSlots: string[] = [];
              if (!isLeave && daySlots.length > 0) {
                for (const slot of daySlots) {
                  const startH = parseInt(slot.startLocal.split(":")[0], 10);
                  const endH = parseInt(slot.endLocal.split(":")[0], 10);
                  for (let h = startH; h < endH; h++) {
                    const ampm = h >= 12 ? "PM" : "AM";
                    const h12 = h % 12 === 0 ? 12 : h % 12;
                    const label = `${String(h12).padStart(2, "0")}:00 ${ampm}`;
                    const occupied = rows.some(
                      (r) =>
                        r.bookingId !== assignTarget.bookingId &&
                        r.coachName === selectedCoach?.name &&
                        r.scheduledDate.slice(0, 10) === assignDate &&
                        r.scheduledTime === label &&
                        r.meetingStatus !== "CANCELLED"
                    );
                    if (!occupied && !freeSlots.includes(label)) {
                      freeSlots.push(label);
                    }
                  }
                }
              }
              return (
                <>
                  <label style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                    Select Date
                    <input
                      type="date"
                      value={assignDate}
                      onChange={(e) => {
                        setAssignDate(e.target.value);
                        setAssignTime("");
                      }}
                      className={styles.field}
                      style={{ width: "100%", marginTop: "0.35rem" }}
                    />
                  </label>
                  <div>
                    <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", display: "block", marginBottom: "0.45rem" }}>
                      Available 1-Hour Slots
                    </span>
                    {freeSlots.length === 0 ? (
                      <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>
                        No free slots on this date.
                      </p>
                    ) : (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                        {freeSlots.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setAssignTime(slot)}
                            className={assignTime === slot ? "btnPrimary" : "btnSecondary"}
                            style={{ padding: "0.4rem 0.75rem", fontSize: "0.82rem" }}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.5rem" }}>
              <button type="button" className="btnSecondary" onClick={() => setAssignTarget(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btnPrimary"
                disabled={!assignCoachId || Boolean(busyId)}
                onClick={async () => {
                  if (!assignTarget || !assignCoachId) return;
                  const targetId = assignTarget.bookingId;
                  setAssignTarget(null);
                  await runAction(
                    targetId,
                    {
                      action: "assign_coach",
                      coachId: assignCoachId,
                      scheduledDate: assignDate,
                      scheduledTime: assignTime,
                    },
                    "Coach assigned & schedule updated."
                  );
                }}
              >
                Assign Coach
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal
        open={Boolean(pendingAction)}
        title={pendingAction?.title || "Confirm Action"}
        message={pendingAction?.message || "Are you sure you want to proceed?"}
        loading={Boolean(busyId)}
        onConfirm={async () => {
          if (!pendingAction) return;
          const act = pendingAction;
          setPendingAction(null);
          await runAction(act.bookingId, act.payload, act.okLabel);
        }}
        onCancel={() => setPendingAction(null)}
      />
    </section>
  );
}