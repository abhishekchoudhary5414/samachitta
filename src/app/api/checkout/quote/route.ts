import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getPublishedCourses } from "@/lib/course-utils";
import { applyCourseCoupon } from "@/lib/course-coupons";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { courseSlug, couponCode } = await request.json();
    if (typeof courseSlug !== "string" || typeof couponCode !== "string") {
      return NextResponse.json({ error: "Course and coupon code are required." }, { status: 400 });
    }

    const coupon = await prisma.coupon.findUnique({
      where: { code: couponCode.trim().toUpperCase() },
      select: {
        id: true,
        code: true,
        discountPercent: true,
        isActive: true,
        remainingUses: true,
      },
    });
    if (!coupon || !coupon.isActive || coupon.remainingUses === 0) {
      return NextResponse.json({ error: "That coupon code is invalid or expired." }, { status: 400 });
    }
    const priorRedemption = await prisma.couponRedemption.findUnique({
      where: {
        couponId_userId: { couponId: coupon.id, userId: session.userId },
      },
      select: { status: true },
    });
    if (priorRedemption) {
      return NextResponse.json(
        { error: priorRedemption.status === "PENDING" ? "This coupon is already reserved by a checkout in progress." : "You have already redeemed this coupon." },
        { status: 409 }
      );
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
    const quote = applyCourseCoupon(subtotalCents, coupon);

    return NextResponse.json({
      ...quote,
      couponCode: coupon.code,
      discountPercent: coupon.discountPercent,
    });
  } catch {
    return NextResponse.json({ error: "Unable to validate coupon." }, { status: 500 });
  }
}
