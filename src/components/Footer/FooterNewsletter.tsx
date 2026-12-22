"use client";

import { useId, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import styles from "./Footer.module.css";

type SignupStatus = "idle" | "submitting" | "success" | "error";

export default function FooterNewsletter() {
  const emailId = useId();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<SignupStatus>("idle");
  const [message, setMessage] = useState("");

  const subscribe = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("submitting");
    setMessage("");

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to subscribe. Please try again.");

      setStatus("success");
      setMessage("Thanks for subscribing. Look out for mindful updates in your inbox.");
      setEmail("");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to subscribe. Please try again.");
    }
  };

  return (
    <section className={styles.subscribeCard} aria-labelledby="footer-subscribe-title">
      <div className={styles.subscribeCopy}>
        <span className={styles.subscribeEyebrow}>A little calm in your inbox</span>
        <h2 id="footer-subscribe-title" className={styles.subscribeTitle}>Subscribe now</h2>
        <p className={styles.subscribeDescription}>
          Get mindful notes, meditation practices, and updates from SamaChitta.
        </p>
      </div>
      <div className={styles.subscribeAction}>
        <form className={styles.subscribeForm} onSubmit={subscribe}>
          <label className={styles.visuallyHidden} htmlFor={emailId}>Email address</label>
          <input
            id={emailId}
            className={styles.subscribeInput}
            type="email"
            name="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (status !== "submitting") {
                setStatus("idle");
                setMessage("");
              }
            }}
            required
            disabled={status === "submitting"}
          />
          <button className={styles.subscribeButton} type="submit" disabled={status === "submitting"}>
            {status === "submitting" ? (
              <Loader2 size={17} className={styles.subscribeSpinner} aria-hidden="true" />
            ) : (
              <>
                Subscribe now
                <ArrowRight size={17} aria-hidden="true" />
              </>
            )}
          </button>
        </form>
        {message && (
          <p className={`${styles.subscribeMessage} ${status === "error" ? styles.subscribeError : ""}`} role="status">
            {status === "success" && <CheckCircle2 size={16} aria-hidden="true" />}
            {message}
          </p>
        )}
      </div>
    </section>
  );
}