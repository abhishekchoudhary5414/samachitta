"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, Check, Clock, Info, Loader2, Lock, ShieldCheck, Tag } from "lucide-react";
import { formatCoursePrice } from "@/lib/course-utils";
import { CURRENCY_OPTIONS, formatCurrencyCents, isCurrencyCode, type CurrencyCode } from "@/lib/currency";
import type { Course } from "@/types/course";
import CheckoutScenery from "./CheckoutScenery";
import styles from "./checkout.module.css";
import { trackEvent } from "@/lib/analytics/trackEvent";

type CheckoutCourse = Pick<Course, "id" | "slug" | "title" | "thumbnail" | "duration" | "accessType" | "pricing">;
type CouponQuote = { couponCode: string | null; discountCents: number; discountPercent: number; subtotalCents: number; totalCents: number; exchangeRate: number; currency: CurrencyCode };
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

type Props = { course: CheckoutCourse; customerName: string; customerEmail: string; customerCurrency: string };

export default function CheckoutClient({ course, customerName, customerEmail, customerCurrency }: Props) {
  const pageRef = useRef<HTMLElement>(null);
  const [name, setName] = useState(customerName);
  const [currency, setCurrency] = useState<CurrencyCode>(isCurrencyCode(customerCurrency) ? customerCurrency : "USD");
  const [couponCode, setCouponCode] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [couponQuote, setCouponQuote] = useState<CouponQuote | null>(null);
  const [applying, setApplying] = useState(false);
  const [currencyLoading, setCurrencyLoading] = useState(true);
  const [currencyMessage, setCurrencyMessage] = useState("");
  const [priceQuote, setPriceQuote] = useState<CouponQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const subtotalCents = Math.round(course.pricing.amount * 100);
  const activeCouponCode = couponQuote?.couponCode || "";
  const quote = couponQuote ?? priceQuote;
  const totalCents = quote?.totalCents ?? (currency === "USD" ? subtotalCents : null);
  const isFree = totalCents === 0;
  const totalLabel = totalCents === null ? "Loading price…" : totalCents === 0 ? "Free" : formatCurrencyCents(totalCents, currency);
  const priceLabel = quote
    ? formatCurrencyCents(quote.subtotalCents, currency)
    : currency === "USD"
      ? formatCoursePrice(course.pricing.amount, course.pricing.type)
      : "Loading…";

  const refreshPrice = useCallback(async (targetCurrency: CurrencyCode, code = "") => {
    const { ok, data } = await postJson("/api/checkout/quote", {
      courseSlug: course.slug,
      currency: targetCurrency,
      ...(code.trim() ? { couponCode: code.trim() } : {}),
    });
    if (!ok) throw new Error(data.error || "Unable to update the checkout total.");
    return data as CouponQuote;
  }, [course.slug]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      try {
        const updatedQuote = await refreshPrice(currency, activeCouponCode);
        if (active) {
          setPriceQuote(updatedQuote);
          if (activeCouponCode) setCouponQuote(updatedQuote);
        }
      } catch (quoteError) {
        if (active) setError(quoteError instanceof Error ? quoteError.message : "Unable to load currency rate.");
      } finally {
        if (active) setCurrencyLoading(false);
      }
    });
    return () => { active = false; };
  }, [activeCouponCode, currency, refreshPrice]);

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

  const handleCouponChange = (value: string) => {
    const hadAppliedCoupon = Boolean(couponQuote?.couponCode);
    setCouponCode(value);
    setCouponQuote(null);
    setCouponMessage("");
    if (hadAppliedCoupon) {
      setPriceQuote(null);
      setCurrencyLoading(true);
    }
  };

  const applyCoupon = async () => {
    const code = couponCode.trim();
    setError("");
    if (!code) return resetCoupon("Enter a coupon code to apply it.");
    setApplying(true);
    try {
      const { ok, data } = await postJson("/api/checkout/quote", { courseSlug: course.slug, couponCode: code, currency });
      if (!ok) return resetCoupon(data.error || "That coupon code could not be applied.");
      setCouponQuote(data);
      setPriceQuote(data);
      setCouponCode(data.couponCode);
      setCouponMessage(`Coupon applied — ${data.discountPercent}% off.`);
    } catch {
      resetCoupon("Unable to validate the coupon. Please try again.");
    } finally {
      setApplying(false);
    }
  };

  const handleCurrencyChange = async (value: string) => {
    if (!isCurrencyCode(value) || value === currency) return;
    setCurrency(value);
    setCurrencyLoading(true);
    setCurrencyMessage("");
    setError("");
    try {
      const response = await fetch("/api/account/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency: value }),
      });
      const preference = await response.json();
      if (!response.ok) throw new Error(preference.error || "Unable to save currency preference.");
      setCurrencyMessage("Saved to your account.");
    } catch (currencyError) {
      setError(currencyError instanceof Error ? currencyError.message : "Unable to update currency.");
      setPriceQuote(null);
      setCouponQuote(null);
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
      const { ok, data } = await postJson("/api/checkout", { courseId: course.id, couponCode: couponQuote?.couponCode, currency });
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
          image: `${window.location.origin}/logo/logo.svg`,
          theme: {
            color: "#648B57",
            backdrop_color: "rgba(36, 59, 45, 0.55)",
          },
          order_id: data.razorpayOrderId,
          prefill: { name, email: customerEmail },
          handler: async (response: RazorpayHandlerResponse) => {
            paymentCompleted = true;
            try {
              const verified = await postJson("/api/checkout/verify", { orderId: data.orderId, ...response });
              if (!verified.ok) throw new Error("Payment verification failed.");
              if (verified.data.analytics) {
                const transaction = verified.data.analytics as { transactionId: string; courseId: string; courseSlug: string; currency: string; value: number };
                trackEvent("purchase", {
                  transaction_id: transaction.transactionId,
                  currency: transaction.currency.toUpperCase(),
                  value: transaction.value,
                  items: [{ item_id: transaction.courseId, item_name: transaction.courseSlug, item_category: "course", price: transaction.value, quantity: 1 }],
                });
                trackEvent("course_enrollment", { course_id: transaction.courseId, course_slug: transaction.courseSlug, order_id: transaction.transactionId });
              }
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
      if (data.analytics) {
        const enrollment = data.analytics as { transactionId: string; courseId: string; courseSlug: string; currency: string; value: number };
        trackEvent("course_enrollment", { course_id: enrollment.courseId, course_slug: enrollment.courseSlug, order_id: enrollment.transactionId });
      }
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
        <form id="checkout-payment-form" onSubmit={handleCheckout} className={`${styles.card} ${styles.form}`}>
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
            <label htmlFor="checkout-currency">Checkout currency</label>
            <select id="checkout-currency" value={currency} onChange={(event) => void handleCurrencyChange(event.target.value)} disabled={currencyLoading || loading}>
              {CURRENCY_OPTIONS.map((option) => <option key={option.code} value={option.code}>{option.code} — {option.label}</option>)}
            </select>
            {currencyMessage && <p className={styles.preferenceMessage} role="status">{currencyMessage}</p>}
            <small className={styles.currencyHint}>The final charge is placed in this currency; rates refresh hourly.</small>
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
                  onChange={(e) => handleCouponChange(e.target.value)}
                  onKeyDown={handleCouponKey}
                  placeholder="Enter coupon code"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
              <button type="button" className={styles.applyBtn} onClick={applyCoupon} disabled={loading || applying || currencyLoading}>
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

          <button type="submit" disabled={loading || currencyLoading || totalCents === null} className={styles.payBtn}>
            {loading || currencyLoading ? <Loader2 size={18} className={styles.spin} aria-hidden="true" /> : <Lock size={18} aria-hidden="true" />}
            {loading ? "Processing…" : currencyLoading ? "Updating price…" : isFree ? "Enroll for free" : `Pay ${totalLabel}`}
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
          <div className={styles.line}>
            <span>Course tuition</span>
            <span>{currencyLoading ? <span className={`${styles.skeleton} ${styles.skeletonAmount}`} aria-label="Updating price" /> : priceLabel}</span>
          </div>
          {course.pricing.originalAmount && (
            <div className={styles.line}>
              <span>Original price</span>
              <span className={styles.strike}>
                {currencyLoading ? <span className={`${styles.skeleton} ${styles.skeletonAmount}`} aria-label="Updating price" /> : currency === "USD" ? formatCoursePrice(course.pricing.originalAmount) : quote ? formatCurrencyCents(Math.round(course.pricing.originalAmount * 100 * quote.exchangeRate), currency) : "Price unavailable"}
              </span>
            </div>
          )}
          {couponQuote && couponQuote.couponCode && (
            <div className={styles.line}>
              <span>Coupon ({couponQuote.couponCode})</span>
              <span className={styles.savings}>
                {currencyLoading ? <span className={`${styles.skeleton} ${styles.skeletonAmount}`} aria-label="Updating discount" /> : `−${formatCurrencyCents(couponQuote.discountCents, currency)}`}
              </span>
            </div>
          )}
          <div className={styles.totalRow} aria-busy={currencyLoading}>
            <strong>Total ({currency})</strong>
            <strong>{currencyLoading ? <span className={`${styles.skeleton} ${styles.skeletonTotal}`} aria-label="Updating total" /> : totalLabel}</strong>
          </div>
          <div className={styles.trust}><ShieldCheck size={16} aria-hidden="true" /><span>Encrypted checkout powered by Razorpay</span></div>
        </aside>
      </div>
      <div className={styles.stickyPay}>
        <div className={styles.stickyPayInner}>
          <span className={styles.stickyTotal} aria-live="polite">
            {currencyLoading ? <span className={`${styles.skeleton} ${styles.skeletonSticky}`} aria-label="Updating total" /> : isFree ? "Free enrollment" : totalLabel}
          </span>
          <button type="submit" form="checkout-payment-form" disabled={loading || currencyLoading || totalCents === null} className={styles.stickyPayButton}>
            {loading || currencyLoading ? <Loader2 size={18} className={styles.spin} aria-hidden="true" /> : <Lock size={17} aria-hidden="true" />}
            {loading ? "Processing…" : currencyLoading ? "Updating price…" : isFree ? "Enroll for free" : `Pay ${totalLabel}`}
          </button>
        </div>
      </div>
    </section>
  );
}