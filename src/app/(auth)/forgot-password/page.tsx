"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { OtpInput } from "./OtpInput";
import { PasswordChecklist, PasswordField, isStrongPassword } from "./PasswordField";
import styles from "./ForgotPassword.module.css";

type Step = "email" | "otp" | "password" | "done";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;
const EXPIRY_SECONDS = 15 * 60;

const STEPS: { id: Exclude<Step, "done">; label: string; Icon: LucideIcon }[] = [
  { id: "email", label: "Enter email", Icon: Mail },
  { id: "otp", label: "Verify code", Icon: ShieldCheck },
  { id: "password", label: "New password", Icon: KeyRound },
];

const SUBTITLES: Record<Step, (email: string) => string> = {
  email: () => "Enter the email linked to your account and we'll send you a 6-digit verification code.",
  otp: (email) => `Enter the 6-digit code we sent to ${email}.`,
  password: () => "Create a strong new password to keep your account secure.",
  done: () => "Your password has been updated. You're ready to sign in.",
};

const formatTime = (secs: number) =>
  `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;

async function postJson(url: string, body: object): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok ? { ok: true } : { ok: false, error: data.error };
  } catch {
    return { ok: false, error: "Network error. Please try again." };
  }
}

/* Decorative line-art mandala; strokes draw themselves in once (pathLength = 1) */
function Mandala() {
  return (
    <svg className={styles.mandalaSvg} viewBox="-200 -200 400 400" aria-hidden="true">
      <g className={styles.mandala}>
        {[70, 120, 170].map((r) => (
          <circle key={r} r={r} pathLength={1} className={`${styles.line} ${styles.draw}`} />
        ))}
        <circle r="190" className={styles.dashed} />
        {Array.from({ length: 12 }, (_, i) => i * 30).map((a) => (
          <path
            key={a}
            d="M0 -70C26 -104 26 -142 0 -170C-26 -142 -26 -104 0 -70Z"
            pathLength={1}
            className={`${styles.line} ${styles.draw}`}
            transform={`rotate(${a})`}
          />
        ))}
        <circle r="8" className={styles.core} />
      </g>
    </svg>
  );
}

interface SubmitButtonProps {
  loading: boolean;
  disabled?: boolean;
  label: string;
  loadingLabel: string;
  Icon?: LucideIcon;
}

function SubmitButton({ loading, disabled, label, loadingLabel, Icon = ArrowRight }: SubmitButtonProps) {
  return (
    <button type="submit" className={styles.button} disabled={loading || disabled}>
      {loading ? (
        <>
          <Loader2 size={18} className={styles.spinner} aria-hidden="true" />
          {loadingLabel}
        </>
      ) : (
        <>
          {label}
          <Icon size={18} aria-hidden="true" />
        </>
      )}
    </button>
  );
}

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);
  const [expirySeconds, setExpirySeconds] = useState(0);

  /* One interval while the code screen is open; both countdowns tick together */
  useEffect(() => {
    if (step !== "otp") return;
    const timer = setInterval(() => {
      setResendSeconds((s) => Math.max(s - 1, 0));
      setExpirySeconds((s) => Math.max(s - 1, 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  const submit = async (url: string, body: object, fallbackError: string, onSuccess: () => void) => {
    setLoading(true);
    setError("");
    setMessage("");
    const result = await postJson(url, body);
    setLoading(false);
    if (!result.ok) {
      setError(result.error || fallbackError);
      return;
    }
    onSuccess();
  };

  const sendOtp = (e?: FormEvent) => {
    e?.preventDefault();
    const resending = step === "otp";
    return submit("/api/auth/forgot-password", { email }, "Unable to send verification code.", () => {
      setOtp("");
      setMessage(resending ? "A new code is on its way." : "A 6-digit code has been sent to your email.");
      setResendSeconds(RESEND_SECONDS);
      setExpirySeconds(EXPIRY_SECONDS);
      setStep("otp");
    });
  };

  const verifyOtp = (e: FormEvent) => {
    e.preventDefault();
    return submit("/api/auth/verify-otp", { email, otp }, "Invalid or expired code.", () => {
      setMessage("Code verified. Now choose your new password.");
      setStep("password");
    });
  };

  const resetPassword = (e: FormEvent) => {
    e.preventDefault();
    if (!isStrongPassword(password) || password !== confirm) return;
    return submit("/api/auth/reset-password", { email, otp, password }, "Unable to update password.", () => {
      setMessage("Password updated successfully!");
      setStep("done");
    });
  };

  const passwordsMatch = confirm.length > 0 && password === confirm;
  const passwordsDiffer = confirm.length > 0 && password !== confirm;
  const stepIndex = STEPS.findIndex((s) => s.id === step);

  return (
    <div className={styles.page}>
      <aside className={styles.aside}>
        <Link href="/" className={styles.brand}>
          <img src="/logo/logo.svg" alt="Samachitta" style={{ width: "24px", height: "24px", objectFit: "contain" }} />
          Samachitta
        </Link>
        <Mandala />
        <div className={styles.asideCopy}>
          <p className={styles.asideTitle}>Take a breath. Your practice is waiting.</p>
          <p className={styles.asideText}>
            A few quick steps and you&apos;ll be back to meditation, mindfulness, and manifestation.
          </p>
        </div>
      </aside>

      <section className={styles.panel} aria-labelledby="reset-title">
        <div className={styles.card}>
          {step !== "done" && (
            <>
              <ol className={styles.rail} aria-label="Password reset progress">
                {STEPS.map(({ id, Icon }, i) => (
                  <li
                    key={id}
                    className={styles.railItem}
                    data-state={i < stepIndex ? "done" : i === stepIndex ? "current" : "todo"}
                    aria-current={i === stepIndex ? "step" : undefined}
                  >
                    <span className={styles.railDot}>
                      {i < stepIndex ? <Check size={16} aria-hidden="true" /> : <Icon size={16} aria-hidden="true" />}
                    </span>
                  </li>
                ))}
              </ol>
              <p className={styles.stepText}>
                Step {stepIndex + 1} of {STEPS.length}: {STEPS[stepIndex].label}
              </p>
            </>
          )}

          <h1 id="reset-title" className={styles.title}>
            Reset Your Password
          </h1>
          <p className={styles.subtitle} aria-live="polite">
            {SUBTITLES[step](email)}
          </p>

          <div key={step} className={styles.step}>
            {step === "email" && (
              <form onSubmit={sendOtp} className={styles.form}>
                <div className={styles.field}>
                  <label htmlFor="email" className={styles.label}>
                    Email address
                  </label>
                  <div className={styles.control}>
                    <Mail size={18} className={styles.controlIcon} aria-hidden="true" />
                    <input
                      id="email"
                      type="email"
                      className={styles.input}
                      autoComplete="email"
                      autoFocus
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                </div>
                {error && (
                  <p className={styles.alert} role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    {error}
                  </p>
                )}
                <SubmitButton loading={loading} label="Send verification code" loadingLabel="Sending code..." />
              </form>
            )}

            {step === "otp" && (
              <form onSubmit={verifyOtp} className={styles.form}>
                <div className={styles.field}>
                  <span id="otp-label" className={styles.label}>
                    6-digit verification code
                  </span>
                  <OtpInput value={otp} onChange={setOtp} labelledBy="otp-label" length={OTP_LENGTH} />
                </div>
                {error && (
                  <p className={styles.alert} role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    {error}
                  </p>
                )}
                {message && !error && (
                  <p className={styles.notice} role="status">
                    <CheckCircle2 size={18} aria-hidden="true" />
                    {message}
                  </p>
                )}
                <SubmitButton
                  loading={loading}
                  disabled={otp.length !== OTP_LENGTH || expirySeconds === 0}
                  label="Verify code"
                  loadingLabel="Verifying..."
                  Icon={ShieldCheck}
                />
                <div className={styles.meta}>
                  <span className={styles.expiry} data-expired={expirySeconds === 0}>
                    <Clock size={14} aria-hidden="true" />
                    {expirySeconds > 0 ? `Expires in ${formatTime(expirySeconds)}` : "Code expired"}
                  </span>
                  <button
                    type="button"
                    className={styles.linkBtn}
                    disabled={resendSeconds > 0 || loading}
                    onClick={() => sendOtp()}
                  >
                    {resendSeconds > 0 ? `Resend code in ${resendSeconds}s` : "Resend code"}
                  </button>
                </div>
              </form>
            )}

            {step === "password" && (
              <form onSubmit={resetPassword} className={styles.form} noValidate>
                <PasswordField
                  id="password"
                  label="New password"
                  value={password}
                  onChange={setPassword}
                  autoFocus
                  describedBy="password-rules"
                />
                <PasswordChecklist id="password-rules" password={password} />

                <PasswordField
                  id="confirm-password"
                  label="Confirm new password"
                  value={confirm}
                  onChange={setConfirm}
                  describedBy="confirm-status"
                  invalid={passwordsDiffer}
                />
                <p
                  id="confirm-status"
                  className={styles.hint}
                  data-state={passwordsMatch ? "ok" : passwordsDiffer ? "bad" : "idle"}
                  aria-live="polite"
                >
                  {passwordsMatch && (
                    <>
                      <Check size={14} aria-hidden="true" /> Passwords match
                    </>
                  )}
                  {passwordsDiffer && "Passwords do not match yet"}
                </p>

                {error && (
                  <p className={styles.alert} role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    {error}
                  </p>
                )}
                {message && !error && (
                  <p className={styles.notice} role="status">
                    <CheckCircle2 size={18} aria-hidden="true" />
                    {message}
                  </p>
                )}
                <SubmitButton
                  loading={loading}
                  disabled={!isStrongPassword(password) || !passwordsMatch}
                  label="Update password"
                  loadingLabel="Updating..."
                  Icon={KeyRound}
                />
              </form>
            )}

            {step === "done" && (
              <div className={styles.form}>
                <div className={styles.doneIcon}>
                  <CheckCircle2 size={36} aria-hidden="true" />
                </div>
                <p className={styles.notice} role="status">
                  <CheckCircle2 size={18} aria-hidden="true" />
                  {message}
                </p>
                <Link href="/admin/login" className={styles.button}>
                  Sign in
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>

          {step !== "done" && (
            <Link href="/admin/login" className={styles.backLink}>
              <ArrowLeft size={16} aria-hidden="true" />
              Back to sign in
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}