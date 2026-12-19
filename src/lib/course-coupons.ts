export type CourseCoupon = {
  code: string;
  discountPercent: number;
};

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
