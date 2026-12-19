import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getPublishedCourses } from "@/lib/course-utils";
import { applyCourseCoupon } from "@/lib/course-coupons";
import { convertUsdCents, getUsdExchangeRate, isCurrencyCode } from "@/lib/currency";
import { prisma } from "@/lib/prisma";
import { getPaymentMinimumCents } from "@/lib/payment";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { courseSlug, couponCode, currency = "USD" } = await request.json();
    if (typeof courseSlug !== "string" || !isCurrencyCode(currency)) {
      return NextResponse.json({ error: "Course and a supported currency are required." }, { status: 400 });
    }
    if (couponCode !== undefined && couponCode !== null && typeof couponCode !== "string") {
      return NextResponse.json({ error: "Invalid coupon code." }, { status: 400 });
    }

    let coupon: {
      id: string;
      code: string;
      discountPercent: number;
      isActive: boolean;
      remainingUses: number | null;
    } | null = null;
    if (couponCode?.trim()) {
      coupon = await prisma.coupon.findUnique({
        where: { code: couponCode.trim().toUpperCase() },
        select: { id: true, code: true, discountPercent: true, isActive: true, remainingUses: true },
      });
      if (!coupon || !coupon.isActive || coupon.remainingUses === 0) {
        return NextResponse.json({ error: "That coupon code is invalid or expired." }, { status: 400 });
      }
      const priorRedemption = await prisma.couponRedemption.findUnique({
        where: { couponId_userId: { couponId: coupon.id, userId: session.userId } },
        select: { status: true },
      });
      if (priorRedemption) {
        return NextResponse.json(
          { error: priorRedemption.status === "PENDING" ? "This coupon is already reserved by a checkout in progress." : "You have already redeemed this coupon." },
          { status: 409 }
        );
      }
    }

    const dbCourse = await prisma.course.findUnique({
      where: { slug: courseSlug },
      select: { slug: true, isPublished: true, priceUsd: true, discountPriceUsd: true },
    });
    const jsonCourse = getPublishedCourses().find((course) => course.slug === courseSlug);

    if ((dbCourse && !dbCourse.isPublished) || (!dbCourse && !jsonCourse)) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const subtotalCents = dbCourse?.isPublished
      ? dbCourse.discountPriceUsd !== null && dbCourse.discountPriceUsd < dbCourse.priceUsd
        ? dbCourse.discountPriceUsd
        : dbCourse.priceUsd
      : Math.round((jsonCourse?.pricing.amount ?? 0) * 100);
    const exchangeRate = await getUsdExchangeRate(currency);
    const usdQuote = applyCourseCoupon(subtotalCents, coupon);
    const convertedSubtotal = convertUsdCents(subtotalCents, exchangeRate);
    const rawConvertedTotal = convertUsdCents(usdQuote.totalCents, exchangeRate);
    const convertedTotal = rawConvertedTotal < getPaymentMinimumCents(currency) ? 0 : rawConvertedTotal;
    const quote = {
      subtotalCents: convertedSubtotal,
      totalCents: convertedTotal,
      discountCents: Math.max(0, convertedSubtotal - convertedTotal),
    };

    return NextResponse.json({
      ...quote,
      currency,
      exchangeRate,
      couponCode: coupon?.code ?? null,
      discountPercent: coupon?.discountPercent ?? 0,
    });
  } catch {
    return NextResponse.json({ error: "Unable to validate coupon." }, { status: 500 });
  }
}
