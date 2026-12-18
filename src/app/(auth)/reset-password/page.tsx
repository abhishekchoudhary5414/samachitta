"use client";

import { useState, useEffect, FormEvent } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import styles from "../auth.module.css";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qEmail = params.get("email");
    if (qEmail) setEmail(qEmail);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
      } else {
        setMessage(data.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <Link href="/" className={styles.brand}>
          <img src="/logo/logo.svg" alt="Samachitta" style={{ width: "24px", height: "24px", objectFit: "contain" }} />
          Samachitta
        </Link>
        <h1 className={styles.title}>Verify OTP &amp; Reset</h1>
        <p className={styles.subtitle}>
          Enter the 6-digit OTP sent to your email and choose a new password.
        </p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="otp">6-Digit OTP</label>
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter 6-digit code"
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="password">New Password</label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8+ characters"
            />
          </div>
          {error && <p className={styles.error}>{error}</p>}
          {message && <p className={styles.success}>{message}</p>}
          <button type="submit" disabled={loading} className="btnPrimary">
            {loading ? "Updating..." : "Verify OTP & Update Password"}
          </button>
        </form>

        <div className={styles.links}>
          <Link href="/admin/login">Back to Admin Sign In</Link>
        </div>
      </div>
    </div>
  );
}
