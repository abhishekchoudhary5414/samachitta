"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  UserRound,
  Video,
  XCircle,
} from "lucide-react";
import styles from "./CourseLiveSessionPanel.module.css";

const FALLBACK_TIMEZONE = "America/New_York";
const REFRESH_MS = 60_000;

const LIVE_STATUSES = ["IN_PROGRESS", "ONGOING", "LIVE", "STARTED", "RUNNING"];

type SessionState = "live" | "upcoming" | "completed" | "cancelled";

interface CourseBookingInfo {
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  durationMinutes: number | null;
  meetingStatus: string;
  googleMeetUrl: string | null;
  coachId: string | null;
  coachName: string | null;
}

interface CoachOption {
  id: string;
  designation: string;
  user: { name: string; timezone: string };
}

interface FeedbackMessage {
  type: "success" | "error";
  text: string;
}

// Local date (not UTC), so "today" is correct for the learner.
const getToday = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
};

const resolveState = (status: string): SessionState => {
  const s = status.toUpperCase().replace(/[-\s]/g, "_");
  if (s === "CANCELLED") return "cancelled";
  if (s === "COMPLETED") return "completed";
  if (LIVE_STATUSES.includes(s)) return "live";
  return "upcoming";
};

const STATE_LABEL: Record<SessionState, string> = {
  live: "Live now",
  upcoming: "Upcoming",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function CourseLiveSessionPanel({
  courseSlug,
  lessonTitle,
  durationMinutes,
  lessonIndex = 0,
  isCompleted = false,
}: {
  courseSlug: string;
  lessonTitle: string;
  durationMinutes?: number | null;
  lessonIndex?: number;
  isCompleted?: boolean;
}) {
  const [booking, setBooking] = useState<CourseBookingInfo | null>(null);
  const [coaches, setCoaches] = useState<CoachOption[]>([]);
  const [selectedCoachId, setSelectedCoachId] = useState("");
  const [selectedDate, setSelectedDate] = useState(getToday);
  const [emptySlots, setEmptySlots] = useState<string[]>([]);
  const [selectedTime, setSelectedTime] = useState("");
  const [initialLoading, setInitialLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState<FeedbackMessage | null>(null);
  const requestId = useRef(0);
  const panelRef = useRef<HTMLElement>(null);
  const didLand = useRef(false);

  const loadSlotData = useCallback(
    async (dateStr: string, coachIdStr: string) => {
      const id = ++requestId.current;
      setSlotsLoading(true);
      try {
        const res = await fetch(
          `/api/customer/courses/${courseSlug}/slot?date=${encodeURIComponent(
            dateStr
          )}&coachId=${encodeURIComponent(coachIdStr)}`
        );
        if (!res.ok || id !== requestId.current) return;

        const data = await res.json();
        const slots: string[] = data.emptySlots ?? [];
        setBooking(data.booking ?? null);
        setCoaches(data.coaches ?? []);
        if (!coachIdStr && data.selectedCoachId) {
          setSelectedCoachId(data.selectedCoachId);
        }
        setEmptySlots(slots);
        setSelectedTime(slots[0] ?? "");
      } catch {
        // Keep the last known state if the request fails.
      } finally {
        if (id === requestId.current) {
          setSlotsLoading(false);
          setInitialLoading(false);
        }
      }
    },
    [courseSlug]
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSlotData(selectedDate, selectedCoachId);
  }, [loadSlotData, selectedDate, selectedCoachId]);

  const state = booking ? resolveState(booking.meetingStatus) : null;
  const sessionDone = state === "completed" || state === "cancelled";

  // Keep the status fresh so a session that starts (or ends) while the page
  // is open switches state without a manual reload. Paused while the
  // reschedule form is open so the learner's picks are not reset.
  useEffect(() => {
    if (!booking || sessionDone || isCompleted || isOpen) return;
    const timer = setInterval(
      () => loadSlotData(selectedDate, selectedCoachId),
      REFRESH_MS
    );
    return () => clearInterval(timer);
  }, [
    booking,
    sessionDone,
    isCompleted,
    isOpen,
    loadSlotData,
    selectedDate,
    selectedCoachId,
  ]);

  // Land on the running session: bring it into view the first time it shows.
  useEffect(() => {
    if (state === "live" && !didLand.current) {
      didLand.current = true;
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [state]);

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTime) return;

    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/customer/courses/${courseSlug}/slot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
          time: selectedTime,
          coachId: selectedCoachId,
          timezone:
            coaches.find((coach) => coach.id === selectedCoachId)?.user
              .timezone || FALLBACK_TIMEZONE,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error || "Unable to update slot.",
        });
        return;
      }
      setMessage({
        type: "success",
        text: "Your live session has been rescheduled.",
      });
      setIsOpen(false);
      await loadSlotData(selectedDate, selectedCoachId);
    } catch {
      setMessage({ type: "error", text: "Something went wrong. Try again." });
    } finally {
      setSaving(false);
    }
  };

  // Nothing is shown until the admin has set a session time for this course.
  if (initialLoading || !booking || !state) return null;

  // Join is only for a session that is live or upcoming, and never once the
  // course itself is completed.
  const canJoin =
    !isCompleted && !sessionDone && Boolean(booking.googleMeetUrl);
  // A running session cannot be moved.
  const canReschedule = !isCompleted && !sessionDone && state !== "live";

  const date = new Date(booking.scheduledDate);
  if (lessonIndex > 0) {
    date.setDate(date.getDate() + lessonIndex);
  }
  const month = date.toLocaleDateString(undefined, { month: "short" });
  const day = date.toLocaleDateString(undefined, { day: "numeric" });
  const weekday = date.toLocaleDateString(undefined, { weekday: "long" });
  const year = date.getFullYear();

  const effectiveDuration = durationMinutes ?? booking.durationMinutes;
  const facts = [
    ...(booking.coachName
      ? [{ icon: UserRound, text: `Life Coach · ${booking.coachName}` }]
      : []),
    ...(booking.timezone
      ? [{ icon: Globe, text: booking.timezone.replace(/_/g, " ") }]
      : []),
    { icon: Video, text: "One-to-one on Google Meet" },
    ...(effectiveDuration
      ? [{ icon: Clock, text: `${effectiveDuration} minutes` }]
      : []),
  ];

  const effectiveState: SessionState = isCompleted ? "completed" : state;
  const StateIcon =
    effectiveState === "completed"
      ? CheckCircle2
      : effectiveState === "cancelled"
        ? XCircle
        : null;

  return (
    <section
      ref={panelRef}
      className={`${styles.panel} ${styles[effectiveState]}`}
      aria-label="One-to-one live session"
    >
      <article className={styles.pass}>
        <header className={styles.head}>
          <span className={styles.status}>
            {StateIcon ? (
              <StateIcon size={14} aria-hidden="true" />
            ) : (
              <span className={styles.dot} aria-hidden="true" />
            )}
            {STATE_LABEL[effectiveState]}
          </span>
          <h2 className={styles.title}>{lessonTitle}</h2>
        </header>

        <div className={styles.when}>
          <div className={styles.date} aria-hidden="true">
            <span className={styles.dateMonth}>{month}</span>
            <span className={styles.dateDay}>{day}</span>
          </div>
          <div className={styles.whenText}>
            <span className={styles.time}>
              <Clock size={22} aria-hidden="true" />
              {booking.scheduledTime}
            </span>
            <span className={styles.weekday}>
              {weekday}, {day} {month} {year}
            </span>
          </div>
        </div>

        <ul className={styles.facts}>
          {facts.map(({ icon: Icon, text }) => (
            <li key={text} className={styles.fact}>
              <Icon size={15} aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>

        {isCompleted && (
          <p className={styles.notice}>
            <CheckCircle2 size={18} aria-hidden="true" />
            You have completed this course. Session details are kept here for
            your records.
          </p>
        )}

        {!isCompleted && sessionDone && (
          <p className={styles.notice}>
            {state === "cancelled" ? (
              <XCircle size={18} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={18} aria-hidden="true" />
            )}
            {state === "cancelled"
              ? "This session was cancelled."
              : "This session is completed. Details are kept here for your records."}
          </p>
        )}

        {(canJoin || canReschedule) && (
          <div className={styles.actions}>
            {canJoin && (
              <a
                href={booking.googleMeetUrl as string}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.joinBtn}
              >
                {state === "live" ? "Join now" : "Join Google Meet"}
                <ExternalLink size={16} aria-hidden="true" />
              </a>
            )}
            {canReschedule && (
              <button
                type="button"
                className={styles.toggleBtn}
                aria-expanded={isOpen}
                aria-controls="reschedule-panel"
                onClick={() => setIsOpen((open) => !open)}
              >
                <CalendarClock size={16} aria-hidden="true" />
                Change time
                <ChevronDown
                  size={16}
                  className={styles.chevron}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        )}

        {canReschedule && isOpen && (
          <form
            id="reschedule-panel"
            onSubmit={handleReschedule}
            className={styles.reschedule}
          >
            <h3 className={styles.formTitle}>Choose a new time</h3>

            <div className={styles.fields}>
              {coaches.length > 0 && (
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Life coach</span>
                  <select
                    value={selectedCoachId}
                    onChange={(e) => setSelectedCoachId(e.target.value)}
                    className={styles.input}
                  >
                    {coaches.map((coach) => (
                      <option key={coach.id} value={coach.id}>
                        {coach.user.name} ({coach.designation})
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Date</span>
                <input
                  type="date"
                  value={selectedDate}
                  min={getToday()}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className={styles.input}
                  required
                />
              </label>
            </div>

            <div className={styles.field}>
              <span className={styles.fieldLabel}>Available times</span>
              {slotsLoading ? (
                <p className={styles.muted}>
                  <Loader2
                    size={16}
                    className={styles.spin}
                    aria-hidden="true"
                  />
                  Finding open slots...
                </p>
              ) : emptySlots.length === 0 ? (
                <p className={styles.muted}>
                  No open slots on this date. Pick another day.
                </p>
              ) : (
                <div
                  className={styles.slots}
                  role="radiogroup"
                  aria-label="Available times"
                >
                  {emptySlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      role="radio"
                      aria-checked={selectedTime === slot}
                      onClick={() => setSelectedTime(slot)}
                      className={`${styles.slot} ${selectedTime === slot ? styles.slotActive : ""
                        }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={saving || slotsLoading || !selectedTime}
              className={styles.submitBtn}
            >
              {saving && (
                <Loader2
                  size={16}
                  className={styles.spin}
                  aria-hidden="true"
                />
              )}
              {saving ? "Saving..." : "Confirm new time"}
            </button>
          </form>
        )}

        {message && (
          <p
            role="status"
            className={`${styles.message} ${message.type === "error" ? styles.messageError : ""
              }`}
          >
            {message.text}
          </p>
        )}
      </article>
    </section>
  );
}