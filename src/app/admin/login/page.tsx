"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import styles from "./AdminLogin.module.css";

const PETALS = 12;
const DOTS = 24;

/** Decorative line-art mandala. Color comes from the parent via currentColor. */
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

      <circle cx="200" cy="200" r="42" />
      <circle cx="200" cy="200" r="18" />
      <circle cx="200" cy="200" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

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
        setError(data.error || "Invalid admin credentials.");
        setLoading(false);
        return;
      }

      if (data.user?.role !== "ADMIN") {
        setError("Access denied. Administrator privileges required.");
        setLoading(false);
        return;
      }

      router.push("/admin/dashboard");
      router.refresh();
    } catch {
      setError("We couldn't sign you in. Check your connection and try again.");
      setLoading(false);
    }
  };

  return (
    <main className={styles.page}>
      <Mandala className={styles.art} />

      <section className={styles.card} aria-labelledby="admin-login-title">
        <Link href="/" className={styles.brand}>
          <Sparkles size={20} aria-hidden="true" />
          SamaChitta Admin
        </Link>

        <p className={styles.badge}>
          <ShieldCheck size={16} aria-hidden="true" />
          Administrator access
        </p>

        <h1 id="admin-login-title" className={styles.title}>
          Admin sign in
        </h1>
        <p className={styles.subtitle}>
          Sign in to manage courses, customers, bookings, and email delivery.
        </p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="admin-email">Admin email</label>
            <div className={styles.control}>
              <Mail size={18} className={styles.icon} aria-hidden="true" />
              <input
                id="admin-email"
                type="email"
                inputMode="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@serenapath.com"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "admin-login-error" : undefined}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="admin-password">Password</label>
            <div className={`${styles.control} ${styles.hasToggle}`}>
              <Lock size={18} className={styles.icon} aria-hidden="true" />
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "admin-login-error" : undefined}
              />
              <button
                type="button"
                className={styles.toggle}
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <EyeOff size={18} aria-hidden="true" />
                ) : (
                  <Eye size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p id="admin-login-error" role="alert" className={styles.error}>
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`btnPrimary ${styles.submit}`}
          >
            {loading ? (
              <>
                <Loader2 size={18} className={styles.spin} aria-hidden="true" />
                Signing in…
              </>
            ) : (
              "Sign in to admin"
            )}
          </button>
        </form>

        <div className={styles.links}>
          <Link href="/forgot-password">Forgot your password?</Link>
          <Link href="/">Return to website</Link>
        </div>
      </section>
    </main>
  );
}