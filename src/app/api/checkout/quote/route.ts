import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getPublishedCourses } from "@/lib/course-utils";
import { applyCourseCoupon, getCourseCoupon } from "@/lib/course-coupons";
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

    const coupon = getCourseCoupon(couponCode);
    if (!coupon) {
      return NextResponse.json({ error: "That coupon code is invalid or expired." }, { status: 400 });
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
