"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CalendarClock,
  Check,
  Clock,
  Coffee,
  Eye,
  EyeOff,
  FileText,
  Flower2,
  Globe2,
  Leaf,
  Loader2,
  Lock,
  Mail,
  Minus,
  Pencil,
  Phone,
  Plus,
  Quote,
  Sprout,
  Timer,
  User,
  UserPlus,
  X,
  type LucideIcon,
} from "lucide-react";
import CountryTimezoneSelector from "@/components/timezone/CountryTimezoneSelector";
import {
  INITIAL_COACH_FORM,
  WEEK_DAYS,
  buildCoachPayload,
  coachToForm,
  formatMinutes,
  parseMinutes,
  sendJson,
  toggleItem,
  type CoachForm,
  type CoachRow,
  type CourseOption,
} from "./LifeCoach/coach-shared";
import CountryCallingCodeSelect from "@/components/common/CountryCallingCodeSelect";
import { normalizePhoneNumber } from "@/lib/phone";
import { compressImage } from "@/components/admin/compressImages";
import styles from "./LifeCoachCreation.module.css";

const STEPS: Array<{ label: string; hint: string; icon: LucideIcon }> = [
  { label: "Account", hint: "Login and contact details", icon: User },
  { label: "Profile", hint: "Story and expertise", icon: Sprout },
  { label: "Schedule", hint: "Hours, sessions and courses", icon: CalendarClock },
];

const SPECIALIZATION_IDEAS = [
  "Meditation",
  "Mindfulness",
  "Breathwork",
  "Yoga",
  "Stress relief",
  "Sleep",
  "Emotional balance",
  "Sound healing",
];
const SESSION_LENGTHS = [30, 45, 60, 90];
const WEEKDAYS = [1, 2, 3, 4, 5];
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

/** Returns a message when the step is not ready to continue, otherwise null. */
function validateStep(step: number, form: CoachForm): string | null {
  if (step === 0 && (!form.countryCode || !form.timezone)) return "Please select a country and time zone.";
  if (step !== 2) return null;

  const start = parseMinutes(form.startLocal);
  const end = parseMinutes(form.endLocal);
  if (form.days.length === 0) return "Pick at least one working day.";
  if (start === null || end === null || end <= start) return "Working hours must end after they start.";
  if (end - start < form.sessionMinutes) return "Working hours are shorter than a single session.";

  if (Boolean(form.breakStartLocal) !== Boolean(form.breakEndLocal)) {
    return "Set both break times, or leave both empty.";
  }
  const breakStart = form.breakStartLocal ? parseMinutes(form.breakStartLocal) : null;
  const breakEnd = form.breakEndLocal ? parseMinutes(form.breakEndLocal) : null;
  if (breakStart !== null && breakEnd !== null && (breakEnd <= breakStart || breakStart < start || breakEnd > end)) {
    return "The break must sit inside working hours.";
  }
  return null;
}

/* ------------------------------ Small parts ------------------------------ */

/** Decorative header backdrop: sun, drifting cloud, hills, a pine and a bird. */
function HeaderScene() {
  return (
    <svg className={styles.scene} viewBox="0 0 400 120" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
      <g transform="translate(318 40)">
        <circle className={styles.sunHalo} r="32" />
        <circle className={styles.sun} r="13" />
      </g>
      <g className={styles.cloud}>
        <g transform="translate(220 30)">
          <ellipse className={styles.cloudBody} rx="26" ry="7" />
          <ellipse className={styles.cloudBody} cx="-8" cy="-6" rx="12" ry="9" />
          <ellipse className={styles.cloudBody} cx="10" cy="-4" rx="10" ry="8" />
        </g>
      </g>
      <path className={styles.hillFar} d="M0 92 Q70 56 150 84 T300 74 T400 82 V120 H0Z" />
      <path className={styles.hillNear} d="M0 108 Q90 84 190 104 T400 98 V120 H0Z" />
      <g transform="translate(352 104)">
        <g className={styles.sway}>
          <rect className={styles.trunk} x="-2" y="-10" width="4" height="10" />
          <path className={styles.pineDark} d="M-12 -8 L0 -32 L12 -8Z" />
          <path className={styles.pine} d="M-9 -22 L0 -46 L9 -22Z" />
        </g>
      </g>
      <g transform="translate(150 34)">
        <g className={styles.bird}>
          <path className={styles.wings} d="M-7 0 Q-3 -6 0 0 Q3 -6 7 0" />
        </g>
      </g>
    </svg>
  );
}

interface FieldProps {
  label: string;
  icon?: LucideIcon;
  hint?: React.ReactNode;
  children: React.ReactNode;
}

function Field({ label, icon: Icon, hint, children }: FieldProps) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      <span className={styles.control} data-icon={Boolean(Icon)}>
        {Icon && <Icon size={16} className={styles.controlIcon} aria-hidden="true" />}
        {children}
      </span>
      {hint && <small className={styles.hint}>{hint}</small>}
    </label>
  );
}

function SectionTitle({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <h4 className={styles.cardTitle}>
      <Icon size={16} aria-hidden="true" />
      {children}
    </h4>
  );
}

function Counter({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className={styles.counter} role="group" aria-label={label}>
      <button type="button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus size={16} aria-hidden="true" />
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

/* --------------------------------- Drawer --------------------------------- */

interface CoachFormDrawerProps {
  /** Pass a coach to edit it, omit to create a new one. */
  coach?: CoachRow | null;
  courses: CourseOption[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function CoachFormDrawer({ coach, courses, onClose, onSaved }: CoachFormDrawerProps) {
  const isEdit = Boolean(coach);
  const titleId = useId();
  const [form, setForm] = useState<CoachForm>(() => (coach ? coachToForm(coach) : INITIAL_COACH_FORM));
  const [phoneCountry, setPhoneCountry] = useState(coach?.user.countryCode || "US");
  const [avatarUrl, setAvatarUrl] = useState(
    coach?.profileImage || (coach as { avatarUrl?: string | null } | undefined)?.avatarUrl || ""
  );
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);

  const isLastStep = step === STEPS.length - 1;
  const setField = <K extends keyof CoachForm>(key: K, value: CoachForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const requestClose = useCallback(() => {
    if (!submitting) onClose();
  }, [submitting, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [requestClose]);

  useEffect(() => {
    document.body.classList.add(styles.noScroll);
    return () => document.body.classList.remove(styles.noScroll);
  }, []);

  // Move focus to the first field of each step (desktop only, so phones do not pop the keyboard).
  useEffect(() => {
    if (!window.matchMedia("(hover: hover)").matches) return;
    stepRef.current?.querySelector<HTMLElement>("input, textarea, select")?.focus({ preventScroll: true });
  }, [step]);

  const fail = (message: string) => {
    setError(message);
    bodyRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goNext = () => {
    const fields = Array.from(stepRef.current?.querySelectorAll<HTMLInputElement>("input, textarea, select") ?? []);
    if (!fields.every((field) => field.reportValidity())) return;
    const problem = validateStep(step, form);
    if (problem) return fail(problem);
    setError(null);
    setStep((current) => current + 1);
    bodyRef.current?.scrollTo({ top: 0 });
  };

  const goBack = () => {
    setError(null);
    setStep((current) => current - 1);
    bodyRef.current?.scrollTo({ top: 0 });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!isLastStep) {
      goNext();
      return;
    }
    const problem = validateStep(step, form);
    if (problem) return fail(problem);
    const phone = normalizePhoneNumber(form.phone, phoneCountry);
    if (!phone) return fail("Enter a valid phone number for the selected country.");

    setError(null);
    setSubmitting(true);
    const { ok, data } = await sendJson(
      coach ? `/api/admin/coaches/${coach.id}` : "/api/admin/coaches",
      coach ? "PATCH" : "POST",
      { ...buildCoachPayload(form, isEdit), phone, profileImage: avatarUrl || null }
    );

    if (!ok) {
      setSubmitting(false);
      fail(data.error || `Failed to ${isEdit ? "update" : "create"} life coach.`);
      return;
    }
    onSaved(isEdit ? `${form.name} was updated.` : `${form.name} was added as a life coach.`);
  };

  const selectedIdeas = useMemo(() => splitList(form.specializations).map((item) => item.toLowerCase()), [form.specializations]);

  const toggleIdea = (idea: string) => {
    const items = splitList(form.specializations);
    const next = selectedIdeas.includes(idea.toLowerCase())
      ? items.filter((item) => item.toLowerCase() !== idea.toLowerCase())
      : [...items, idea];
    setField("specializations", next.join(", "));
  };

  const scheduleSummary = useMemo(() => {
    const start = parseMinutes(form.startLocal);
    const end = parseMinutes(form.endLocal);
    const days = WEEK_DAYS.filter((day) => form.days.includes(day.value))
      .map((day) => day.short)
      .join(", ");
    if (!days || start === null || end === null) return "Choose working days and hours to see a summary.";
    return `${days} from ${formatMinutes(start)} to ${formatMinutes(end)}, ${form.sessionMinutes}-minute sessions, up to ${form.maxSessionsPerDay} per day.`;
  }, [form.days, form.startLocal, form.endLocal, form.sessionMinutes, form.maxSessionsPerDay]);

  const submitLabel = !isLastStep ? "Next" : isEdit ? "Save changes" : "Create life coach";
  const SubmitIcon = !isLastStep ? ArrowRight : isEdit ? Pencil : UserPlus;

  return (
    <div className={styles.root}>
      <div className={styles.backdrop} onClick={requestClose} />

      <aside className={styles.drawer} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-busy={submitting}>
        <form className={styles.form} onSubmit={handleSubmit}>
          <header className={styles.header}>
            <HeaderScene />
            <div className={styles.headerText}>
              <span className={styles.badge}>
                <Flower2 size={14} aria-hidden="true" />
                {isEdit ? "Editing mentor" : "New mentor"}
              </span>
              <h3 id={titleId} className={styles.title}>
                {isEdit ? "Edit Life Coach" : "Add Life Coach"}
              </h3>
              <p className={styles.subtitle}>
                Step {step + 1} of {STEPS.length}: {STEPS[step].hint}
              </p>
            </div>
            <button type="button" className={styles.closeBtn} onClick={requestClose} aria-label="Close panel">
              <X size={18} aria-hidden="true" />
            </button>
          </header>

          <ol className={styles.stepper} aria-label="Coach setup progress">
            {STEPS.map(({ label, hint, icon: Icon }, index) => {
              const state = index < step ? "done" : index === step ? "current" : "todo";
              return (
                <li key={label} className={styles.stepItem} data-state={state}>
                  <button
                    type="button"
                    className={styles.stepButton}
                    disabled={index > step}
                    aria-current={index === step ? "step" : undefined}
                    onClick={() => {
                      if (index < step) {
                        setError(null);
                        setStep(index);
                        bodyRef.current?.scrollTo({ top: 0 });
                      }
                    }}
                  >
                    <span className={styles.stepBadge}>
                      {state === "done" ? <Check size={16} aria-hidden="true" /> : <Icon size={16} aria-hidden="true" />}
                    </span>
                    <span className={styles.stepCopy}>
                      <span className={styles.stepLabel}>{label}</span>
                      <span className={styles.stepHint}>{hint}</span>
                    </span>
                    <span className={styles.stepNumber} aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div ref={bodyRef} className={styles.body}>
            {error && (
              <div className={styles.error} role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{error}</span>
                <button type="button" onClick={() => setError(null)} aria-label="Dismiss message">
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            )}

            <div key={step} ref={stepRef} className={styles.stepFields}>
              {step === 0 && (
                <>
                  <div className={styles.card}>
                    <SectionTitle icon={User}>Sign-in details</SectionTitle>
                    <div className={styles.twoCol}>
                      <Field label="Full name" icon={User}>
                        <input
                          type="text"
                          autoComplete="off"
                          value={form.name}
                          onChange={(e) => setField("name", e.target.value)}
                          required
                          className={styles.input}
                        />
                      </Field>
                      <Field label="Email address" icon={Mail}>
                        <input
                          type="email"
                          autoComplete="off"
                          value={form.email}
                          onChange={(e) => setField("email", e.target.value)}
                          required
                          className={styles.input}
                        />
                      </Field>
                      <Field label="Profile photo (optional)">
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                          {avatarUrl ? (
                            <img
                              src={avatarUrl}
                              alt="Coach avatar"
                              style={{ width: 56, height: 56, borderRadius: "999px", objectFit: "cover", border: "1px solid var(--border)" }}
                            />
                          ) : (
                            <div
                              style={{
                                width: 56,
                                height: 56,
                                borderRadius: "999px",
                                background: "var(--primary-soft)",
                                color: "var(--primary)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontWeight: 700,
                              }}
                            >
                              {form.name ? form.name.slice(0, 2).toUpperCase() : "LC"}
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              try {
                                const compressed = await compressImage(file, 1200, 5 * 1024 * 1024);
                                const fd = new FormData();
                                fd.append("file", compressed);
                                const res = await fetch("/api/admin/coaches/profile-image", { method: "POST", body: fd });
                                const data = await res.json().catch(() => null);
                                if (!res.ok) throw new Error(data?.error || "Could not upload the coach photo.");
                                if (!data?.imageUrl) throw new Error("Photo uploaded, but no image URL was returned.");
                                setAvatarUrl(data.imageUrl);
                              } catch (uploadError) {
                                fail(uploadError instanceof Error ? uploadError.message : "Could not upload the coach photo.");
                              }
                            }}
                          />
                          {avatarUrl && (
                            <button
                              type="button"
                              className="btnSecondary"
                              onClick={() => setAvatarUrl("")}
                            >
                              Remove Photo
                            </button>
                          )}
                        </div>
                      </Field>
                      <Field label="Phone number" icon={Phone}>
                        <div style={{ display: "flex", gap: "0.5rem" }}>
                          <CountryCallingCodeSelect
                            value={phoneCountry}
                            onChange={setPhoneCountry}
                            label="Phone country"
                            style={{ width: "160px", flexShrink: 0 }}
                          />
                          <input
                            type="tel"
                            autoComplete="off"
                            value={form.phone}
                            onChange={(e) => setField("phone", e.target.value)}
                            required
                            className={styles.input}
                          />
                        </div>
                      </Field>
                      {!isEdit && (
                        <Field label="Initial login password" icon={Lock} hint="Share it securely with the coach.">
                          <input
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            value={form.password}
                            onChange={(e) => setField("password", e.target.value)}
                            required
                            className={`${styles.input} ${styles.inputAction}`}
                          />
                          <button
                            type="button"
                            className={styles.inlineBtn}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            aria-pressed={showPassword}
                            onClick={() => setShowPassword((current) => !current)}
                          >
                            {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                          </button>
                        </Field>
                      )}
                    </div>
                  </div>

                  <div className={styles.card}>
                    <SectionTitle icon={Globe2}>Where is the coach based?</SectionTitle>
                    <CountryTimezoneSelector
                      countryCode={form.countryCode}
                      timezone={form.timezone}
                      required
                      onChange={(country, zone) => setForm((current) => ({ ...current, countryCode: country, timezone: zone }))}
                    />
                    <small className={styles.hint}>Session times are shown in this time zone.</small>
                  </div>
                </>
              )}

              {step === 1 && (
                <>
                  <div className={styles.card}>
                    <SectionTitle icon={Briefcase}>Role</SectionTitle>
                    <div className={styles.twoCol}>
                      <Field label="Designation" icon={Briefcase}>
                        <input
                          type="text"
                          placeholder="e.g. Senior Mindfulness Coach"
                          value={form.designation}
                          onChange={(e) => setField("designation", e.target.value)}
                          required
                          className={styles.input}
                        />
                      </Field>
                      <Field label="Years of experience" icon={Award}>
                        <input
                          type="number"
                          min={0}
                          value={form.experienceYears}
                          onChange={(e) => setField("experienceYears", Number(e.target.value))}
                          className={styles.input}
                        />
                      </Field>
                    </div>
                  </div>

                  <div className={styles.card}>
                    <SectionTitle icon={Leaf}>Specializations</SectionTitle>
                    <Field label="Comma-separated list" icon={Leaf}>
                      <input
                        type="text"
                        value={form.specializations}
                        onChange={(e) => setField("specializations", e.target.value)}
                        className={styles.input}
                      />
                    </Field>
                    <div className={styles.chipRow} role="group" aria-label="Suggested specializations">
                      {SPECIALIZATION_IDEAS.map((idea) => {
                        const active = selectedIdeas.includes(idea.toLowerCase());
                        return (
                          <button
                            key={idea}
                            type="button"
                            className={styles.chip}
                            data-active={active}
                            aria-pressed={active}
                            onClick={() => toggleIdea(idea)}
                          >
                            {active ? <Check size={13} aria-hidden="true" /> : <Plus size={13} aria-hidden="true" />}
                            {idea}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className={styles.card}>
                    <SectionTitle icon={Quote}>About the coach</SectionTitle>
                    <Field label="Short introduction" icon={Quote} hint="One line shown on the coach card.">
                      <input
                        type="text"
                        value={form.shortBio}
                        onChange={(e) => setField("shortBio", e.target.value)}
                        required
                        className={styles.input}
                      />
                    </Field>
                    <Field label="Detailed biography" hint={`${form.biography.length} characters`}>
                      <textarea
                        value={form.biography}
                        onChange={(e) => setField("biography", e.target.value)}
                        required
                        rows={5}
                        className={styles.input}
                      />
                    </Field>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div className={styles.card}>
                    <div className={styles.cardHead}>
                      <SectionTitle icon={CalendarClock}>Working days</SectionTitle>
                      <div className={styles.presets}>
                        <button type="button" className={styles.linkBtn} onClick={() => setField("days", WEEKDAYS)}>
                          Weekdays
                        </button>
                        <button type="button" className={styles.linkBtn} onClick={() => setField("days", EVERY_DAY)}>
                          Every day
                        </button>
                        <button type="button" className={styles.linkBtn} onClick={() => setField("days", [])} disabled={form.days.length === 0}>
                          Clear
                        </button>
                      </div>
                    </div>
                    <div className={styles.dayRow} role="group" aria-label="Working days (coach local time)">
                      {WEEK_DAYS.map((day) => (
                        <label key={day.value} className={styles.day} title={day.label}>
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
                  </div>

                  <div className={styles.card}>
                    <SectionTitle icon={Clock}>Hours (coach local time)</SectionTitle>
                    <div className={styles.twoCol}>
                      <Field label="Start" icon={Clock}>
                        <input type="time" value={form.startLocal} onChange={(e) => setField("startLocal", e.target.value)} className={styles.input} required />
                      </Field>
                      <Field label="End" icon={Clock}>
                        <input type="time" value={form.endLocal} onChange={(e) => setField("endLocal", e.target.value)} className={styles.input} required />
                      </Field>
                      <Field label="Break starts" icon={Coffee}>
                        <input type="time" value={form.breakStartLocal} onChange={(e) => setField("breakStartLocal", e.target.value)} className={styles.input} />
                      </Field>
                      <Field label="Break ends" icon={Coffee}>
                        <input type="time" value={form.breakEndLocal} onChange={(e) => setField("breakEndLocal", e.target.value)} className={styles.input} />
                      </Field>
                    </div>
                  </div>

                  <div className={styles.card}>
                    <SectionTitle icon={Timer}>Sessions</SectionTitle>
                    <div className={styles.twoCol}>
                      <div className={styles.stack}>
                        <Field label="Session length (minutes)" icon={Timer}>
                          <input
                            type="number"
                            min={15}
                            max={240}
                            step={15}
                            value={form.sessionMinutes}
                            onChange={(e) => setField("sessionMinutes", Number(e.target.value))}
                            className={styles.input}
                          />
                        </Field>
                        <div className={styles.chipRow} role="group" aria-label="Common session lengths">
                          {SESSION_LENGTHS.map((minutes) => (
                            <button
                              key={minutes}
                              type="button"
                              className={styles.chip}
                              data-active={form.sessionMinutes === minutes}
                              aria-pressed={form.sessionMinutes === minutes}
                              onClick={() => setField("sessionMinutes", minutes)}
                            >
                              {minutes} min
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className={styles.stack}>
                        <span className={styles.label}>Max sessions per day</span>
                        <Counter
                          label="max sessions per day"
                          value={form.maxSessionsPerDay}
                          min={1}
                          max={24}
                          onChange={(value) => setField("maxSessionsPerDay", value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className={styles.card}>
                    <SectionTitle icon={BookOpen}>Courses this coach can mentor</SectionTitle>
                    {courses.length === 0 && <p className={styles.hint}>No courses available yet.</p>}
                    <div className={styles.chipRow} role="group" aria-label="Courses">
                      {courses.map((course) => {
                        const active = form.courseIds.includes(course.id);
                        return (
                          <button
                            key={course.id}
                            type="button"
                            className={styles.chip}
                            data-active={active}
                            aria-pressed={active}
                            onClick={() => setField("courseIds", toggleItem(form.courseIds, course.id))}
                          >
                            {active && <Check size={13} aria-hidden="true" />}
                            {course.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <p className={styles.summary}>
                    <CalendarClock size={16} aria-hidden="true" />
                    <span>{scheduleSummary}</span>
                  </p>
                </>
              )}
            </div>
          </div>

          <footer className={styles.footer}>
            <button type="button" className={styles.ghostBtn} onClick={step === 0 ? requestClose : goBack} disabled={submitting}>
              {step === 0 ? <X size={16} aria-hidden="true" /> : <ArrowLeft size={16} aria-hidden="true" />}
              <span>{step === 0 ? "Cancel" : "Back"}</span>
            </button>
            <button type="submit" className={styles.primaryBtn} disabled={submitting}>
              {submitting ? <Loader2 size={16} className={styles.spin} aria-hidden="true" /> : <SubmitIcon size={16} aria-hidden="true" />}
              <span>{submitting ? (isEdit ? "Saving..." : "Creating...") : submitLabel}</span>
            </button>
          </footer>

          {submitting && (
            <div className={styles.busy} role="status" aria-live="assertive">
              <div className={styles.busyArt} aria-hidden="true">
                <span className={styles.busyRing} />
                <span className={`${styles.busyRing} ${styles.busyRingTwo}`} />
                <span className={`${styles.busyRing} ${styles.busyRingThree}`} />
                <Flower2 size={36} className={styles.busyIcon} />
              </div>
              <strong>{isEdit ? "Saving changes..." : "Creating life coach..."}</strong>
              <p>{isEdit ? "Updating the profile and schedule." : "Setting up the account, profile and schedule."}</p>
            </div>
          )}
        </form>
      </aside>
    </div>
  );
}

export default CoachFormDrawer;