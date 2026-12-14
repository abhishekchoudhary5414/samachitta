"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
} from "lucide-react";
import styles from "./Newsletter.module.css";

const PETAL_ANGLES = [0, 60, 120, 180, 240, 300];

function Mandala({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 240 240"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="120" cy="120" r="116" />
      <circle cx="120" cy="120" r="84" />
      {PETAL_ANGLES.map((angle) => (
        <ellipse
          key={angle}
          cx="120"
          cy="66"
          rx="26"
          ry="46"
          transform={`rotate(${angle} 120 120)`}
        />
      ))}
    </svg>
  );
}

export default function Newsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "Unable to subscribe right now.");
        return;
      }

      setStatus("success");
      setMessage("Thank you for subscribing! Check your inbox soon.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Something went wrong. Please try again.");
    }
  };

  const loading = status === "loading";

  return (
    <section className="section" aria-labelledby="newsletter-heading">
      <div className="container">
        <div className={styles.box}>
          <Mandala className={`${styles.art} ${styles.artTop}`} />
          <Mandala className={`${styles.art} ${styles.artBottom}`} />

          <div className={styles.content}>
            <span className={styles.iconWrap}>
              <Mail size={26} aria-hidden="true" />
            </span>
            <span className="sectionEyebrow">Newsletter</span>
            <h2 id="newsletter-heading" className={styles.title}>
              A Little More Peace in Your Inbox.
            </h2>
            <p className={styles.subtitle}>
              Receive mindfulness insights, guided meditation practices, and
              manifestation inspiration for your personal growth journey.
            </p>

            <form onSubmit={handleSubmit} className={styles.form}>
              <label htmlFor="newsletter-email" className={styles.srOnly}>
                Email address
              </label>
              <div className={styles.field}>
                <Mail size={18} className={styles.fieldIcon} aria-hidden="true" />
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className={styles.input}
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className={`btnPrimary ${styles.submit}`}
              >
                {loading ? "Subscribing..." : "Subscribe"}
                {loading ? (
                  <Loader2 size={18} className={styles.spinner} aria-hidden="true" />
                ) : (
                  <ArrowRight size={18} aria-hidden="true" />
                )}
              </button>
            </form>

            <div className={styles.status} aria-live="polite">
              {status === "success" && (
                <p className={styles.successMsg}>
                  <CheckCircle2 size={18} aria-hidden="true" />
                  {message}
                </p>
              )}
              {status === "error" && (
                <p className={styles.errorMsg} role="alert">
                  <AlertCircle size={18} aria-hidden="true" />
                  {message}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}