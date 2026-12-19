export type CourseCoupon = {
  code: string;
  discountPercent: number;
};

/**
 * Configure coupons with COURSE_COUPONS='{"WELCOME10":10,"PEACE20":20}'.
 * Values are percentage discounts from 1 to 100 and codes are case-insensitive.
 */
export function getCourseCoupon(code: unknown): CourseCoupon | null {
  if (typeof code !== "string" || !code.trim()) return null;

  const normalizedCode = code.trim().toUpperCase();
  const configuredCoupons = process.env.COURSE_COUPONS;
  if (!configuredCoupons) return null;

  try {
    const coupons = JSON.parse(configuredCoupons) as Record<string, unknown>;
    const match = Object.entries(coupons).find(
      ([couponCode]) => couponCode.trim().toUpperCase() === normalizedCode
    );
    if (!match) return null;

    const discountPercent = Number(match[1]);
    if (!Number.isFinite(discountPercent) || discountPercent <= 0 || discountPercent > 100) {
      return null;
    }

    return { code: normalizedCode, discountPercent };
  } catch {
    return null;
  }
}

export function applyCourseCoupon(subtotalCents: number, coupon: CourseCoupon | null) {
  const discountCents = coupon
    ? Math.min(subtotalCents, Math.round((subtotalCents * coupon.discountPercent) / 100))
    : 0;

  return {
    subtotalCents,
    discountCents,
    totalCents: Math.max(0, subtotalCents - discountCents),
  };
}
