"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BadgePercent, Copy, Loader2, Plus, Tag, Trash2 } from "lucide-react";
import styles from "./CouponManagement.module.css";

type CouponRow = {
  id: string;
  code: string;
  discountPercent: number;
  maxUses: number | null;
  usageCount: number;
  reservedUses: number;
  remainingUses: number | null;
  isActive: boolean;
  createdAt: string;
};

export default function CouponManagement() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [code, setCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState("10");
  const [maxUses, setMaxUses] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadCoupons = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/coupons", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load coupons.");
      setCoupons(data.coupons);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load coupons.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadCoupons);
  }, [loadCoupons]);

  const createCoupon = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, discountPercent, maxUses }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create coupon.");
      setCoupons((current) => [data.coupon, ...current]);
      setCode("");
      setDiscountPercent("10");
      setMaxUses("");
      setMessage("Coupon created and ready to use.");
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create coupon.");
    } finally {
      setSaving(false);
    }
  };

  const toggleCoupon = async (coupon: CouponRow) => {
    setError("");
    const response = await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: coupon.id, isActive: !coupon.isActive }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Unable to update coupon.");
      return;
    }
    setCoupons((current) => current.map((item) => item.id === coupon.id ? data.coupon : item));
  };

  const deleteCoupon = async (coupon: CouponRow) => {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;
    setError("");
    const response = await fetch("/api/admin/coupons", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: coupon.id }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Unable to delete coupon.");
      return;
    }
    setCoupons((current) => current.filter((item) => item.id !== coupon.id));
  };

  const copyCode = async (couponCode: string) => {
    await navigator.clipboard.writeText(couponCode);
    setMessage(`${couponCode} copied.`);
  };

  return (
    <section className={styles.wrap}>
      <header className={styles.heading}>
        <div className={styles.headingIcon}><BadgePercent size={22} aria-hidden="true" /></div>
        <div>
          <p className={styles.eyebrow}>Promotions</p>
          <h1>Coupon codes</h1>
          <p>Create discounts and cap how many customers can redeem each code.</p>
        </div>
      </header>

      <form className={styles.createCard} onSubmit={createCoupon}>
        <div className={styles.cardTitle}>
          <span className={styles.titleIcon}><Plus size={18} aria-hidden="true" /></span>
          <div><h2>Create a coupon</h2><p>Set a percent off and optional redemption limit.</p></div>
        </div>
        <div className={styles.fields}>
          <label className={styles.field}>
            <span>Coupon code</span>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder="e.g. PEACE20"
              minLength={3}
              maxLength={32}
              pattern="[A-Za-z0-9_-]{3,32}"
              required
            />
          </label>
          <label className={styles.field}>
            <span>Discount (%)</span>
            <input
              type="number"
              min={1}
              max={100}
              step={1}
              value={discountPercent}
              onChange={(event) => setDiscountPercent(event.target.value)}
              required
            />
          </label>
          <label className={styles.field}>
            <span>Maximum redemptions</span>
            <input
              type="number"
              min={1}
              max={1000000}
              step={1}
              value={maxUses}
              onChange={(event) => setMaxUses(event.target.value)}
              placeholder="Unlimited"
            />
          </label>
          <button className={styles.createButton} type="submit" disabled={saving}>
            {saving ? <Loader2 className={styles.spinner} size={17} /> : <Plus size={17} />}
            Create coupon
          </button>
        </div>
        <p className={styles.hint}>A redemption is counted after payment is completed. Pending checkouts temporarily reserve a limited redemption.</p>
        {message && <p className={styles.success} role="status">{message}</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </form>

      <div className={styles.listHeading}>
        <div><h2>Your coupons</h2><p>{coupons.length} total</p></div>
        <button
          type="button"
          className={styles.refresh}
          onClick={() => {
            setLoading(true);
            void loadCoupons();
          }}
          disabled={loading}
        >
          {loading ? <Loader2 className={styles.spinner} size={16} /> : "Refresh"}
        </button>
      </div>

      {loading ? (
        <div className={styles.empty}><Loader2 className={styles.spinner} size={22} /> Loading coupons…</div>
      ) : coupons.length === 0 ? (
        <div className={styles.empty}><Tag size={22} /><span>No coupons created yet.</span></div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead><tr><th>Code</th><th>Discount</th><th>Redemptions</th><th>Available</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {coupons.map((coupon) => (
                <tr key={coupon.id}>
                  <td>
                    <button className={styles.codeButton} type="button" onClick={() => void copyCode(coupon.code)} title="Copy coupon code">
                      <strong>{coupon.code}</strong><Copy size={14} aria-hidden="true" />
                    </button>
                  </td>
                  <td><span className={styles.discount}>{coupon.discountPercent}% off</span></td>
                  <td>
                    <strong>{coupon.usageCount}</strong> / {coupon.maxUses ?? "∞"}
                    {coupon.reservedUses > 0 && <small className={styles.reserved}>+{coupon.reservedUses} pending</small>}
                  </td>
                  <td>{coupon.remainingUses ?? "Unlimited"}</td>
                  <td><span className={`${styles.status} ${coupon.isActive ? styles.active : styles.inactive}`}>{coupon.isActive ? "Active" : "Paused"}</span></td>
                  <td>
                    <div className={styles.actions}>
                      <button type="button" className={styles.toggle} onClick={() => void toggleCoupon(coupon)}>{coupon.isActive ? "Pause" : "Activate"}</button>
                      <button type="button" className={styles.delete} onClick={() => void deleteCoupon(coupon)} aria-label={`Delete ${coupon.code}`}><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
