"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowRight, Check, CheckCircle2, Loader2, Pencil, Search, UserPlus, X } from "lucide-react";
import CountryTimezoneSelector from "@/components/timezone/CountryTimezoneSelector";
import CountryCallingCodeSelect from "@/components/common/CountryCallingCodeSelect";
import { getCountryOptions } from "@/lib/country-timezone";
import { normalizePhoneNumber } from "@/lib/phone";
import styles from "../LifeCoachManagement.module.css";

/* ===== Types & constants ===== */
/* Shared types and constants for the life coach pages. */

/** Base route of the coach profile page: `${COACH_ROUTE}/${coachId}`. */
export const COACH_ROUTE = "/admin/coaches";

export interface AvailabilityRow {
    id: string;
    dayOfWeek: number;
    startLocal: string;
    endLocal: string;
    breakStartLocal: string | null;
    breakEndLocal: string | null;
    sessionMinutes: number;
    timezone: string;
    maxSessions: number | null;
    isActive: boolean;
}

export interface CoachRow {
    id: string;
    profileImage?: string | null;
    designation: string;
    shortBio: string;
    biography: string;
    philosophy: string | null;
    qualifications: string | null;
    certifications: string | null;
    experienceYears: number;
    specializations: string[];
    languages: string[];
    phone: string | null;
    status: "ACTIVE" | "INACTIVE";
    user: {
        name: string;
        email: string;
        phone: string | null;
        countryCode: string | null;
        timezone: string;
    };
    courses: Array<{ course: { id: string; title: string } }>;
    assignments: Array<{ id: string }>;
    weeklyAvailability: AvailabilityRow[];
}

export interface CourseOption {
    id: string;
    title: string;
}

export interface StudentOption {
    id: string;
    name: string;
    email: string;
    countryCode: string | null;
}

export interface AssignmentRow {
    id: string;
    assignmentStatus: string;
    coach: { id: string; user: { name: string } };
    student: { id: string; name: string; email: string };
    course: { title: string } | null;
}

export interface MeetingRow {
    bookingId: string;
    customerName: string;
    customerEmail: string;
    coachName?: string;
    sessionName: string;
    scheduledDate: string;
    scheduledTime: string;
    timezone: string;
    meetingStatus: string;
}

export interface Analytics {
    totalCoaches: number;
    activeCoaches: number;
    totalAssignedStudents: number;
    totalActiveAssignments: number;
    studentsWithoutCoach: number;
    completedAssignments: number;
}

export interface CoachForm {
    name: string;
    email: string;
    phone: string;
    countryCode: string;
    timezone: string;
    password: string;
    designation: string;
    shortBio: string;
    biography: string;
    experienceYears: number;
    specializations: string;
    courseIds: string[];
    days: number[];
    startLocal: string;
    endLocal: string;
    breakStartLocal: string;
    breakEndLocal: string;
    sessionMinutes: number;
    maxSessionsPerDay: number;
}

/* ----------------------------- Schedule ----------------------------- */

export type SlotState = "free" | "booked" | "full" | "break";
export type LiveState = "in-session" | "free" | "off";

/** A meeting converted into the coach's own time zone. */
export interface BookedSession extends MeetingRow {
    timestamp: number;
    dateKey: string;
    minutes: number;
}

export interface DaySlot {
    start: number;
    end: number;
    state: SlotState;
    session?: BookedSession;
}

export interface DaySchedule {
    dateKey: string;
    working: boolean;
    slots: DaySlot[];
    /** Bookings that fall outside the coach's configured slots. */
    extra: BookedSession[];
    booked: number;
    free: number;
    max: number | null;
}

/* ----------------------------- Constants ---------------------------- */

export type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

export const EMPTY_ANALYTICS: Analytics = {
    totalCoaches: 0,
    activeCoaches: 0,
    totalAssignedStudents: 0,
    totalActiveAssignments: 0,
    studentsWithoutCoach: 0,
    completedAssignments: 0,
};

export const INITIAL_COACH_FORM: CoachForm = {
    name: "",
    email: "",
    phone: "",
    countryCode: "",
    timezone: "",
    password: "",
    designation: "",
    shortBio: "",
    biography: "",
    experienceYears: 3,
    specializations: "Meditation & Mindfulness, Breathwork",
    courseIds: [],
    days: [],
    startLocal: "09:00",
    endLocal: "17:00",
    breakStartLocal: "",
    breakEndLocal: "",
    sessionMinutes: 60,
    maxSessionsPerDay: 6,
};

export const STEPS = ["Account", "Profile", "Schedule"];

export const WEEK_DAYS = [
    { value: 0, short: "Sun", label: "Sunday" },
    { value: 1, short: "Mon", label: "Monday" },
    { value: 2, short: "Tue", label: "Tuesday" },
    { value: 3, short: "Wed", label: "Wednesday" },
    { value: 4, short: "Thu", label: "Thursday" },
    { value: 5, short: "Fri", label: "Friday" },
    { value: 6, short: "Sat", label: "Saturday" },
];

/** Display order for weekly hours (Monday first). */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export const STATUS_FILTERS: Array<{ id: StatusFilter; label: string }> = [
    { id: "ALL", label: "All" },
    { id: "ACTIVE", label: "Active" },
    { id: "INACTIVE", label: "Inactive" },
];

export const ASSIGNMENT_STATUSES = ["ACTIVE", "COMPLETED", "PAUSED", "CANCELLED"];

/* ===== Helpers ===== */
/* ------------------------------ General ------------------------------ */

export const toggleItem = <T,>(list: T[], item: T) =>
    list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item];

export const getInitials = (name: string) =>
    name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");

export async function sendJson(url: string, method: "POST" | "PATCH", body: unknown) {
    const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const data: { error?: string } = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
}

/* ------------------------------- Forms ------------------------------- */

const trimTime = (value: string) => value.split(":").slice(0, 2).join(":");

export function coachToForm(coach: CoachRow): CoachForm {
    const slot = coach.weeklyAvailability[0];
    return {
        ...INITIAL_COACH_FORM,
        name: coach.user.name,
        email: coach.user.email,
        phone: coach.user.phone || coach.phone || "",
        countryCode: coach.user.countryCode || "",
        timezone: coach.user.timezone,
        designation: coach.designation,
        shortBio: coach.shortBio,
        biography: coach.biography,
        experienceYears: coach.experienceYears,
        specializations: coach.specializations.join(", "),
        courseIds: coach.courses.map((entry) => entry.course.id),
        days: [...new Set(coach.weeklyAvailability.map((row) => row.dayOfWeek))].sort((a, b) => a - b),
        startLocal: (slot && trimTime(slot.startLocal)) || INITIAL_COACH_FORM.startLocal,
        endLocal: (slot && trimTime(slot.endLocal)) || INITIAL_COACH_FORM.endLocal,
        breakStartLocal: (slot?.breakStartLocal && trimTime(slot.breakStartLocal)) || "",
        breakEndLocal: (slot?.breakEndLocal && trimTime(slot.breakEndLocal)) || "",
        sessionMinutes: slot?.sessionMinutes || INITIAL_COACH_FORM.sessionMinutes,
        maxSessionsPerDay: slot?.maxSessions || INITIAL_COACH_FORM.maxSessionsPerDay,
    };
}

export function buildCoachPayload(form: CoachForm, isEdit: boolean) {
    const {
        specializations,
        days,
        startLocal,
        endLocal,
        breakStartLocal,
        breakEndLocal,
        sessionMinutes,
        maxSessionsPerDay,
        password,
        ...coachFields
    } = form;

    return {
        ...coachFields,
        ...(isEdit ? {} : { password }),
        specializations: specializations
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
        availability: {
            days,
            startLocal,
            endLocal,
            breakStartLocal: breakStartLocal || null,
            breakEndLocal: breakEndLocal || null,
            sessionMinutes,
            maxSessionsPerDay,
        },
    };
}

/* ---------------------------- Time handling --------------------------- */

/** "09:00", "09:00:00" or "9:00 AM" -> minutes after midnight. */
export function parseMinutes(time: string): number | null {
    const match = time.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
    if (!match) return null;
    let hours = Number(match[1]);
    const meridiem = match[3]?.toUpperCase();
    if (meridiem === "PM" && hours < 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;
    return hours * 60 + Number(match[2]);
}

export function formatMinutes(total: number) {
    const hours = Math.floor(total / 60) % 24;
    const minutes = total % 60;
    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
}

export const formatTime = (time: string) => {
    const minutes = parseMinutes(time);
    return minutes === null ? time : formatMinutes(minutes);
};

export function safeTz(timezone: string | null | undefined) {
    try {
        new Intl.DateTimeFormat("en-US", { timeZone: timezone || "UTC" });
        return timezone || "UTC";
    } catch {
        return "UTC";
    }
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timezone: string) {
    let formatter = formatters.get(timezone);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat("en-US", {
            timeZone: timezone,
            hourCycle: "h23",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        });
        formatters.set(timezone, formatter);
    }
    return formatter;
}

/** Converts a timestamp into a calendar date (YYYY-MM-DD) and minutes in the given zone. */
export function toZoned(timestamp: number, timezone: string) {
    const parts = getFormatter(timezone).formatToParts(new Date(timestamp));
    const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
    const pad = (value: number) => String(value).padStart(2, "0");
    return {
        dateKey: `${read("year")}-${pad(read("month"))}-${pad(read("day"))}`,
        minutes: (read("hour") % 24) * 60 + read("minute"),
    };
}

function zoneOffset(timestamp: number, timezone: string) {
    const { dateKey, minutes } = toZoned(timestamp, timezone);
    const [year, month, day] = dateKey.split("-").map(Number);
    return Date.UTC(year, month - 1, day, 0, minutes) - Math.floor(timestamp / 60000) * 60000;
}

/** Wall-clock date + minutes in a zone -> real timestamp. */
export function zonedToTimestamp(dateKey: string, minutes: number, timezone: string) {
    const [year, month, day] = dateKey.split("-").map(Number);
    const guess = Date.UTC(year, month - 1, day, 0, minutes);
    const first = guess - zoneOffset(guess, timezone);
    return guess - zoneOffset(first, timezone);
}

export const addDays = (dateKey: string, amount: number) => {
    const [year, month, day] = dateKey.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10);
};

export const weekdayOf = (dateKey: string) => new Date(`${dateKey}T00:00:00Z`).getUTCDay();

export const formatDateKey = (dateKey: string, options: Intl.DateTimeFormatOptions) =>
    new Date(`${dateKey}T00:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

/* ------------------------------ Schedule ------------------------------ */

function toDateKey(value: string) {
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : new Date(parsed).toISOString().slice(0, 10);
}

/** Converts raw meetings into the coach's time zone so they line up with his slots. */
export function normalizeMeetings(meetings: MeetingRow[], coachTimezone: string): BookedSession[] {
    return meetings.flatMap((meeting) => {
        const minutes = parseMinutes(meeting.scheduledTime);
        const dateKey = toDateKey(meeting.scheduledDate);
        if (minutes === null || !dateKey) return [];
        const timestamp = zonedToTimestamp(dateKey, minutes, safeTz(meeting.timezone || coachTimezone));
        return [{ ...meeting, timestamp, ...toZoned(timestamp, coachTimezone) }];
    });
}

export function buildDay(coach: CoachRow, dateKey: string, sessions: BookedSession[]): DaySchedule {
    const rows = coach.weeklyAvailability.filter(
        (row) => row.isActive !== false && row.dayOfWeek === weekdayOf(dateKey)
    );
    const daySessions = sessions
        .filter((session) => session.dateKey === dateKey && session.meetingStatus !== "CANCELLED")
        .sort((a, b) => a.minutes - b.minutes);

    const slots: DaySlot[] = [];
    const used = new Set<BookedSession>();

    for (const row of rows) {
        const start = parseMinutes(row.startLocal);
        const end = parseMinutes(row.endLocal);
        if (start === null || end === null) continue;

        const step = row.sessionMinutes > 0 ? row.sessionMinutes : 60;
        const breakStart = row.breakStartLocal ? parseMinutes(row.breakStartLocal) : null;
        const breakEnd = row.breakEndLocal ? parseMinutes(row.breakEndLocal) : null;
        const hasBreak = breakStart !== null && breakEnd !== null && breakEnd > breakStart;

        for (let time = start; time + step <= end; time += step) {
            if (hasBreak && time < breakEnd && time + step > breakStart) continue;
            const session = daySessions.find(
                (item) => !used.has(item) && item.minutes >= time && item.minutes < time + step
            );
            if (session) used.add(session);
            slots.push({ start: time, end: time + step, state: session ? "booked" : "free", session });
        }
        if (hasBreak) slots.push({ start: breakStart, end: breakEnd, state: "break" });
    }

    slots.sort((a, b) => a.start - b.start);

    const max = rows[0]?.maxSessions ?? null;
    const booked = daySessions.length;
    if (max !== null && booked >= max) {
        slots.forEach((slot) => {
            if (slot.state === "free") slot.state = "full";
        });
    }

    return {
        dateKey,
        working: rows.length > 0,
        slots,
        extra: daySessions.filter((session) => !used.has(session)),
        booked,
        free: slots.filter((slot) => slot.state === "free").length,
        max,
    };
}

export const buildWeek = (coach: CoachRow, sessions: BookedSession[], startKey: string) =>
    Array.from({ length: 7 }, (_, index) => buildDay(coach, addDays(startKey, index), sessions));

export function liveState(day: DaySchedule | undefined, minutes: number): LiveState {
    const slot = day?.slots.find((item) => minutes >= item.start && minutes < item.end);
    if (!slot) return "off";
    if (slot.state === "booked") return "in-session";
    return slot.state === "free" ? "free" : "off";
}

export const isWorkingToday = (coach: CoachRow) => {
    if (coach.status !== "ACTIVE") return false;
    const today = weekdayOf(toZoned(Date.now(), safeTz(coach.user.timezone)).dateKey);
    return coach.weeklyAvailability.some((row) => row.isActive !== false && row.dayOfWeek === today);
};

/* ===== Data hook ===== */
interface CoachData {
    coaches: CoachRow[];
    courses: CourseOption[];
    students: StudentOption[];
    assignments: AssignmentRow[];
    analytics: Analytics;
}

const EMPTY_DATA: CoachData = {
    coaches: [],
    courses: [],
    students: [],
    assignments: [],
    analytics: EMPTY_ANALYTICS,
};

/** Loads coaches, courses, students and assignments (and optionally meetings). */
export function useCoachData(withMeetings = false) {
    const [data, setData] = useState<CoachData>(EMPTY_DATA);
    const [meetings, setMeetings] = useState<MeetingRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const reload = useCallback(async () => {
        try {
            const res = await fetch("/api/admin/coaches");
            if (!res.ok) throw new Error("Failed to load life coach data.");
            const json = await res.json();
            setData({
                coaches: json.coaches || [],
                courses: json.courses || [],
                students: json.students || [],
                assignments: json.assignments || [],
                analytics: json.analytics || EMPTY_ANALYTICS,
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        reload();
    }, [reload]);

    useEffect(() => {
        if (!withMeetings) return;
        let active = true;
        fetch("/api/admin/meetings")
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
                if (active && json?.meetings) setMeetings(json.meetings);
            })
            .catch(() => { });
        return () => {
            active = false;
        };
    }, [withMeetings]);

    return { ...data, meetings, loading, error, setError, reload };
}

/* ===== Small UI ===== */
export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" | "xl" }) {
    return (
        <span className={`${styles.avatar} ${styles[`avatar_${size}`]}`} aria-hidden="true">
            {getInitials(name)}
        </span>
    );
}

export function Field({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <label className={styles.field}>
            <span className={styles.label}>{label}</span>
            {children}
        </label>
    );
}

export function ErrorNotice({ message, onClose }: { message: string; onClose: () => void }) {
    return (
        <div className={styles.errorBox} role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{message}</span>
            <button type="button" className={styles.errorClose} onClick={onClose}>
                Dismiss
            </button>
        </div>
    );
}

export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
    useEffect(() => {
        const timer = setTimeout(onClose, 3500);
        return () => clearTimeout(timer);
    }, [message, onClose]);

    return (
        <div className={styles.toast} role="status">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>{message}</span>
        </div>
    );
}

export function Segmented<T extends string>({
    label,
    options,
    value,
    onChange,
}: {
    label: string;
    options: Array<{ id: T; label: string }>;
    value: T;
    onChange: (value: T) => void;
}) {
    return (
        <div className={styles.segmented} role="group" aria-label={label}>
            {options.map((option) => (
                <button
                    key={option.id}
                    type="button"
                    className={styles.segment}
                    data-active={value === option.id}
                    aria-pressed={value === option.id}
                    onClick={() => onChange(option.id)}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}

export function Drawer({
    title,
    subtitle,
    onClose,
    onSubmit,
    footer,
    children,
}: {
    title: string;
    subtitle?: string;
    onClose: () => void;
    onSubmit: (e: React.FormEvent) => void;
    footer: React.ReactNode;
    children: React.ReactNode;
}) {
    const titleId = useId();

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        document.body.classList.add(styles.noScroll);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.classList.remove(styles.noScroll);
        };
    }, [onClose]);

    return (
        <div className={styles.drawerRoot}>
            <div className={styles.backdrop} onClick={onClose} />
            <aside className={styles.drawer} role="dialog" aria-modal="true" aria-labelledby={titleId}>
                <form className={styles.drawerForm} onSubmit={onSubmit}>
                    <header className={styles.drawerHeader}>
                        <div>
                            <h3 id={titleId} className={styles.drawerTitle}>
                                {title}
                            </h3>
                            {subtitle && <p className={styles.drawerSubtitle}>{subtitle}</p>}
                        </div>
                        <button type="button" className={styles.iconBtn} onClick={onClose} aria-label="Close panel">
                            <X size={18} aria-hidden="true" />
                        </button>
                    </header>
                    <div className={styles.drawerBody}>{children}</div>
                    <footer className={styles.drawerFooter}>{footer}</footer>
                </form>
            </aside>
        </div>
    );
}

/* ===== Add / edit coach drawer ===== */
interface CoachFormDrawerProps {
    /** Pass a coach to edit it, omit to create a new one. */
    coach?: CoachRow | null;
    courses: CourseOption[];
    onClose: () => void;
    onSaved: (message: string) => void;
}

export function CoachFormDrawer({ coach, courses, onClose, onSaved }: CoachFormDrawerProps) {
    const isEdit = Boolean(coach);
    const [form, setForm] = useState<CoachForm>(() => (coach ? coachToForm(coach) : INITIAL_COACH_FORM));
    const [phoneCountry, setPhoneCountry] = useState(coach?.user.countryCode || "US");
    const [step, setStep] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const stepRef = useRef<HTMLDivElement>(null);

    const isLastStep = step === STEPS.length - 1;
    const setField = <K extends keyof CoachForm>(key: K, value: CoachForm[K]) =>
        setForm((current) => ({ ...current, [key]: value }));

    const goNext = () => {
        const fields = Array.from(
            stepRef.current?.querySelectorAll<HTMLInputElement>("input, textarea, select") ?? []
        );
        if (!fields.every((field) => field.reportValidity())) return;
        if (step === 0 && (!form.countryCode || !form.timezone)) {
            setError("Please select a country and time zone.");
            return;
        }
        setError(null);
        setStep((current) => current + 1);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isLastStep) {
            goNext();
            return;
        }
        const phone = normalizePhoneNumber(form.phone, phoneCountry);
        if (!phone) {
            setError("Enter a valid phone number for the selected country.");
            return;
        }
        setError(null);
        setSubmitting(true);
        const { ok, data } = await sendJson(
            coach ? `/api/admin/coaches/${coach.id}` : "/api/admin/coaches",
            coach ? "PATCH" : "POST",
            { ...buildCoachPayload(form, isEdit), phone }
        );
        setSubmitting(false);

        if (!ok) {
            setError(data.error || `Failed to ${isEdit ? "update" : "create"} life coach.`);
            return;
        }
        onSaved(isEdit ? `${form.name} was updated.` : `${form.name} was added as a life coach.`);
    };

    const submitLabel = !isLastStep
        ? "Next"
        : submitting
            ? isEdit
                ? "Updating..."
                : "Creating..."
            : isEdit
                ? "Save Changes"
                : "Create Life Coach";

    const SubmitIcon = !isLastStep ? ArrowRight : isEdit ? Pencil : UserPlus;

    return (
        <Drawer
            title={isEdit ? "Edit Life Coach" : "Add Life Coach"}
            subtitle={`Step ${step + 1} of ${STEPS.length}`}
            onClose={onClose}
            onSubmit={handleSubmit}
            footer={
                <>
                    <button
                        type="button"
                        className={styles.ghostBtn}
                        onClick={step === 0 ? onClose : () => setStep((current) => current - 1)}
                    >
                        {step === 0 ? "Cancel" : "Back"}
                    </button>
                    <button type="submit" className={styles.primaryBtn} disabled={submitting}>
                        {submitting ? (
                            <Loader2 size={16} className={styles.spin} aria-hidden="true" />
                        ) : (
                            <SubmitIcon size={16} aria-hidden="true" />
                        )}
                        <span>{submitLabel}</span>
                    </button>
                </>
            }
        >
            <ol className={styles.stepper}>
                {STEPS.map((label, index) => (
                    <li
                        key={label}
                        className={styles.stepItem}
                        data-state={index < step ? "done" : index === step ? "current" : "todo"}
                    >
                        <span className={styles.stepBadge}>
                            {index < step ? <Check size={14} aria-hidden="true" /> : index + 1}
                        </span>
                        <span className={styles.stepLabel}>{label}</span>
                    </li>
                ))}
            </ol>

            {error && <ErrorNotice message={error} onClose={() => setError(null)} />}

            <div key={step} ref={stepRef} className={styles.stepFields}>
                {step === 0 && (
                    <>
                        <Field label="Full name">
                            <input type="text" value={form.name} onChange={(e) => setField("name", e.target.value)} required className={styles.input} />
                        </Field>
                        <Field label="Email address">
                            <input type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} required className={styles.input} />
                        </Field>
                        <Field label="Phone number">
                            <CountryCallingCodeSelect
                                value={phoneCountry}
                                onChange={setPhoneCountry}
                                label="Phone country"
                            />
                            <input type="tel" value={form.phone} onChange={(e) => setField("phone", e.target.value)} required className={styles.input} />
                        </Field>
                        {!isEdit && (
                            <Field label="Initial login password">
                                <input type="password" value={form.password} onChange={(e) => setField("password", e.target.value)} required className={styles.input} />
                            </Field>
                        )}
                        <CountryTimezoneSelector
                            countryCode={form.countryCode}
                            timezone={form.timezone}
                            required
                            onChange={(country, zone) => setForm((current) => ({ ...current, countryCode: country, timezone: zone }))}
                        />
                    </>
                )}

                {step === 1 && (
                    <>
                        <Field label="Designation">
                            <input type="text" placeholder="e.g. Senior Mindfulness Coach" value={form.designation} onChange={(e) => setField("designation", e.target.value)} required className={styles.input} />
                        </Field>
                        <Field label="Years of experience">
                            <input type="number" min={0} value={form.experienceYears} onChange={(e) => setField("experienceYears", Number(e.target.value))} className={styles.input} />
                        </Field>
                        <Field label="Specializations (comma-separated)">
                            <input type="text" value={form.specializations} onChange={(e) => setField("specializations", e.target.value)} className={styles.input} />
                        </Field>
                        <Field label="Short introduction">
                            <input type="text" value={form.shortBio} onChange={(e) => setField("shortBio", e.target.value)} required className={styles.input} />
                        </Field>
                        <Field label="Detailed biography">
                            <textarea value={form.biography} onChange={(e) => setField("biography", e.target.value)} required rows={4} className={styles.input} />
                        </Field>
                    </>
                )}

                {step === 2 && (
                    <>
                        <fieldset className={styles.fieldset}>
                            <legend className={styles.legend}>Weekly availability (coach local time)</legend>
                            <div className={styles.chipRow}>
                                {WEEK_DAYS.map((day) => (
                                    <label key={day.value} className={styles.chip} title={day.label}>
                                        <input
                                            type="checkbox"
                                            className={styles.srOnly}
                                            checked={form.days.includes(day.value)}
                                            onChange={() => setField("days", toggleItem(form.days, day.value).sort((a, b) => a - b))}
                                        />
                                        <span>{day.short}</span>
                                    </label>
                                ))}
                            </div>
                            <div className={styles.twoCol}>
                                <Field label="Start">
                                    <input type="time" value={form.startLocal} onChange={(e) => setField("startLocal", e.target.value)} className={styles.input} required />
                                </Field>
                                <Field label="End">
                                    <input type="time" value={form.endLocal} onChange={(e) => setField("endLocal", e.target.value)} className={styles.input} required />
                                </Field>
                                <Field label="Break starts">
                                    <input type="time" value={form.breakStartLocal} onChange={(e) => setField("breakStartLocal", e.target.value)} className={styles.input} />
                                </Field>
                                <Field label="Break ends">
                                    <input type="time" value={form.breakEndLocal} onChange={(e) => setField("breakEndLocal", e.target.value)} className={styles.input} />
                                </Field>
                                <Field label="Session minutes">
                                    <input type="number" min={15} max={240} step={15} value={form.sessionMinutes} onChange={(e) => setField("sessionMinutes", Number(e.target.value))} className={styles.input} />
                                </Field>
                                <Field label="Max sessions per day">
                                    <input type="number" min={1} max={24} value={form.maxSessionsPerDay} onChange={(e) => setField("maxSessionsPerDay", Number(e.target.value))} className={styles.input} />
                                </Field>
                            </div>
                        </fieldset>

                        <fieldset className={styles.fieldset}>
                            <legend className={styles.legend}>Courses this coach can mentor</legend>
                            {courses.length === 0 && <p className={styles.muted}>No courses available yet.</p>}
                            <div className={styles.chipRow}>
                                {courses.map((course) => (
                                    <label key={course.id} className={styles.chip}>
                                        <input
                                            type="checkbox"
                                            className={styles.srOnly}
                                            checked={form.courseIds.includes(course.id)}
                                            onChange={() => setField("courseIds", toggleItem(form.courseIds, course.id))}
                                        />
                                        <span>{course.title}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                    </>
                )}
            </div>
        </Drawer>
    );
}

/* ===== Assign students drawer ===== */
interface AssignStudentsDrawerProps {
    coach: CoachRow;
    courses: CourseOption[];
    students: StudentOption[];
    assignments: AssignmentRow[];
    onClose: () => void;
    onSaved: (message: string) => void;
}

export function AssignStudentsDrawer({ coach, courses, students, assignments, onClose, onSaved }: AssignStudentsDrawerProps) {
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [courseId, setCourseId] = useState("");
    const [notes, setNotes] = useState("");
    const [search, setSearch] = useState("");
    const [country, setCountry] = useState("");
    const [onlyUnassigned, setOnlyUnassigned] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const countryOptions = useMemo(() => getCountryOptions(), []);

    const { assignedIds, withThisCoachIds } = useMemo(() => {
        const active = assignments.filter((a) => a.assignmentStatus === "ACTIVE");
        return {
            assignedIds: new Set(active.map((a) => a.student.id)),
            withThisCoachIds: new Set(active.filter((a) => a.coach.id === coach.id).map((a) => a.student.id)),
        };
    }, [assignments, coach.id]);

    const filteredStudents = useMemo(() => {
        const query = search.trim().toLowerCase();
        return students.filter(
            (student) =>
                (!country || student.countryCode === country) &&
                (!onlyUnassigned || !assignedIds.has(student.id)) &&
                (!query || student.name.toLowerCase().includes(query) || student.email.toLowerCase().includes(query))
        );
    }, [students, country, search, onlyUnassigned, assignedIds]);

    const count = selectedIds.length;
    const plural = count > 1 ? "s" : "";

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (count === 0) {
            setError("Please select at least one student.");
            return;
        }
        setError(null);
        setSubmitting(true);
        const { ok, data } = await sendJson("/api/admin/coaches/assignments", "POST", {
            coachId: coach.id,
            studentIds: selectedIds,
            courseId: courseId || null,
            notes,
        });
        setSubmitting(false);

        if (!ok) {
            setError(data.error || "Failed to assign students.");
            return;
        }
        onSaved(`${count} student${plural} assigned to ${coach.user.name}.`);
    };

    return (
        <Drawer
            title="Assign students"
            subtitle={`to ${coach.user.name}`}
            onClose={onClose}
            onSubmit={handleSubmit}
            footer={
                <>
                    <button type="button" className={styles.ghostBtn} onClick={onClose}>
                        Cancel
                    </button>
                    <button type="submit" className={styles.primaryBtn} disabled={submitting || count === 0}>
                        {submitting ? <Loader2 size={16} className={styles.spin} aria-hidden="true" /> : <UserPlus size={16} aria-hidden="true" />}
                        <span>{submitting ? "Assigning..." : count > 0 ? `Assign ${count} student${plural}` : "Assign students"}</span>
                    </button>
                </>
            }
        >
            {error && <ErrorNotice message={error} onClose={() => setError(null)} />}

            <Field label="Course (optional)">
                <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className={styles.input}>
                    <option value="">General Mentorship</option>
                    {courses.map((course) => (
                        <option key={course.id} value={course.id}>
                            {course.title}
                        </option>
                    ))}
                </select>
            </Field>

            <div className={styles.pickerTools}>
                <div className={styles.searchWrap}>
                    <Search size={16} className={styles.searchIcon} aria-hidden="true" />
                    <input
                        type="search"
                        placeholder="Search students"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className={`${styles.input} ${styles.searchInput}`}
                        aria-label="Search students"
                    />
                </div>
                <select value={country} onChange={(e) => setCountry(e.target.value)} className={styles.input} aria-label="Filter students by country">
                    <option value="">All countries</option>
                    {countryOptions.map((option) => (
                        <option key={option.code} value={option.code}>
                            {option.flag} {option.name}
                        </option>
                    ))}
                </select>
            </div>

            <div className={styles.bulkRow}>
                <button
                    type="button"
                    className={styles.pill}
                    data-active={onlyUnassigned}
                    aria-pressed={onlyUnassigned}
                    onClick={() => setOnlyUnassigned((current) => !current)}
                >
                    Waiting for a coach
                </button>
                <button
                    type="button"
                    className={styles.linkBtn}
                    disabled={filteredStudents.length === 0}
                    onClick={() => setSelectedIds((current) => [...new Set([...current, ...filteredStudents.map((s) => s.id)])])}
                >
                    Select all
                </button>
                <button type="button" className={styles.linkBtn} onClick={() => setSelectedIds([])} disabled={count === 0}>
                    Clear
                </button>
            </div>

            <ul className={styles.pickList}>
                {filteredStudents.length === 0 && <li className={styles.muted}>No students found.</li>}
                {filteredStudents.map((student) => (
                    <li key={student.id}>
                        <label className={styles.pickRow} data-checked={selectedIds.includes(student.id)}>
                            <input
                                type="checkbox"
                                checked={selectedIds.includes(student.id)}
                                onChange={() => setSelectedIds(toggleItem(selectedIds, student.id))}
                            />
                            <span className={styles.pickText}>
                                <strong>{student.name}</strong>
                                <span>{student.email}</span>
                            </span>
                            {withThisCoachIds.has(student.id) && <span className={styles.badge}>With this coach</span>}
                        </label>
                    </li>
                ))}
            </ul>

            <Field label="Notes (optional)">
                <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className={styles.input} />
            </Field>
        </Drawer>
    );
}