"use client";

import { useState, type FormEvent, type PointerEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Eye,
  EyeOff,
  Flower2,
  Headphones,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import styles from "./Login.module.css";

const PERKS: { Icon: LucideIcon; text: string }[] = [
  { Icon: BookOpen, text: "Meditation and mindfulness courses at your own pace" },
  { Icon: Headphones, text: "Guided practices for manifestation and calm" },
  { Icon: CalendarCheck, text: "Simple booking for live sessions" },
];

const PETALS = 12;
const INNER_PETALS = 8;
const DOTS = 24;

/** Decorative line-art mandala. Colour comes from the parent via currentColor. */
function Mandala({ className }: { className?: string }) {
  return (
    <svg
      className={`${styles.mandala} ${className ?? ""}`}
      viewBox="0 0 400 400"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
      focusable="false"
    >
      <g className={styles.breathe}>
        <circle cx="200" cy="200" r="192" />
        <circle cx="200" cy="200" r="152" strokeDasharray="2 7" />
        <circle cx="200" cy="200" r="112" />
      </g>

      <g className={styles.turn}>
        {Array.from({ length: PETALS }, (_, i) => (
          <ellipse
            key={`petal-${i}`}
            cx="200"
            cy="120"
            rx="20"
            ry="52"
            transform={`rotate(${(360 / PETALS) * i} 200 200)`}
          />
        ))}
        {Array.from({ length: DOTS }, (_, i) => (
          <circle
            key={`dot-${i}`}
            cx="200"
            cy="22"
            r="2"
            fill="currentColor"
            stroke="none"
            transform={`rotate(${(360 / DOTS) * i} 200 200)`}
          />
        ))}
      </g>

      <g className={styles.turnBack}>
        {Array.from({ length: INNER_PETALS }, (_, i) => (
          <ellipse
            key={`inner-${i}`}
            cx="200"
            cy="158"
            rx="11"
            ry="30"
            transform={`rotate(${(360 / INNER_PETALS) * i} 200 200)`}
          />
        ))}
      </g>

      <circle cx="200" cy="200" r="42" />
      <circle cx="200" cy="200" r="18" />
      <circle cx="200" cy="200" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  /* Pointer position goes straight to CSS vars, so the glow and parallax never re-render React */
  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    el.style.setProperty("--px", `${(x / r.width - 0.5) * 2}`);
    el.style.setProperty("--py", `${(y / r.height - 0.5) * 2}`);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "That email and password don't match. Please try again.");
        setLoading(false);
        return;
      }

      if (data.user?.role === "ADMIN") {
        router.push("/admin/dashboard");
      } else if (data.user?.role === "LIFE_COACH") {
        router.push("/coach");
      } else {
        const redirect = new URLSearchParams(window.location.search).get("redirect");
        const safeRedirect =
          redirect && redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/dashboard";
        router.push(safeRedirect);
      }
      router.refresh();
    } catch {
      setError("We couldn't sign you in. Check your connection and try again.");
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <aside className={styles.aside} onPointerMove={handlePointerMove}>
        <Mandala className={styles.art} />

        <Link href="/" className={styles.brand}>
          <img src="/logo/logo.svg" alt="SamaChitta" style={{ width: "24px", height: "24px", objectFit: "contain" }} />
          SamaChitta
        </Link>

        <div className={styles.asideBody}>
          <p className={styles.lead}>Slow down. Breathe. Your practice is waiting.</p>
          <p className={styles.leadSub}>
            Meditation, mindfulness, and manifestation courses designed for real life.
          </p>
          <ul className={styles.perks}>
            {PERKS.map(({ Icon, text }) => (
              <li key={text}>
                <span className={styles.perkIcon}>
                  <Icon size={18} aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <main className={styles.main}>
        <section className={styles.card} aria-labelledby="login-title">
          <span className={styles.emblem} aria-hidden="true">
            <Flower2 size={22} />
          </span>

          <h1 id="login-title" className={styles.title}>
            Welcome back
          </h1>
          <p className={styles.subtitle}>
            Sign in to continue your meditation courses, guided practices, and live session bookings.
          </p>

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.field}>
              <label htmlFor="email">Email address</label>
              <div className={styles.control}>
                <Mail size={18} className={styles.icon} aria-hidden="true" />
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "login-error" : undefined}
                />
              </div>
            </div>

            <div className={styles.field}>
              <div className={styles.labelRow}>
                <label htmlFor="password">Password</label>
                <Link href="/forgot-password" className={styles.forgot}>
                  Forgot password?
                </Link>
              </div>
              <div className={`${styles.control} ${styles.hasToggle}`}>
                <Lock size={18} className={styles.icon} aria-hidden="true" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "login-error" : undefined}
                />
                <button
                  type="button"
                  className={styles.toggle}
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            </div>

            {error && (
              <p id="login-error" role="alert" className={styles.error}>
                <AlertCircle size={18} aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}

            <button type="submit" disabled={loading} className={styles.submit}>
              {loading ? (
                <>
                  <Loader2 size={18} className={styles.spin} aria-hidden="true" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className={styles.register}>
            New to SamaChitta? <Link href="/register">Create an account</Link>
          </p>
          <p className={styles.legalNotice}>
            Review our <Link href="/privacy-policy">Privacy Policy</Link> and{" "}
            <Link href="/terms">Terms &amp; Conditions</Link>.
          </p>
        </section>
      </main>
    </div>
  );
}