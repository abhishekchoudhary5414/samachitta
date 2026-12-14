"use client";

import { useState, FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Lock, ShieldCheck, ArrowRight } from "lucide-react";
import { formatCoursePrice } from "@/lib/course-utils";
import type { Course } from "@/types/course";
import styles from "./checkout.module.css";

export default function CheckoutClient({
  course,
  customerName,
  customerEmail,
}: {
  course: Course;
  customerName: string;
  customerEmail: string;
}) {
  const [name, setName] = useState(customerName);
  const [email, setEmail] = useState(customerEmail);
  const [state, setState] = useState("CA");
  const [zip, setZip] = useState("");
  const [provider, setProvider] = useState<"stripe" | "razorpay">("stripe");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.id, provider }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to initiate checkout.");
        setLoading(false);
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      } else {
        window.location.href = `/payment/success?course=${course.slug}`;
      }
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  const priceLabel = formatCoursePrice(
    course.pricing.amount,
    course.pricing.type
  );

  return (
    <section className="section">
      <div className={`container ${styles.grid}`}>
        <form onSubmit={handleCheckout} className={styles.billingCard}>
          <h1>Billing Details</h1>
          <p className={styles.sub}>
            Complete your enrollment for <strong>{course.title}</strong>.
          </p>

          <div className={styles.field}>
            <label htmlFor="bill-name">Full Name</label>
            <input
              id="bill-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="bill-email">Email Address</label>
            <input
              id="bill-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className={styles.row2}>
            <div className={styles.field}>
              <label htmlFor="bill-country">Country</label>
              <input id="bill-country" type="text" value="United States" readOnly />
            </div>
            <div className={styles.field}>
              <label htmlFor="bill-state">State</label>
              <input
                id="bill-state"
                type="text"
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. CA, NY, TX"
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="bill-zip">ZIP Code</label>
            <input
              id="bill-zip"
              type="text"
              required
              value={zip}
              onChange={(e) => setZip(e.target.value)}
              placeholder="e.g. 90210"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="pay-provider">Payment Method</label>
            <select
              id="pay-provider"
              value={provider}
              onChange={(e) =>
                setProvider(e.target.value as "stripe" | "razorpay")
              }
              style={{
                padding: "0.78rem 1rem",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border)",
                backgroundColor: "var(--background)",
                fontSize: "0.94rem",
              }}
            >
              <option value="stripe">Stripe (Card / Apple Pay / Google Pay)</option>
              <option value="razorpay">Razorpay</option>
            </select>
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="btnPrimary"
          >
            <Lock size={16} aria-hidden="true" />
            {loading ? "Processing..." : `Pay ${priceLabel} Now`}
            <ArrowRight size={16} aria-hidden="true" />
          </button>

          <p className={styles.legal}>
            By completing your purchase, you agree to our{" "}
            <Link href="/terms">Terms &amp; Conditions</Link> and{" "}
            <Link href="/refund-policy">Refund Policy</Link>.
          </p>
        </form>

        <aside className={styles.summaryCard}>
          <h2>Order Summary</h2>
          <div className={styles.courseRow}>
            <Image
              src={course.thumbnail}
              alt={course.title}
              width={88}
              height={60}
              className={styles.thumb}
            />
            <div>
              <strong>{course.title}</strong>
              <p className={styles.courseMeta}>
                {course.duration} &bull; {course.accessType}
              </p>
            </div>
          </div>

          <div className={styles.divider} />

          <div className={styles.line}>
            <span>Course Tuition</span>
            <span>{priceLabel}</span>
          </div>
          {course.pricing.originalAmount && (
            <div className={styles.line}>
              <span>Original Price</span>
              <span className={styles.strike}>
                {formatCoursePrice(course.pricing.originalAmount)}
              </span>
            </div>
          )}
          <div className={styles.totalRow}>
            <strong>Total (USD)</strong>
            <strong>{priceLabel}</strong>
          </div>

          <div className={styles.trust}>
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Encrypted checkout powered by Stripe</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
