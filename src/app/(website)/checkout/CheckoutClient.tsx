"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, Check, Clock, Info, Loader2, Lock, ShieldCheck, Tag } from "lucide-react";
import { formatCoursePrice } from "@/lib/course-utils";
import type { Course } from "@/types/course";
import CheckoutScenery from "./CheckoutScenery";
import styles from "./checkout.module.css";

type CheckoutCourse = Pick<Course, "id" | "slug" | "title" | "thumbnail" | "duration" | "accessType" | "pricing">;
type CouponQuote = { couponCode: string; discountCents: number; discountPercent: number; totalCents: number };
type RazorpayHandlerResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayCtor = new (options: Record<string, unknown>) => { open: () => void };

const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";
const getRazorpay = () => (window as unknown as { Razorpay?: RazorpayCtor }).Razorpay;

function loadRazorpay(): Promise<RazorpayCtor> {
  const existing = getRazorpay();
  if (existing) return Promise.resolve(existing);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = RAZORPAY_SRC;
    script.onload = () => {
      const ctor = getRazorpay();
      if (ctor) resolve(ctor);
      else reject(new Error("Payment checkout is unavailable."));
    };
    script.onerror = () => reject(new Error("Unable to load payment checkout."));
    document.body.appendChild(script);
  });
}

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

type Props = { course: CheckoutCourse; customerName: string; customerEmail: string };

export default function CheckoutClient({ course, customerName, customerEmail }: Props) {
  const pageRef = useRef<HTMLElement>(null);
  const [name, setName] = useState(customerName);
  const [couponCode, setCouponCode] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [couponQuote, setCouponQuote] = useState<CouponQuote | null>(null);
  const [applying, setApplying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const subtotalCents = Math.round(course.pricing.amount * 100);
  const totalCents = couponQuote?.totalCents ?? subtotalCents;
  const isFree = totalCents === 0;
  const totalLabel = isFree ? "Free" : formatCoursePrice(totalCents / 100);
  const priceLabel = formatCoursePrice(course.pricing.amount, course.pricing.type);

  // Scenery parallax: only writes two CSS variables, never touches layout.
  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    const el = pageRef.current;
    if (!el || e.pointerType === "touch") return;
    el.style.setProperty("--px", String((e.clientX / window.innerWidth - 0.5) * 2));
    el.style.setProperty("--py", String((e.clientY / window.innerHeight - 0.5) * 2));
  };

  const resetCoupon = (message = "") => {
    setCouponQuote(null);
    setCouponMessage(message);
  };

  const applyCoupon = async () => {
    const code = couponCode.trim();
    setError("");
    if (!code) return resetCoupon("Enter a coupon code to apply it.");
    setApplying(true);
    try {
      const { ok, data } = await postJson("/api/checkout/quote", { courseSlug: course.slug, couponCode: code });
      if (!ok) return resetCoupon(data.error || "That coupon code could not be applied.");
      setCouponQuote(data);
      setCouponCode(data.couponCode);
      setCouponMessage(`Coupon applied — ${data.discountPercent}% off.`);
    } catch {
      resetCoupon("Unable to validate the coupon. Please try again.");
    } finally {
      setApplying(false);
    }
  };

  const handleCouponKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    void applyCoupon();
  };

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { ok, data } = await postJson("/api/checkout", { courseId: course.id, couponCode: couponQuote?.couponCode });
      if (!ok) {
        setError(data.error || "Unable to initiate checkout.");
        setLoading(false);
        return;
      }
      if (data.razorpayOrderId && data.keyId) {
        const Razorpay = await loadRazorpay();
        let paymentCompleted = false;
        new Razorpay({
          key: data.keyId,
          amount: data.amountCents,
          currency: data.currency || "USD",
          name: "SamaChitta",
          description: course.title,
          order_id: data.razorpayOrderId,
          prefill: { name, email: customerEmail },
          handler: async (response: RazorpayHandlerResponse) => {
            paymentCompleted = true;
            try {
              const verified = await postJson("/api/checkout/verify", { orderId: data.orderId, ...response });
              if (!verified.ok) throw new Error("Payment verification failed.");
              window.location.href = data.url || `/dashboard/courses/${course.slug}`;
            } catch {
              setError("Payment could not be verified yet. Please contact support before trying again.");
              setLoading(false);
            }
          },
          modal: {
            ondismiss: () => {
              if (!paymentCompleted) void postJson("/api/checkout/cancel", { orderId: data.orderId }).catch(() => {});
              setLoading(false);
            },
          },
        }).open();
        return;
      }
      if (!data.url) throw new Error("Unable to open payment checkout.");
      window.location.href = data.url;
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <section ref={pageRef} className={styles.page} data-busy={loading} onPointerMove={handlePointerMove}>
      <CheckoutScenery />
      <div className={`container ${styles.grid}`}>
        <form onSubmit={handleCheckout} className={`${styles.card} ${styles.form}`}>
          <header className={styles.header}>
            <h1>Begin your practice</h1>
            <p className={styles.subtitle}>Complete your enrollment for <strong>{course.title}</strong>.</p>
          </header>

          <div className={styles.field}>
            <label htmlFor="bill-name">Full name</label>
            <input id="bill-name" type="text" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className={styles.field}>
            <label htmlFor="bill-email">Email address</label>
            <input id="bill-email" type="email" value={customerEmail} readOnly aria-readonly="true" />
          </div>

          <div className={styles.field}>
            <label htmlFor="coupon-code">Coupon code</label>
            <div className={styles.couponRow}>
              <div className={styles.couponInput}>
                <Tag size={16} aria-hidden="true" />
                <input
                  id="coupon-code"
                  type="text"
                  value={couponCode}
                  onChange={(e) => { setCouponCode(e.target.value); resetCoupon(); }}
                  onKeyDown={handleCouponKey}
                  placeholder="Enter coupon code"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
              <button type="button" className={styles.applyBtn} onClick={applyCoupon} disabled={loading || applying}>
                {applying ? <Loader2 size={16} className={styles.spin} aria-label="Checking coupon" /> : "Apply"}
              </button>
            </div>
            {couponMessage && (
              <p className={couponQuote ? styles.couponSuccess : styles.couponMessage} role="status">
                {couponQuote ? <Check size={14} aria-hidden="true" /> : <Info size={14} aria-hidden="true" />}
                {couponMessage}
              </p>
            )}
          </div>

          {error && <p className={styles.error} role="alert"><Info size={16} aria-hidden="true" />{error}</p>}

          <button type="submit" disabled={loading} className={styles.payBtn}>
            {loading ? <Loader2 size={18} className={styles.spin} aria-hidden="true" /> : <Lock size={18} aria-hidden="true" />}
            {loading ? "Processing…" : isFree ? "Enroll for free" : `Pay ${totalLabel}`}
          </button>

          <p className={styles.legal}>
            By completing your purchase, you agree to our <Link href="/terms">Terms &amp; Conditions</Link> and <Link href="/refund-policy">Refund Policy</Link>.
          </p>
        </form>

        <aside className={`${styles.card} ${styles.summary}`}>
          <h2>Order summary</h2>
          <div className={styles.courseRow}>
            <Image src={course.thumbnail} alt={course.title} width={88} height={60} className={styles.thumb} />
            <div className={styles.courseInfo}>
              <strong>{course.title}</strong>
              <ul className={styles.meta}>
                <li><Clock size={14} aria-hidden="true" />{course.duration}</li>
                <li><BookOpen size={14} aria-hidden="true" />{course.accessType}</li>
              </ul>
            </div>
          </div>

          <div className={styles.divider} />
          <div className={styles.line}><span>Course tuition</span><span>{priceLabel}</span></div>
          {course.pricing.originalAmount && (
            <div className={styles.line}><span>Original price</span><span className={styles.strike}>{formatCoursePrice(course.pricing.originalAmount)}</span></div>
          )}
          {couponQuote && (
            <div className={styles.line}><span>Coupon ({couponQuote.couponCode})</span><span className={styles.savings}>−{formatCoursePrice(couponQuote.discountCents / 100)}</span></div>
          )}
          <div className={styles.totalRow}><strong>Total (USD)</strong><strong>{totalLabel}</strong></div>
          <div className={styles.trust}><ShieldCheck size={16} aria-hidden="true" /><span>Encrypted checkout powered by Razorpay</span></div>
        </aside>
      </div>
    </section>
  );
}