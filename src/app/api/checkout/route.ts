import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createRazorpayOrder, getRazorpayConfig } from "@/lib/payment";
import { getPublishedCourses } from "@/lib/course-utils";
import { applyCourseCoupon, getCourseCoupon } from "@/lib/course-coupons";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { courseId, provider = "razorpay", couponCode } = await request.json();
    if (provider !== "razorpay") {
      return NextResponse.json({ error: "Unsupported payment provider." }, { status: 400 });
    }
    if (couponCode !== undefined && couponCode !== null && typeof couponCode !== "string") {
      return NextResponse.json({ error: "Invalid coupon code." }, { status: 400 });
    }
    const jsonCourse = getPublishedCourses().find(
      (c) => c.id === courseId || c.slug === courseId
    );

    let dbCourse = await prisma.course.findFirst({
      where: {
        OR: [{ id: courseId }, ...(jsonCourse ? [{ slug: jsonCourse.slug }] : [])],
      },
    });

    if (!dbCourse && jsonCourse) {
      const cat = await prisma.courseCategory.upsert({
        where: { slug: jsonCourse.category },
        update: {},
        create: {
          name: jsonCourse.category,
          slug: jsonCourse.category,
        },
      });
      dbCourse = await prisma.course.create({
        data: {
          title: jsonCourse.title,
          slug: jsonCourse.slug,
          subtitle: jsonCourse.shortDescription,
          description: jsonCourse.description,
          learningObjectives: jsonCourse.learningOutcomes,
          priceUsd: Math.round(jsonCourse.pricing.amount * 100),
          durationLabel: jsonCourse.duration,
          imageUrl: jsonCourse.thumbnail,
          categoryId: cat.id,
          modules: {
            create: jsonCourse.modules.map((mod, mIdx) => ({
              title: mod.title,
              sortOrder: mIdx + 1,
              lessons: {
                create: mod.lessons.map((lesson, lIdx) => ({
                  title: lesson.title,
                  durationMinutes: parseInt(lesson.duration, 10) || 15,
                  isFreePreview: Boolean(lesson.isPreview),
                  sortOrder: lIdx + 1,
                })),
              },
            })),
          },
        },
      });
    } else if (dbCourse && jsonCourse) {
      const modCount = await prisma.courseModule.count({
        where: { courseId: dbCourse.id },
      });
      if (modCount === 0 && jsonCourse.modules.length > 0) {
        for (let mIdx = 0; mIdx < jsonCourse.modules.length; mIdx++) {
          const mod = jsonCourse.modules[mIdx];
          await prisma.courseModule.create({
            data: {
              courseId: dbCourse.id,
              title: mod.title,
              sortOrder: mIdx + 1,
              lessons: {
                create: mod.lessons.map((lesson, lIdx) => ({
                  title: lesson.title,
                  durationMinutes: parseInt(lesson.duration, 10) || 15,
                  isFreePreview: Boolean(lesson.isPreview),
                  sortOrder: lIdx + 1,
                })),
              },
            },
          });
        }
      }
    }

    if (!dbCourse) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
    const courseUrl = `${siteUrl}/dashboard/courses/${dbCourse.slug}`;
    const subtotalCents =
      dbCourse.discountPriceUsd !== null && dbCourse.discountPriceUsd < dbCourse.priceUsd
        ? dbCourse.discountPriceUsd
        : dbCourse.priceUsd;
    const coupon = couponCode ? getCourseCoupon(couponCode) : null;
    if (couponCode && !coupon) {
      return NextResponse.json({ error: "That coupon code is invalid or expired." }, { status: 400 });
    }
    const { totalCents: payableCents } = applyCourseCoupon(subtotalCents, coupon);

    if (payableCents <= 0) {
      const order = await prisma.order.create({
        data: {
          userId: session.userId,
          courseId: dbCourse.id,
          amountUsd: payableCents,
          status: "PAID",
        },
      });
      await prisma.enrollment.upsert({
        where: {
          userId_courseId: { userId: session.userId, courseId: dbCourse.id },
        },
        update: {},
        create: { userId: session.userId, courseId: dbCourse.id },
      });
      return NextResponse.json({ orderId: order.id, url: courseUrl });
    }

    const rzpConfig = getRazorpayConfig();
    if (!rzpConfig.isConfigured) {
      return NextResponse.json(
        { error: "Razorpay payment gateway is not configured." },
        { status: 503 }
      );
    }

    const order = await prisma.order.create({
      data: {
        userId: session.userId,
        courseId: dbCourse.id,
        amountUsd: payableCents,
        status: "PENDING",
      },
    });

    try {
      const rzpOrder = await createRazorpayOrder({
        amountCents: payableCents,
        currency: dbCourse.currency || "USD",
        receipt: order.id,
      });

      if (!rzpOrder) {
        throw new Error("Razorpay order could not be created.");
      }

      await prisma.payment.create({
        data: {
          orderId: order.id,
          amountUsd: payableCents,
          currency: (dbCourse.currency || "USD").toLowerCase(),
          status: "PENDING",
          provider: "razorpay",
          providerTransactionId: rzpOrder.id,
        },
      });

      return NextResponse.json({
        orderId: order.id,
        razorpayOrderId: rzpOrder.id,
        keyId: rzpConfig.keyId,
        amountCents: rzpOrder.amount,
        currency: rzpOrder.currency,
        url: `${courseUrl}?success=1`,
      });
    } catch (error) {
      await prisma.order.update({ where: { id: order.id }, data: { status: "FAILED" } });
      throw error;
    }
  } catch {
    return NextResponse.json(
      { error: "Unable to initiate checkout." },
      { status: 500 }
    );
  }
}
