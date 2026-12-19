"use client";

import { useState, FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Lock, ShieldCheck, ArrowRight } from "lucide-react";
import { formatCoursePrice } from "@/lib/course-utils";
import type { Course } from "@/types/course";
import styles from "./checkout.module.css";

type CheckoutCourse = Pick<
  Course,
  "id" | "slug" | "title" | "thumbnail" | "duration" | "accessType" | "pricing"
>;

export default function CheckoutClient({
  course,
  customerName,
  customerEmail,
}: {
  course: CheckoutCourse;
  customerName: string;
  customerEmail: string;
}) {
  const [name, setName] = useState(customerName);
  const email = customerEmail;
  const [couponCode, setCouponCode] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [couponQuote, setCouponQuote] = useState<{
    couponCode: string;
    discountCents: number;
    totalCents: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const subtotalCents = Math.round(course.pricing.amount * 100);
  const totalCents = couponQuote?.totalCents ?? subtotalCents;
  const totalLabel = formatCoursePrice(totalCents / 100);

  const handleApplyCoupon = async () => {
    setCouponMessage("");
    setError("");
    if (!couponCode.trim()) {
      setCouponMessage("Enter a coupon code to apply it.");
      setCouponQuote(null);
      return;
    }

    try {
      const res = await fetch("/api/checkout/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseSlug: course.slug, couponCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponQuote(null);
        setCouponMessage(data.error || "That coupon code could not be applied.");
        return;
      }

      setCouponQuote(data);
      setCouponCode(data.couponCode);
      setCouponMessage(`Coupon applied — ${data.discountPercent}% off.`);
    } catch {
      setCouponQuote(null);
      setCouponMessage("Unable to validate the coupon. Please try again.");
    }
  };

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.id, couponCode: couponQuote?.couponCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to initiate checkout.");
        setLoading(false);
        return;
      }

      if (data.razorpayOrderId && data.keyId) {
        const win = window as unknown as {
          Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
        };
        if (!win.Razorpay) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("Unable to load payment checkout."));
            document.body.appendChild(script);
          });
        }

        if (!win.Razorpay) throw new Error("Payment checkout is unavailable.");

        let paymentCompleted = false;
        const gateway = new win.Razorpay({
          key: data.keyId,
          amount: data.amountCents,
          currency: data.currency || "USD",
          name: "SamaChitta",
          description: course.title,
          order_id: data.razorpayOrderId,
          prefill: { name, email },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            paymentCompleted = true;
            try {
              const verifyRes = await fetch("/api/checkout/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId: data.orderId, ...response }),
              });
              if (!verifyRes.ok) throw new Error("Payment verification failed.");
              window.location.href = data.url || `/dashboard/courses/${course.slug}`;
            } catch {
              setError("Payment could not be verified yet. Please contact support before trying again.");
              setLoading(false);
            }
          },
          modal: {
            ondismiss: () => {
              if (!paymentCompleted) {
                void fetch("/api/checkout/cancel", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ orderId: data.orderId }),
                });
              }
              setLoading(false);
            },
          },
        });
        gateway.open();
        return;
      }

      if (data.url) window.location.href = data.url;
      else throw new Error("Unable to open payment checkout.");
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
          <h1>Checkout</h1>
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
              value={email}
              readOnly
              aria-readonly="true"
            />
          </div>

          <div className={styles.coupon}>
            <label htmlFor="coupon-code">Coupon code</label>
            <div className={styles.couponRow}>
              <input
                id="coupon-code"
                type="text"
                value={couponCode}
                onChange={(event) => {
                  setCouponCode(event.target.value);
                  setCouponQuote(null);
                  setCouponMessage("");
                }}
                placeholder="Enter coupon code"
                autoComplete="off"
              />
              <button type="button" onClick={handleApplyCoupon} disabled={loading}>
                Apply
              </button>
            </div>
            {couponMessage && (
              <p
                className={couponQuote ? styles.couponSuccess : styles.couponMessage}
                role="status"
              >
                {couponMessage}
              </p>
            )}
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="btnPrimary"
          >
            <Lock size={16} aria-hidden="true" />
            {loading ? "Processing..." : `Pay ${totalLabel} Now`}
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
          {couponQuote && (
            <div className={styles.line}>
              <span>Coupon ({couponQuote.couponCode})</span>
              <span className={styles.couponSavings}>
                −{formatCoursePrice(couponQuote.discountCents / 100)}
              </span>
            </div>
          )}
          <div className={styles.totalRow}>
            <strong>Total (USD)</strong>
            <strong>{totalLabel}</strong>
          </div>

          <div className={styles.trust}>
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Encrypted checkout powered by Razorpay</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
