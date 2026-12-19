"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  Check,
  Clock,
  Info,
  Loader2,
  Lock,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { formatCoursePrice } from "@/lib/course-utils";
import type { Course } from "@/types/course";
import styles from "./checkout.module.css";

/* ---------- Types ---------- */

type CheckoutCourse = Pick<
  Course,
  "id" | "slug" | "title" | "thumbnail" | "duration" | "accessType" | "pricing"
>;

type CouponQuote = {
  couponCode: string;
  discountCents: number;
  discountPercent: number;
  totalCents: number;
};

type RazorpayHandlerResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayCtor = new (options: Record<string, unknown>) => { open: () => void };

/* ---------- Helpers ---------- */

const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";

const getRazorpay = () =>
  (window as unknown as { Razorpay?: RazorpayCtor }).Razorpay;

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

/* ---------- Animated background scenery ---------- */

// One period is 360 units; the path is drawn 6 periods wide so it can loop seamlessly.
const WAVE = `M0 20 q90 -24 180 0${" t180 0".repeat(11)} V140 H0 Z`;
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);
const LOTUSES = [
  { x: 430, y: 338 },
  { x: 990, y: 344 },
  { x: 1130, y: 336 },
];

function Lotus({ x, y, className }: { x: number; y: number; className: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={className}>
        <ellipse className={styles.pad} cx="0" cy="6" rx="26" ry="6" />
        <ellipse className={styles.petal} cx="0" cy="-10" rx="6" ry="15" transform="rotate(-48)" />
        <ellipse className={styles.petal} cx="0" cy="-10" rx="6" ry="15" transform="rotate(48)" />
        <ellipse className={styles.petal} cx="0" cy="-12" rx="6" ry="17" transform="rotate(-24)" />
        <ellipse className={styles.petal} cx="0" cy="-12" rx="6" ry="17" transform="rotate(24)" />
        <ellipse className={styles.petalCore} cx="0" cy="-13" rx="6" ry="18" />
      </g>
    </g>
  );
}

function Scenery() {
  return (
    <div className={styles.scene} aria-hidden="true">
      {/* Sky: sun, drifting clouds, falling leaves */}
      <svg
        className={styles.sky}
        viewBox="0 0 1440 600"
        preserveAspectRatio="xMaxYMin slice"
        focusable="false"
      >
        <defs>
          <g id="sc-cloud">
            <ellipse className={styles.cloudShade} cx="62" cy="40" rx="62" ry="12" />
            <rect className={styles.cloud} x="12" y="26" width="108" height="18" rx="9" />
            <circle className={styles.cloud} cx="42" cy="26" r="20" />
            <circle className={styles.cloud} cx="74" cy="20" r="26" />
            <circle className={styles.cloud} cx="104" cy="30" r="16" />
          </g>
        </defs>

        <g transform="translate(1250 130)">
          <circle className={styles.sunGlow} r="96" />
          <g className={styles.rays}>
            {RAYS.map((angle) => (
              <line
                key={angle}
                className={styles.ray}
                x1="0"
                y1="-66"
                x2="0"
                y2="-84"
                transform={`rotate(${angle})`}
              />
            ))}
          </g>
          <circle className={styles.sun} r="48" />
        </g>

        <g transform="translate(160 90) scale(1.4)">
          <use href="#sc-cloud" className={`${styles.cloudWrap} ${styles.driftA}`} />
        </g>
        <g transform="translate(620 170)">
          <use href="#sc-cloud" className={`${styles.cloudWrap} ${styles.driftB}`} />
        </g>
        <g transform="translate(980 60) scale(1.2)">
          <use href="#sc-cloud" className={`${styles.cloudWrap} ${styles.driftC}`} />
        </g>

        <g className={styles.leaves}>
          <ellipse cx="1060" cy="20" rx="5" ry="10" />
          <ellipse cx="1180" cy="-30" rx="4" ry="8" />
          <ellipse cx="1300" cy="0" rx="5" ry="10" />
          <ellipse cx="1380" cy="-60" rx="4" ry="8" />
          <ellipse cx="760" cy="-20" rx="5" ry="10" />
          <ellipse cx="300" cy="-40" rx="4" ry="8" />
        </g>
      </svg>

      {/* Landscape: hills, trees, water, lotus, meditating figure */}
      <svg
        className={styles.land}
        viewBox="0 0 1440 400"
        preserveAspectRatio="xMidYMax slice"
        focusable="false"
      >
        <path
          className={styles.hillFar}
          d="M0 210 C200 140 380 190 560 205 S900 120 1100 175 S1350 200 1440 160 V400 H0 Z"
        />
        <path
          className={styles.hillNear}
          d="M0 265 C220 215 420 258 640 242 S1040 205 1240 248 S1400 258 1440 236 V400 H0 Z"
        />

        {/* Trees */}
        <g className={styles.tree}>
          <rect className={styles.trunk} x="132" y="212" width="12" height="90" rx="4" />
          <circle className={styles.canopyDark} cx="138" cy="190" r="44" />
          <circle className={styles.canopy} cx="112" cy="214" r="30" />
          <circle className={styles.canopy} cx="166" cy="212" r="32" />
        </g>
        <g className={`${styles.tree} ${styles.treeAlt}`}>
          <rect className={styles.trunk} x="1288" y="224" width="10" height="80" rx="4" />
          <circle className={styles.canopyDark} cx="1293" cy="204" r="38" />
          <circle className={styles.canopy} cx="1270" cy="224" r="26" />
          <circle className={styles.canopy} cx="1318" cy="222" r="28" />
        </g>

        {/* Water */}
        <rect className={styles.waterBase} x="0" y="306" width="1440" height="94" />
        <g transform="translate(0 296)">
          <path className={`${styles.wave} ${styles.waveBack}`} d={WAVE} />
        </g>
        <g transform="translate(0 326)">
          <path className={`${styles.wave} ${styles.waveFront}`} d={WAVE} />
        </g>

        {/* Ripples */}
        <ellipse className={`${styles.ripple} ${styles.rippleA}`} cx="720" cy="342" rx="90" ry="10" />
        <ellipse className={`${styles.ripple} ${styles.rippleB}`} cx="720" cy="342" rx="90" ry="10" />

        {/* Rocks + meditating figure */}
        <ellipse className={styles.rockDark} cx="660" cy="344" rx="54" ry="18" />
        <ellipse className={styles.rock} cx="720" cy="334" rx="96" ry="28" />
        <ellipse className={styles.rockDark} cx="790" cy="346" rx="44" ry="14" />

        <g className={styles.figure}>
          <circle className={styles.aura} cx="720" cy="268" r="70" />
          <ellipse className={styles.legs} cx="720" cy="304" rx="46" ry="12" />
          <path className={styles.robe} d="M696 304 Q700 262 720 258 Q740 262 744 304 Z" />
          <path className={styles.arms} d="M702 288 Q720 306 738 288 Q720 296 702 288 Z" />
          <circle className={styles.head} cx="720" cy="246" r="13" />
        </g>

        {LOTUSES.map(({ x, y }, i) => (
          <Lotus
            key={x}
            x={x}
            y={y}
            className={`${styles.lotus} ${i % 2 ? styles.bobB : styles.bobA}`}
          />
        ))}
      </svg>
    </div>
  );
}

/* ---------- Component ---------- */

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
  const [couponCode, setCouponCode] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [couponQuote, setCouponQuote] = useState<CouponQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const subtotalCents = Math.round(course.pricing.amount * 100);
  const totalLabel = formatCoursePrice((couponQuote?.totalCents ?? subtotalCents) / 100);
  const priceLabel = formatCoursePrice(course.pricing.amount, course.pricing.type);

  const resetCoupon = () => {
    setCouponQuote(null);
    setCouponMessage("");
  };

  const handleApplyCoupon = async () => {
    setError("");
    if (!couponCode.trim()) {
      setCouponQuote(null);
      setCouponMessage("Enter a coupon code to apply it.");
      return;
    }

    try {
      const { ok, data } = await postJson("/api/checkout/quote", {
        courseSlug: course.slug,
        couponCode,
      });
      if (!ok) {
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
      const { ok, data } = await postJson("/api/checkout", {
        courseId: course.id,
        couponCode: couponQuote?.couponCode,
      });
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
              const verified = await postJson("/api/checkout/verify", {
                orderId: data.orderId,
                ...response,
              });
              if (!verified.ok) throw new Error("Payment verification failed.");
              window.location.href = data.url || `/dashboard/courses/${course.slug}`;
            } catch {
              setError(
                "Payment could not be verified yet. Please contact support before trying again."
              );
              setLoading(false);
            }
          },
          modal: {
            ondismiss: () => {
              if (!paymentCompleted) {
                void postJson("/api/checkout/cancel", { orderId: data.orderId }).catch(() => {});
              }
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
    <section className={styles.page} data-busy={loading}>
      <Scenery />

      <div className={`container ${styles.grid}`}>
        <form onSubmit={handleCheckout} className={styles.billingCard}>
          <header className={styles.head}>
            <h1>Begin your practice</h1>
            <p className={styles.sub}>
              Complete your enrollment for <strong>{course.title}</strong>.
            </p>
          </header>

          <div className={styles.field}>
            <label htmlFor="bill-name">Full name</label>
            <input
              id="bill-name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="bill-email">Email address</label>
            <input
              id="bill-email"
              type="email"
              value={customerEmail}
              readOnly
              aria-readonly="true"
            />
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
                  onChange={(e) => {
                    setCouponCode(e.target.value);
                    resetCoupon();
                  }}
                  placeholder="Enter coupon code"
                  autoComplete="off"
                />
              </div>
              <button
                type="button"
                className={styles.applyBtn}
                onClick={handleApplyCoupon}
                disabled={loading}
              >
                Apply
              </button>
            </div>
            {couponMessage && (
              <p
                className={couponQuote ? styles.couponSuccess : styles.couponMessage}
                role="status"
              >
                {couponQuote ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  <Info size={14} aria-hidden="true" />
                )}
                {couponMessage}
              </p>
            )}
          </div>

          {error && (
            <p className={styles.error} role="alert">
              <Info size={16} aria-hidden="true" />
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className={styles.payBtn}>
            {loading ? (
              <Loader2 size={18} className={styles.spin} aria-hidden="true" />
            ) : (
              <Lock size={18} aria-hidden="true" />
            )}
            {loading ? "Processing…" : `Pay ${totalLabel}`}
          </button>

          <p className={styles.legal}>
            By completing your purchase, you agree to our{" "}
            <Link href="/terms">Terms &amp; Conditions</Link> and{" "}
            <Link href="/refund-policy">Refund Policy</Link>.
          </p>
        </form>

        <aside className={styles.summaryCard}>
          <h2>Order summary</h2>

          <div className={styles.courseRow}>
            <Image
              src={course.thumbnail}
              alt={course.title}
              width={88}
              height={60}
              className={styles.thumb}
            />
            <div className={styles.courseInfo}>
              <strong>{course.title}</strong>
              <ul className={styles.meta}>
                <li>
                  <Clock size={14} aria-hidden="true" />
                  {course.duration}
                </li>
                <li>
                  <BookOpen size={14} aria-hidden="true" />
                  {course.accessType}
                </li>
              </ul>
            </div>
          </div>

          <div className={styles.divider} />

          <div className={styles.line}>
            <span>Course tuition</span>
            <span>{priceLabel}</span>
          </div>
          {course.pricing.originalAmount && (
            <div className={styles.line}>
              <span>Original price</span>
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