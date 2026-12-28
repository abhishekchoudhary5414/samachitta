"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Circle,
  Clock,
  Eye,
  EyeOff,
  Globe,
  Home,
  Loader2,
  ListChecks,
  Lock,
  Mail,
  Pencil,
  Phone,
  Sprout,
  User,
  type LucideIcon,
} from "lucide-react";
import CountryTimezoneSelector from "@/components/timezone/CountryTimezoneSelector";
import { LakeScene, SkyScene } from "./NatureScenes";
import CountryCallingCodeSelect from "@/components/common/CountryCallingCodeSelect";
import { isValidPhoneNumber, normalizePhoneNumber } from "@/lib/phone";
import styles from "./Register.module.css";

type FieldName = "name" | "email" | "phone" | "dob" | "gender" | "password" | "confirm";
type Values = Record<FieldName, string>;

const STEPS: { id: string; label: string; Icon: LucideIcon; title: string; text: string }[] = [
  { id: "account", label: "Account", Icon: User, title: "Let's get to know you", text: "Tell us who's joining the journey." },
  { id: "profile", label: "Profile", Icon: Calendar, title: "A little about you", text: "This helps us personalise your practice." },
  { id: "security", label: "Security", Icon: Lock, title: "Secure your account", text: "Choose a strong password you'll remember." },
  { id: "schedule", label: "Location", Icon: Globe, title: "Set your country and time zone", text: "We use your local time zone for sessions and reminders." },
];

const STEP_FIELDS: FieldName[][] = [["name", "email", "phone"], ["dob", "gender"], ["password", "confirm"], []];

const GENDERS = ["Female", "Male", "Non-binary", "Prefer not to say"];

const PERKS: { Icon: LucideIcon; text: string }[] = [
  { Icon: Sprout, text: "Guided meditation and manifestation practice" },
  { Icon: Clock, text: "Sessions and reminders in your own time zone" },
  { Icon: ListChecks, text: "Four short steps, about two minutes" },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TODAY = new Date().toISOString().slice(0, 10);

/* One list of password rules drives the checklist, the meter, and validation. The server should enforce the same rules. */
const RULES = [
  { id: "length", label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { id: "upper", label: "One uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { id: "lower", label: "One lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { id: "number", label: "One number", test: (p: string) => /\d/.test(p) },
  { id: "symbol", label: "One special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

const STRENGTH = ["", "Weak", "Weak", "Fair", "Good", "Strong"];
const isStrongPassword = (p: string) => RULES.every((r) => r.test(p));

const validate = (v: Values, phoneCountry: string): Record<FieldName, string> => ({
  name: v.name.trim().length < 2 ? "Please enter your full name." : "",
  email: EMAIL_RE.test(v.email.trim()) ? "" : "Please enter a valid email address.",
  phone: isValidPhoneNumber(v.phone, phoneCountry) ? "" : "Please enter a valid phone number for the selected country code.",
  dob: !v.dob ? "Please select your date of birth." : v.dob > TODAY || v.dob < "1900-01-01" ? "Please enter a valid date of birth." : "",
  gender: !v.gender ? "Please select your gender." : "",
  password: isStrongPassword(v.password) ? "" : "Please meet every password requirement.",
  confirm: !v.confirm ? "Please confirm your password." : v.confirm !== v.password ? "Passwords do not match." : "",
});

/* ---------- Form pieces ---------- */

interface FieldProps {
  id: string;
  label: string;
  Icon: LucideIcon;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error?: string;
  valid?: boolean;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  inputMode?: "email" | "text" | "tel";
  max?: string;
  toggle?: boolean;
  describedBy?: string;
  prefix?: ReactNode;
}

function Field({ id, label, Icon, value, onChange, onBlur, error, valid, type = "text", autoComplete, placeholder, inputMode, max, toggle, describedBy, prefix }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;
  const described = [describedBy, error ? errorId : undefined].filter(Boolean).join(" ") || undefined;

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={prefix ? styles.withPrefix : undefined}>
        {prefix}
        <div className={styles.control}>
          <Icon size={18} className={styles.icon} aria-hidden="true" />
          <input
            id={id}
            type={toggle ? (visible ? "text" : "password") : type}
            inputMode={inputMode}
            autoComplete={autoComplete}
            placeholder={placeholder}
            max={max}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
            required
            aria-invalid={error ? true : undefined}
            aria-describedby={described}
          />
          {toggle && (
            <button
              type="button"
              className={styles.toggle}
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
              aria-pressed={visible}
            >
              {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          )}
          {valid && !toggle && <Check size={18} className={styles.ok} aria-hidden="true" />}
        </div>
      </div>
      {error && (
        <p id={errorId} className={styles.fieldError} role="alert">
          <AlertCircle size={14} aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

interface GenderPickerProps {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error?: string;
}

function GenderPicker({ value, onChange, onBlur, error }: GenderPickerProps) {
  return (
    <fieldset className={styles.choiceSet} aria-describedby={error ? "gender-error" : undefined}>
      <legend className={styles.legend}>Gender</legend>
      <div className={styles.choices}>
        {GENDERS.map((g) => (
          <label key={g} className={styles.choice} data-checked={value === g}>
            <input type="radio" name="gender" value={g} checked={value === g} onChange={() => onChange(g)} onBlur={onBlur} required />
            <span className={styles.choiceMark} aria-hidden="true">
              {value === g ? <Check size={14} /> : <Circle size={14} />}
            </span>
            {g}
          </label>
        ))}
      </div>
      {error && (
        <p id="gender-error" className={styles.fieldError} role="alert">
          <AlertCircle size={14} aria-hidden="true" />
          {error}
        </p>
      )}
    </fieldset>
  );
}

function PasswordChecklist({ id, password }: { id: string; password: string }) {
  const checks = RULES.map((rule) => ({ ...rule, met: rule.test(password) }));
  const score = checks.filter((c) => c.met).length;
  const level = score === 0 ? 0 : Math.min(4, Math.max(score - 1, 1));

  return (
    <div id={id} className={styles.rulesBox}>
      <div className={styles.meterRow}>
        <div className={styles.meter} data-level={level} aria-hidden="true">
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className={styles.meterBar} data-on={n <= level} />
          ))}
        </div>
        <span className={styles.meterLabel} aria-live="polite">
          {score > 0 ? `Strength: ${STRENGTH[score]}` : "Strength"}
        </span>
      </div>
      <ul className={styles.rules}>
        {checks.map(({ id: ruleId, label, met }) => (
          <li key={ruleId} className={styles.rule} data-met={met}>
            {met ? <Check size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
            <span className={styles.srOnly}>{met ? "Met: " : "Not met: "}</span>
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Page ---------- */

export default function RegisterPage() {
  const [values, setValues] = useState<Values>({ name: "", email: "", phone: "", dob: "", gender: "", password: "", confirm: "" });
  const [phoneCountry, setPhoneCountry] = useState("US");
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [countryCode, setCountryCode] = useState("");
  const [timezone, setTimezone] = useState("");
  const [step, setStep] = useState(0);
  const [unlocked, setUnlocked] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cardRef = useRef<HTMLElement | null>(null);
  const mounted = useRef(false);

  const errors = validate(values, phoneCountry);
  const last = STEPS.length - 1;
  const fieldError = (f: FieldName) => (touched[f] ? errors[f] : "");
  const fieldValid = (f: FieldName) => Boolean(touched[f] && values[f] && !errors[f]);
  const stepHasError = (i: number) => STEP_FIELDS[i].some((f) => errors[f]);
  const passwordsMatch = values.confirm.length > 0 && values.confirm === values.password;

  const setField = (f: FieldName) => (v: string) => setValues((prev) => ({ ...prev, [f]: v }));
  const blur = (f: FieldName) => () => setTouched((t) => ({ ...t, [f]: true }));
  const markTouched = (fields: FieldName[]) =>
    setTouched((t) => ({ ...t, ...Object.fromEntries(fields.map((f) => [f, true])) }));

  /* On a step change: bring the card back into view if it scrolled off, then focus the first field (skipped on first render) */
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const card = cardRef.current;
    if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: "start" });
    document.querySelector<HTMLElement>(`#panel-${step} input`)?.focus({ preventScroll: true });
  }, [step]);

  const goTo = (i: number) => {
    setError("");
    setStep(i);
  };

  const goNext = () => {
    const fields = STEP_FIELDS[step];
    markTouched(fields);
    const firstBad = fields.find((f) => errors[f]);
    if (firstBad) {
      document.getElementById(firstBad)?.focus();
      return;
    }
    const next = Math.min(step + 1, last);
    setUnlocked((u) => Math.max(u, next));
    goTo(next);
  };

  const handleTabKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    let next = step;
    if (e.key === "ArrowRight") next = Math.min(step + 1, unlocked);
    else if (e.key === "ArrowLeft") next = Math.max(step - 1, 0);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = unlocked;
    else return;
    e.preventDefault();
    goTo(next);
    tabRefs.current[next]?.focus();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (step < last) {
      goNext();
      return;
    }

    const badStep = STEP_FIELDS.findIndex((fields) => fields.some((f) => errors[f]));
    if (badStep !== -1) {
      markTouched(STEP_FIELDS[badStep]);
      goTo(badStep);
      return;
    }

    if (!countryCode || !timezone) {
      setError("Select your country and time zone to create your account.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          phone: normalizePhoneNumber(values.phone, phoneCountry) || "",
          dob: values.dob,
          gender: values.gender,
          password: values.password,
          countryCode,
          timezone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create your account. Please try again.");
        setLoading(false);
        return;
      }

      const redirect = new URLSearchParams(window.location.search).get("redirect");
      const safeRedirect = redirect && redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/dashboard";
      router.push(safeRedirect);
      router.refresh();
    } catch {
      setError("We couldn't create your account. Check your connection and try again.");
      setLoading(false);
    }
  };

  const review: { label: string; value: string }[] = [
    { label: "Name", value: values.name.trim() },
    { label: "Email", value: values.email.trim() },
    { label: "Phone", value: normalizePhoneNumber(values.phone, phoneCountry) || values.phone.trim() },
  ];

  return (
    <div className={styles.page}>
      <SkyScene />

      <header className={styles.topbar}>
        <Link href="/" className={styles.brand}>
          <img src="/logo/logo.svg" alt="" className={styles.logo} />
          SamaChitta
        </Link>
        <Link href="/" className={styles.siteLink}>
          <Home size={16} aria-hidden="true" />
          <span className={styles.siteLinkText}>Back to website</span>
        </Link>
      </header>

      <main className={styles.main}>
        <aside className={styles.welcome}>
          <h2 className={styles.welcomeTitle}>Begin your journey inward</h2>
          <p className={styles.welcomeText}>Create your account to start your meditation and manifestation practice.</p>
          <ul className={styles.perks}>
            {PERKS.map(({ Icon, text }) => (
              <li key={text} className={styles.perk}>
                <span className={styles.perkIcon}>
                  <Icon size={18} aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </aside>

        <section ref={cardRef} className={styles.card} aria-labelledby="register-title">
          <span className={styles.ornament} aria-hidden="true">
            <Sprout size={24} />
          </span>
          <h1 id="register-title" className={styles.title}>
            Create your account
          </h1>
          <p className={styles.subtitle}>Start your meditation and manifestation journey in four quick steps.</p>

          <form onSubmit={handleSubmit} className={styles.form} noValidate>
            <div className={styles.tabs} role="tablist" aria-label="Registration steps" data-step={step} onKeyDown={handleTabKeys}>
              <span className={styles.indicator} aria-hidden="true" />
              {STEPS.map(({ id, label, Icon }, i) => {
                const done = i < unlocked && i !== step && !stepHasError(i);
                return (
                  <button
                    key={id}
                    ref={(el) => {
                      tabRefs.current[i] = el;
                    }}
                    id={`tab-${id}`}
                    type="button"
                    role="tab"
                    className={styles.tab}
                    data-done={done}
                    aria-selected={i === step}
                    aria-controls={`panel-${i}`}
                    tabIndex={i === step ? 0 : -1}
                    disabled={i > unlocked}
                    onClick={() => goTo(i)}
                  >
                    {done ? <Check size={16} aria-hidden="true" /> : <Icon size={16} aria-hidden="true" />}
                    <span className={styles.tabLabel}>{label}</span>
                  </button>
                );
              })}
            </div>

            {STEPS.map(({ id, title, text }, i) => (
              <div key={id} id={`panel-${i}`} role="tabpanel" aria-labelledby={`tab-${id}`} className={styles.panel} hidden={i !== step}>
                <p className={styles.stepCount}>
                  Step {i + 1} of {STEPS.length}
                </p>
                <h2 className={styles.panelTitle}>{title}</h2>
                <p className={styles.panelText}>{text}</p>

                {i === 0 && (
                  <div className={styles.fields}>
                    <Field id="name" label="Full name" Icon={User} value={values.name} onChange={setField("name")} onBlur={blur("name")} error={fieldError("name")} valid={fieldValid("name")} autoComplete="name" placeholder="Your full name" />
                    <Field id="email" label="Email address" Icon={Mail} type="email" inputMode="email" value={values.email} onChange={setField("email")} onBlur={blur("email")} error={fieldError("email")} valid={fieldValid("email")} autoComplete="email" placeholder="you@example.com" />
                    <Field
                      id="phone"
                      label="Phone number"
                      Icon={Phone}
                      type="tel"
                      inputMode="tel"
                      value={values.phone}
                      onChange={setField("phone")}
                      onBlur={blur("phone")}
                      error={fieldError("phone")}
                      valid={fieldValid("phone")}
                      autoComplete="tel-national"
                      placeholder="Phone number"
                      prefix={
                        <CountryCallingCodeSelect
                          value={phoneCountry}
                          onChange={setPhoneCountry}
                          className={styles.dialPicker}
                        />
                      }
                    />
                  </div>
                )}

                {i === 1 && (
                  <div className={styles.fields}>
                    <Field id="dob" label="Date of birth" Icon={Calendar} type="date" max={TODAY} value={values.dob} onChange={setField("dob")} onBlur={blur("dob")} error={fieldError("dob")} autoComplete="bday" />
                    <GenderPicker value={values.gender} onChange={setField("gender")} onBlur={blur("gender")} error={fieldError("gender")} />
                  </div>
                )}

                {i === 2 && (
                  <div className={styles.fields}>
                    <Field id="password" label="Password" Icon={Lock} toggle value={values.password} onChange={setField("password")} onBlur={blur("password")} error={fieldError("password")} autoComplete="new-password" placeholder="Create a strong password" describedBy="password-rules" />
                    <PasswordChecklist id="password-rules" password={values.password} />
                    <Field id="confirm" label="Confirm password" Icon={Lock} toggle value={values.confirm} onChange={setField("confirm")} onBlur={blur("confirm")} error={fieldError("confirm")} autoComplete="new-password" placeholder="Re-enter your password" />
                    {passwordsMatch && (
                      <p className={styles.match} role="status">
                        <Check size={14} aria-hidden="true" />
                        Passwords match
                      </p>
                    )}
                  </div>
                )}

                {i === 3 && (
                  <div className={styles.zones}>
                    <CountryTimezoneSelector
                      countryCode={countryCode}
                      timezone={timezone}
                      required
                      onChange={(country, zone) => {
                        setCountryCode(country);
                        setTimezone(zone);
                        setError("");
                      }}
                    />
                    <dl className={styles.review}>
                      {review.map(({ label, value }) => (
                        <div key={label} className={styles.reviewRow}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                      <button type="button" className={styles.edit} onClick={() => goTo(0)}>
                        <Pencil size={14} aria-hidden="true" />
                        Edit details
                      </button>
                    </dl>
                  </div>
                )}
              </div>
            ))}

            {error && (
              <p role="alert" className={styles.error}>
                <AlertCircle size={18} aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}

            <div className={styles.actions}>
              {step > 0 && (
                <button type="button" className={styles.back} onClick={() => goTo(step - 1)}>
                  <ArrowLeft size={18} aria-hidden="true" />
                  Back
                </button>
              )}
              <button type="submit" className={styles.next} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 size={18} className={styles.spin} aria-hidden="true" />
                    Creating your account…
                  </>
                ) : (
                  <>
                    {step < last ? "Continue" : "Create my account"}
                    <ArrowRight size={18} aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>

          <p className={styles.signin}>
            Already have an account? <Link href="/login">Sign in</Link>
          </p>
          <p className={styles.legalNotice}>
            By creating an account, you agree to our{" "}
            <Link href="/terms">Terms &amp; Conditions</Link> and acknowledge our{" "}
            <Link href="/privacy-policy">Privacy Policy</Link>.
          </p>
          <p className={styles.explore}>
            <Link href="/">
              <Home size={14} aria-hidden="true" />
              Not ready yet? Explore the website
            </Link>
          </p>
        </section>
      </main>

      <LakeScene />
    </div>
  );
}