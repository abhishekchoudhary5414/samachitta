"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ClipboardList,
  Globe2,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  SlidersHorizontal,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
  type LucideIcon,
} from "lucide-react";
import CoachAssignmentManagement from "./CoachAssignmentManagement";
import CountryTimezoneSelector from "@/components/timezone/CountryTimezoneSelector";
import { getCountryOptions, getTimezoneOptions } from "@/lib/country-timezone";
import styles from "./LifeCoachManagement.module.css";

/* ----------------------------- Types ----------------------------- */

interface CoachRow {
  id: string;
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
  weeklyAvailability: Array<{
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
  }>;
}

interface CourseOption {
  id: string;
  title: string;
}

interface StudentOption {
  id: string;
  name: string;
  email: string;
  countryCode: string | null;
}

interface AssignmentRow {
  id: string;
  assignmentStatus: string;
  coach: { id: string; user: { name: string } };
  student: { id: string; name: string; email: string };
  course: { title: string } | null;
}

interface CoachForm {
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

type DrawerType = "add" | "edit" | "assign" | null;
type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

/* ---------------------------- Constants --------------------------- */

const EMPTY_ANALYTICS = {
  totalCoaches: 0,
  activeCoaches: 0,
  totalAssignedStudents: 0,
  totalActiveAssignments: 0,
  studentsWithoutCoach: 0,
  completedAssignments: 0,
};

const INITIAL_COACH_FORM: CoachForm = {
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

const STEPS = ["Account", "Profile", "Schedule"];

const WEEK_DAYS = [
  { value: 0, short: "Sun", label: "Sunday" },
  { value: 1, short: "Mon", label: "Monday" },
  { value: 2, short: "Tue", label: "Tuesday" },
  { value: 3, short: "Wed", label: "Wednesday" },
  { value: 4, short: "Thu", label: "Thursday" },
  { value: 5, short: "Fri", label: "Friday" },
  { value: 6, short: "Sat", label: "Saturday" },
];

const STATUS_FILTERS: Array<{ id: StatusFilter; label: string }> = [
  { id: "ALL", label: "All" },
  { id: "ACTIVE", label: "Active" },
  { id: "INACTIVE", label: "Inactive" },
];

const ASSIGNMENT_STATUSES = ["ACTIVE", "COMPLETED", "PAUSED", "CANCELLED"];

/* ----------------------------- Helpers ---------------------------- */

const toggleItem = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item];

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

async function sendJson(url: string, method: "POST" | "PATCH", body: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

/* ------------------------ Small components ------------------------ */

function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`${styles.field} ${className ?? ""}`}>
      <span className={styles.label}>{label}</span>
      {children}
    </label>
  );
}

function ErrorNotice({ message, onClose }: { message: string; onClose: () => void }) {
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

function Drawer({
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
      <aside className={styles.drawer} role="dialog" aria-modal="true" aria-labelledby="lcm-drawer-title">
        <form className={styles.drawerForm} onSubmit={onSubmit}>
          <header className={styles.drawerHeader}>
            <div>
              <h3 id="lcm-drawer-title" className={styles.drawerTitle}>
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

/* ---------------------------- Component --------------------------- */

export default function LifeCoachManagement() {
  const [coaches, setCoaches] = useState<CoachRow[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [analytics, setAnalytics] = useState(EMPTY_ANALYTICS);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedCoachId, setSelectedCoachId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<DrawerType>(null);

  // Coach list filters
  const [coachSearch, setCoachSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [showFilters, setShowFilters] = useState(false);
  const [coachCountryFilter, setCoachCountryFilter] = useState("");
  const [coachTimezoneFilter, setCoachTimezoneFilter] = useState("");

  // Add coach
  const [form, setForm] = useState<CoachForm>(INITIAL_COACH_FORM);
  const [step, setStep] = useState(0);
  const stepRef = useRef<HTMLDivElement>(null);

  // Assign students
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [assignCourseId, setAssignCourseId] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [studentCountryFilter, setStudentCountryFilter] = useState("");
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);

  const setField = <K extends keyof CoachForm>(key: K, value: CoachForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/coaches");
      if (!res.ok) throw new Error("Failed to load life coach data.");
      const data = await res.json();
      setCoaches(data.coaches || []);
      setCourses(data.courses || []);
      setStudents(data.students || []);
      setAssignments(data.assignments || []);
      setAnalytics(data.analytics || EMPTY_ANALYTICS);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const closeDrawer = useCallback(() => {
    setDrawer(null);
    setError(null);
  }, []);

  /* ------------------------- Derived data -------------------------- */

  const countryOptions = useMemo(() => getCountryOptions(), []);
  const coachTimezones = coachCountryFilter ? getTimezoneOptions(coachCountryFilter) : [];

  const selectedCoach = coaches.find((coach) => coach.id === selectedCoachId) ?? null;

  const filteredCoaches = useMemo(() => {
    const query = coachSearch.trim().toLowerCase();
    return coaches.filter(
      (coach) =>
        (statusFilter === "ALL" || coach.status === statusFilter) &&
        (!coachCountryFilter || coach.user.countryCode === coachCountryFilter) &&
        (!coachTimezoneFilter || coach.user.timezone === coachTimezoneFilter) &&
        (!query ||
          coach.user.name.toLowerCase().includes(query) ||
          coach.user.email.toLowerCase().includes(query) ||
          coach.designation.toLowerCase().includes(query))
    );
  }, [coaches, coachSearch, statusFilter, coachCountryFilter, coachTimezoneFilter]);

  const coachAssignments = useMemo(
    () => assignments.filter((assignment) => assignment.coach.id === selectedCoachId),
    [assignments, selectedCoachId]
  );

  const assignedStudentIds = useMemo(
    () =>
      new Set(
        assignments.filter((a) => a.assignmentStatus === "ACTIVE").map((a) => a.student.id)
      ),
    [assignments]
  );

  const withThisCoachIds = useMemo(
    () =>
      new Set(
        coachAssignments.filter((a) => a.assignmentStatus === "ACTIVE").map((a) => a.student.id)
      ),
    [coachAssignments]
  );

  const filteredStudents = useMemo(() => {
    const query = studentSearch.trim().toLowerCase();
    return students.filter(
      (student) =>
        (!studentCountryFilter || student.countryCode === studentCountryFilter) &&
        (!onlyUnassigned || !assignedStudentIds.has(student.id)) &&
        (!query ||
          student.name.toLowerCase().includes(query) ||
          student.email.toLowerCase().includes(query))
    );
  }, [students, studentCountryFilter, studentSearch, onlyUnassigned, assignedStudentIds]);

  /* ----------------------------- Actions ---------------------------- */

  const openAddDrawer = () => {
    setError(null);
    setStep(0);
    setDrawer("add");
  };

  const openEditDrawer = () => {
    setError(null);
    if (!selectedCoachId) return;
    const coach = coaches.find((c) => c.id === selectedCoachId);
    if (!coach) return;
    setForm((current) => ({
      ...current,
      name: coach.user.name,
      email: coach.user.email,
      phone: coach.user.phone || "",
      countryCode: coach.user.countryCode || "",
      timezone: coach.user.timezone,
      designation: coach.designation,
      shortBio: coach.shortBio,
      biography: coach.biography,
      experienceYears: coach.experienceYears,
      specializations: coach.specializations.join(", "),
      courseIds: coach.courses.map((c) => c.course.id),
      days: coach.weeklyAvailability.map((a) => a.dayOfWeek),
      startLocal: coach.weeklyAvailability[0]?.startLocal.split(":").slice(0, 2).join(":") || "09:00",
      endLocal: coach.weeklyAvailability[0]?.endLocal.split(":").slice(0, 2).join(":") || "17:00",
      breakStartLocal: coach.weeklyAvailability[0]?.breakStartLocal?.split(":").slice(0, 2).join(":") || "",
      breakEndLocal: coach.weeklyAvailability[0]?.breakEndLocal?.split(":").slice(0, 2).join(":") || "",
      sessionMinutes: coach.weeklyAvailability[0]?.sessionMinutes || 60,
      maxSessionsPerDay: coach.weeklyAvailability[0]?.maxSessions || 6,
    }));
    setStep(0);
    setDrawer("edit");
  };

  const openAssignDrawer = () => {
    setError(null);
    setSelectedStudentIds([]);
    setAssignCourseId("");
    setAssignNotes("");
    setStudentSearch("");
    setStudentCountryFilter("");
    setOnlyUnassigned(false);
    setDrawer("assign");
  };

  const validateStep = () =>
    Array.from(
      stepRef.current?.querySelectorAll<HTMLInputElement>("input, textarea, select") ?? []
    ).every((field) => field.reportValidity());

  const goNext = () => {
    if (!validateStep()) return;
    if (step === 0 && (!form.countryCode || !form.timezone)) {
      setError("Please select a country and time zone.");
      return;
    }
    setError(null);
    setStep((current) => current + 1);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < STEPS.length - 1) {
      goNext();
      return;
    }
    setError(null);
    setSubmitting(true);
    const {
      specializations,
      days,
      startLocal,
      endLocal,
      breakStartLocal,
      breakEndLocal,
      sessionMinutes,
      maxSessionsPerDay,
      ...coachFields
    } = form;

    const { ok, data } = await sendJson("/api/admin/coaches", "POST", {
      ...coachFields,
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
    });
    setSubmitting(false);

    if (!ok) {
      setError(data.error || "Failed to create life coach.");
      return;
    }
    setNotice(`${form.name} was added as a life coach.`);
    setForm(INITIAL_COACH_FORM);
    closeDrawer();
    await loadData();
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < STEPS.length - 1) {
      goNext();
      return;
    }
    setError(null);
    setSubmitting(true);
    const {
      specializations,
      days,
      startLocal,
      endLocal,
      breakStartLocal,
      breakEndLocal,
      sessionMinutes,
      maxSessionsPerDay,
      ...coachFields
    } = form;

    const { ok, data } = await sendJson(`/api/admin/coaches/${selectedCoachId}`, "PATCH", {
      ...coachFields,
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
    });
    setSubmitting(false);

    if (!ok) {
      setError(data.error || "Failed to update life coach.");
      return;
    }
    setNotice(`${form.name} was updated.`);
    setForm(INITIAL_COACH_FORM);
    closeDrawer();
    await loadData();
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCoach) return;
    setError(null);
    if (selectedStudentIds.length === 0) {
      setError("Please select at least one student.");
      return;
    }
    setSubmitting(true);
    const { ok, data } = await sendJson("/api/admin/coaches/assignments", "POST", {
      coachId: selectedCoach.id,
      studentIds: selectedStudentIds,
      courseId: assignCourseId || null,
      notes: assignNotes,
    });
    setSubmitting(false);

    if (!ok) {
      setError(data.error || "Failed to assign students.");
      return;
    }
    setNotice(
      `${selectedStudentIds.length} student${selectedStudentIds.length > 1 ? "s" : ""} assigned to ${selectedCoach.user.name}.`
    );
    closeDrawer();
    await loadData();
  };

  const handleToggleStatus = async (coach: CoachRow) => {
    const { ok, data } = await sendJson(`/api/admin/coaches/${coach.id}`, "PATCH", {
      status: coach.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
    });
    if (!ok) setError(data.error || "Failed to update coach status.");
    await loadData();
  };

  const handleUpdateAssignmentStatus = async (assignmentId: string, assignmentStatus: string) => {
    const { ok, data } = await sendJson("/api/admin/coaches/assignments", "PATCH", {
      assignmentId,
      assignmentStatus,
    });
    if (!ok) setError(data.error || "Failed to update assignment.");
    await loadData();
  };

  const selectAllVisibleStudents = () =>
    setSelectedStudentIds((current) => [
      ...new Set([...current, ...filteredStudents.map((student) => student.id)]),
    ]);

  /* ------------------------------ View ------------------------------ */

  const stats: Array<{ icon: LucideIcon; label: string; value: number; hint?: string }> = [
    { icon: Users, label: "Life coaches", value: analytics.totalCoaches, hint: `${analytics.activeCoaches} active` },
    { icon: UserCheck, label: "Students with a coach", value: analytics.totalAssignedStudents },
    { icon: UserX, label: "Waiting for a coach", value: analytics.studentsWithoutCoach },
    { icon: ClipboardList, label: "Active assignments", value: analytics.totalActiveAssignments },
    { icon: CheckCircle2, label: "Completed", value: analytics.completedAssignments },
  ];

  const isLastStep = step === STEPS.length - 1;
  const activeCoachAssignments = coachAssignments.filter((a) => a.assignmentStatus === "ACTIVE").length;

  return (
    <section className={styles.section} aria-labelledby="life-coach-mgmt-heading">
      {/* Header */}
      <header className={styles.header}>
        <div>
          <h2 id="life-coach-mgmt-heading" className={styles.heading}>
            Life Coaches
          </h2>
          <p className={styles.subheading}>
            Match every student with the mentor who will guide their practice.
          </p>
        </div>
        <button type="button" className={styles.primaryBtn} onClick={openAddDrawer}>
          <Plus size={16} aria-hidden="true" />
          <span>Add Life Coach</span>
        </button>
      </header>

      {/* Stats */}
      <div className={styles.statsStrip}>
        {stats.map(({ icon: Icon, label, value, hint }) => (
          <div key={label} className={styles.stat}>
            <span className={styles.statIcon}>
              <Icon size={18} aria-hidden="true" />
            </span>
            <div>
              <strong className={styles.statValue}>{value}</strong>
              <span className={styles.statLabel}>
                {label}
                {hint && <em className={styles.statHint}> · {hint}</em>}
              </span>
            </div>
          </div>
        ))}
      </div>

      {error && !drawer && <ErrorNotice message={error} onClose={() => setError(null)} />}

      {loading ? (
        <div className={styles.loading} role="status">
          <Loader2 size={20} className={styles.spin} aria-hidden="true" />
          <span>Loading life coach data...</span>
        </div>
      ) : (
        <div className={styles.workspace} data-view={selectedCoach ? "detail" : "list"}>
          {/* ------------------------ Coach list ------------------------ */}
          <aside className={styles.listPane} aria-label="Life coaches">
            <div className={styles.listTools}>
              <div className={styles.searchWrap}>
                <Search size={16} className={styles.searchIcon} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search coaches"
                  value={coachSearch}
                  onChange={(e) => setCoachSearch(e.target.value)}
                  className={`${styles.input} ${styles.searchInput}`}
                  aria-label="Search coaches"
                />
              </div>
              <button
                type="button"
                className={styles.iconBtn}
                data-active={showFilters}
                aria-pressed={showFilters}
                aria-label="Toggle location filters"
                onClick={() => setShowFilters((current) => !current)}
              >
                <SlidersHorizontal size={18} aria-hidden="true" />
              </button>
            </div>

            <div className={styles.segmented} role="group" aria-label="Filter by status">
              {STATUS_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  className={styles.segment}
                  data-active={statusFilter === filter.id}
                  onClick={() => setStatusFilter(filter.id)}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {showFilters && (
              <div className={styles.filterGrid}>
                <select
                  value={coachCountryFilter}
                  onChange={(e) => {
                    setCoachCountryFilter(e.target.value);
                    setCoachTimezoneFilter("");
                  }}
                  className={styles.input}
                  aria-label="Filter coaches by country"
                >
                  <option value="">All countries</option>
                  {countryOptions.map((country) => (
                    <option key={country.code} value={country.code}>
                      {country.flag} {country.name}
                    </option>
                  ))}
                </select>
                <select
                  value={coachTimezoneFilter}
                  onChange={(e) => setCoachTimezoneFilter(e.target.value)}
                  className={styles.input}
                  aria-label="Filter coaches by time zone"
                  disabled={!coachCountryFilter}
                >
                  <option value="">All time zones</option>
                  {coachTimezones.map((zone) => (
                    <option key={zone.value} value={zone.value}>
                      {zone.label} ({zone.value})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {filteredCoaches.length === 0 ? (
              <div className={styles.empty}>
                <Users size={28} aria-hidden="true" />
                <p>{coaches.length === 0 ? "No life coaches yet." : "No coaches match your filters."}</p>
              </div>
            ) : (
              <ul className={styles.coachList}>
                {filteredCoaches.map((coach) => (
                  <li key={coach.id}>
                    <button
                      type="button"
                      className={styles.coachItem}
                      data-selected={coach.id === selectedCoachId}
                      onClick={() => setSelectedCoachId(coach.id)}
                    >
                      <span className={styles.avatar} aria-hidden="true">
                        {getInitials(coach.user.name)}
                      </span>
                      <span className={styles.coachItemText}>
                        <strong>{coach.user.name}</strong>
                        <span>{coach.designation}</span>
                      </span>
                      <span className={styles.dot} data-status={coach.status} title={coach.status} />
                      <ChevronRight size={16} className={styles.chevron} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          {/* ----------------------- Coach detail ----------------------- */}
          <section className={styles.detailPane} aria-live="polite">
            {!selectedCoach ? (
              <div className={styles.placeholder}>
                <span className={styles.placeholderIcon}>
                  <Users size={30} aria-hidden="true" />
                </span>
                <h3>Select a life coach</h3>
                <p>See their students and courses, change their status or assign new students.</p>
              </div>
            ) : (
              <>
                <button type="button" className={styles.backBtn} onClick={() => setSelectedCoachId(null)}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>All coaches</span>
                </button>

                <div className={styles.detailHeader}>
                  <span className={`${styles.avatar} ${styles.avatarLg}`} aria-hidden="true">
                    {getInitials(selectedCoach.user.name)}
                  </span>
                  <div className={styles.detailTitle}>
                    <h3>{selectedCoach.user.name}</h3>
                    <p>
                      {selectedCoach.designation} · {selectedCoach.experienceYears} yrs experience
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedCoach.status === "ACTIVE"}
                    className={styles.switch}
                    onClick={() => handleToggleStatus(selectedCoach)}
                  >
                    <span className={styles.switchTrack}>
                      <span className={styles.switchThumb} />
                    </span>
                    <span>{selectedCoach.status === "ACTIVE" ? "Active" : "Inactive"}</span>
                  </button>
                  <button type="button" className={styles.secondaryBtn} onClick={openEditDrawer}>
                    <Pencil size={15} aria-hidden="true" />
                    <span>Edit settings</span>
                  </button>
                </div>

                <ul className={styles.contactList}>
                  <li>
                    <Mail size={14} aria-hidden="true" />
                    <span>{selectedCoach.user.email}</span>
                  </li>
                  <li>
                    <Globe2 size={14} aria-hidden="true" />
                    <span>
                      {selectedCoach.user.countryCode || "Location incomplete"} · {selectedCoach.user.timezone}
                    </span>
                  </li>
                  <li>
                    <Phone size={14} aria-hidden="true" />
                    <span>{selectedCoach.user.phone || selectedCoach.phone || "Phone not provided"}</span>
                  </li>
                </ul>

                <div className={styles.miniStats}>
                  <div>
                    <strong>{activeCoachAssignments}</strong>
                    <span>Active students</span>
                  </div>
                  <div>
                    <strong>{selectedCoach.assignments.length}</strong>
                    <span>Total assignments</span>
                  </div>
                  <div>
                    <strong>{selectedCoach.courses.length}</strong>
                    <span>Courses</span>
                  </div>
                </div>

                <div className={styles.detailSection}>
                  <h4 className={styles.sectionTitle}>Coach profile</h4>
                  <p className={styles.muted}>{selectedCoach.shortBio || "No short bio added."}</p>
                  {selectedCoach.specializations.length > 0 && (
                    <div className={styles.tagRow}>
                      {selectedCoach.specializations.map((item) => <span className={styles.tag} key={item}>{item}</span>)}
                    </div>
                  )}
                </div>

                <div className={styles.detailSection}>
                  <h4 className={styles.sectionTitle}>
                    <Clock3 size={16} aria-hidden="true" />
                    <span>Available slots</span>
                  </h4>
                  {selectedCoach.weeklyAvailability.length === 0 ? (
                    <p className={styles.muted}>No weekly availability configured.</p>
                  ) : (
                    <div className={styles.tagRow}>
                      {selectedCoach.weeklyAvailability.map((slot) => (
                        <span className={styles.tag} key={slot.id}>
                          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][slot.dayOfWeek]} · {slot.startLocal}–{slot.endLocal} · {slot.sessionMinutes} min{slot.maxSessions ? ` · ${slot.maxSessions} max` : ""}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className={styles.detailSection}>
                  <h4 className={styles.sectionTitle}>
                    <BookOpen size={16} aria-hidden="true" />
                    <span>Courses</span>
                  </h4>
                  {selectedCoach.courses.length === 0 ? (
                    <p className={styles.muted}>No courses assigned to this coach.</p>
                  ) : (
                    <div className={styles.tagRow}>
                      {selectedCoach.courses.map(({ course }) => (
                        <span key={course.id} className={styles.tag}>
                          {course.title}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className={styles.detailSection}>
                  <div className={styles.sectionHead}>
                    <h4 className={styles.sectionTitle}>
                      <UserCheck size={16} aria-hidden="true" />
                      <span>Students ({coachAssignments.length})</span>
                    </h4>
                    <button type="button" className={styles.secondaryBtn} onClick={openAssignDrawer}>
                      <UserPlus size={16} aria-hidden="true" />
                      <span>Assign students</span>
                    </button>
                  </div>

                  {coachAssignments.length === 0 ? (
                    <div className={styles.empty}>
                      <ClipboardList size={28} aria-hidden="true" />
                      <p>No students assigned yet.</p>
                    </div>
                  ) : (
                    <ul className={styles.studentList}>
                      {coachAssignments.map((assignment) => (
                        <li key={assignment.id} className={styles.studentItem}>
                          <span className={`${styles.avatar} ${styles.avatarSm}`} aria-hidden="true">
                            {getInitials(assignment.student.name)}
                          </span>
                          <div className={styles.studentMeta}>
                            <strong>{assignment.student.name}</strong>
                            <span>{assignment.student.email}</span>
                          </div>
                          <span className={styles.courseTag}>{assignment.course?.title || "General Mentorship"}</span>
                          <select
                            value={assignment.assignmentStatus}
                            onChange={(e) => handleUpdateAssignmentStatus(assignment.id, e.target.value)}
                            className={`${styles.input} ${styles.statusSelect}`}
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
              </>
            )}
          </section>
        </div>
      )}

      <CoachAssignmentManagement />

      {/* --------------------------- Add coach --------------------------- */}
      {(drawer === "add" || drawer === "edit") && (
        <Drawer
          title={drawer === "edit" ? "Edit Life Coach" : "Add Life Coach"}
          subtitle={`Step ${step + 1} of ${STEPS.length}`}
          onClose={closeDrawer}
          onSubmit={drawer === "edit" ? handleEditSubmit : handleAddSubmit}
          footer={
            <>
              <button
                type="button"
                className={styles.ghostBtn}
                onClick={step === 0 ? closeDrawer : () => setStep((current) => current - 1)}
              >
                {step === 0 ? "Cancel" : "Back"}
              </button>
              <button type="submit" className={styles.primaryBtn} disabled={submitting}>
                {submitting ? (
                  <Loader2 size={16} className={styles.spin} aria-hidden="true" />
                ) : isLastStep ? (
                  drawer === "edit" ? <Pencil size={16} aria-hidden="true" /> : <UserPlus size={16} aria-hidden="true" />
                ) : (
                  <ArrowRight size={16} aria-hidden="true" />
                )}
                <span>{isLastStep ? (submitting ? (drawer === "edit" ? "Updating..." : "Creating...") : drawer === "edit" ? "Save Changes" : "Create Life Coach") : "Next"}</span>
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
                  <input type="tel" value={form.phone} onChange={(e) => setField("phone", e.target.value)} required className={styles.input} />
                </Field>
                {drawer === "add" && (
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
      )}

      {/* ------------------------ Assign students ------------------------ */}
      {drawer === "assign" && selectedCoach && (
        <Drawer
          title="Assign students"
          subtitle={`to ${selectedCoach.user.name}`}
          onClose={closeDrawer}
          onSubmit={handleAssignSubmit}
          footer={
            <>
              <button type="button" className={styles.ghostBtn} onClick={closeDrawer}>
                Cancel
              </button>
              <button type="submit" className={styles.primaryBtn} disabled={submitting || selectedStudentIds.length === 0}>
                {submitting ? <Loader2 size={16} className={styles.spin} aria-hidden="true" /> : <UserPlus size={16} aria-hidden="true" />}
                <span>
                  {submitting
                    ? "Assigning..."
                    : selectedStudentIds.length > 0
                      ? `Assign ${selectedStudentIds.length} student${selectedStudentIds.length > 1 ? "s" : ""}`
                      : "Assign students"}
                </span>
              </button>
            </>
          }
        >
          {error && <ErrorNotice message={error} onClose={() => setError(null)} />}

          <Field label="Course (optional)">
            <select value={assignCourseId} onChange={(e) => setAssignCourseId(e.target.value)} className={styles.input}>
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
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className={`${styles.input} ${styles.searchInput}`}
                aria-label="Search students"
              />
            </div>
            <select
              value={studentCountryFilter}
              onChange={(e) => setStudentCountryFilter(e.target.value)}
              className={styles.input}
              aria-label="Filter students by country"
            >
              <option value="">All countries</option>
              {countryOptions.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.flag} {country.name}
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
            <button type="button" className={styles.linkBtn} onClick={selectAllVisibleStudents} disabled={filteredStudents.length === 0}>
              Select all
            </button>
            <button type="button" className={styles.linkBtn} onClick={() => setSelectedStudentIds([])} disabled={selectedStudentIds.length === 0}>
              Clear
            </button>
          </div>

          <ul className={styles.pickList}>
            {filteredStudents.length === 0 && <li className={styles.muted}>No students found.</li>}
            {filteredStudents.map((student) => (
              <li key={student.id}>
                <label className={styles.pickRow} data-checked={selectedStudentIds.includes(student.id)}>
                  <input
                    type="checkbox"
                    checked={selectedStudentIds.includes(student.id)}
                    onChange={() => setSelectedStudentIds(toggleItem(selectedStudentIds, student.id))}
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
            <input type="text" value={assignNotes} onChange={(e) => setAssignNotes(e.target.value)} className={styles.input} />
          </Field>
        </Drawer>
      )}

      {notice && (
        <div className={styles.toast} role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}
    </section>
  );
}