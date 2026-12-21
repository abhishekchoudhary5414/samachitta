import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createRazorpayOrder, getPaymentMinimumCents, getRazorpayConfig } from "@/lib/payment";
import { getPublishedCourses } from "@/lib/course-utils";
import { applyCourseCoupon } from "@/lib/course-coupons";
import { convertUsdCents, getUsdExchangeRate, isCurrencyCode } from "@/lib/currency";
import { SITE_URL } from "@/lib/seo/config";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { courseId, provider = "razorpay", couponCode, currency = "USD" } = await request.json();
    if (provider !== "razorpay") {
      return NextResponse.json({ error: "Unsupported payment provider." }, { status: 400 });
    }
    if (couponCode !== undefined && couponCode !== null && typeof couponCode !== "string") {
      return NextResponse.json({ error: "Invalid coupon code." }, { status: 400 });
    }
    if (!isCurrencyCode(currency)) {
      return NextResponse.json({ error: "Unsupported checkout currency." }, { status: 400 });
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

    const courseUrl = `${SITE_URL}/dashboard/courses/${dbCourse.slug}`;
    const subtotalCents =
      dbCourse.discountPriceUsd !== null && dbCourse.discountPriceUsd < dbCourse.priceUsd
        ? dbCourse.discountPriceUsd
        : dbCourse.priceUsd;
    const coupon = couponCode
      ? await prisma.coupon.findUnique({
          where: { code: couponCode.trim().toUpperCase() },
        })
      : null;
    if (couponCode && (!coupon || !coupon.isActive || coupon.remainingUses === 0)) {
      return NextResponse.json({ error: "That coupon code is invalid or has no uses remaining." }, { status: 400 });
    }
    const exchangeRate = await getUsdExchangeRate(currency);
    const { totalCents: payableUsdCents } = applyCourseCoupon(subtotalCents, coupon);
    const payableCents = convertUsdCents(payableUsdCents, exchangeRate);

    if (payableCents < getPaymentMinimumCents(currency)) {
      const order = await prisma.$transaction(async (tx) => {
        if (coupon) {
          const reserved = await tx.coupon.updateMany({
            where: {
              id: coupon.id,
              isActive: true,
              OR: [{ remainingUses: null }, { remainingUses: { gt: 0 } }],
            },
            data: {
              reservedUses: { increment: 1 },
              ...(coupon.remainingUses === null ? {} : { remainingUses: { decrement: 1 } }),
            },
          });
          if (!reserved.count) throw new Error("Coupon has no uses remaining.");
        }

        const createdOrder = await tx.order.create({
          data: {
            userId: session.userId,
            courseId: dbCourse.id,
            couponId: coupon?.id,
            amountUsd: payableUsdCents,
            currency,
            status: "PAID",
          },
        });

        if (coupon) {
          await tx.couponRedemption.create({
            data: {
              couponId: coupon.id,
              userId: session.userId,
              orderId: createdOrder.id,
              status: "PAID",
            },
          });
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { reservedUses: { decrement: 1 }, usageCount: { increment: 1 } },
          });
        }

        await tx.enrollment.upsert({
          where: { userId_courseId: { userId: session.userId, courseId: dbCourse.id } },
          update: {},
          create: { userId: session.userId, courseId: dbCourse.id },
        });
        return createdOrder;
      });
      return NextResponse.json({
        orderId: order.id,
        url: courseUrl,
        analytics: { transactionId: order.id, courseId: dbCourse.id, courseSlug: dbCourse.slug, currency, value: 0 },
      });
    }

    const rzpConfig = getRazorpayConfig();
    if (!rzpConfig.isConfigured) {
      return NextResponse.json(
        { error: "Razorpay payment gateway is not configured." },
        { status: 503 }
      );
    }

    const order = await prisma.$transaction(async (tx) => {
      if (coupon) {
        const reserved = await tx.coupon.updateMany({
          where: {
            id: coupon.id,
            isActive: true,
            OR: [{ remainingUses: null }, { remainingUses: { gt: 0 } }],
          },
          data: {
            reservedUses: { increment: 1 },
            ...(coupon.remainingUses === null ? {} : { remainingUses: { decrement: 1 } }),
          },
        });
        if (!reserved.count) throw new Error("Coupon has no uses remaining.");
      }

      const createdOrder = await tx.order.create({
        data: {
          userId: session.userId,
          courseId: dbCourse.id,
          couponId: coupon?.id,
          amountUsd: payableUsdCents,
          currency,
          status: "PENDING",
        },
      });

      if (coupon) {
        await tx.couponRedemption.create({
          data: {
            couponId: coupon.id,
            userId: session.userId,
            orderId: createdOrder.id,
          },
        });
      }
      return createdOrder;
    });

    try {
      const rzpOrder = await createRazorpayOrder({
        amountCents: payableCents,
        currency,
        receipt: order.id,
      });

      if (!rzpOrder) {
        throw new Error("Razorpay order could not be created.");
      }

      await prisma.payment.create({
        data: {
          orderId: order.id,
          amountUsd: payableCents,
          currency: currency.toLowerCase(),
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
      await prisma.$transaction(async (tx) => {
        const failed = await tx.order.updateMany({
          where: { id: order.id, status: "PENDING" },
          data: { status: "FAILED" },
        });
        if (failed.count && coupon) {
          await tx.couponRedemption.deleteMany({
            where: { orderId: order.id, status: "PENDING" },
          });
          await tx.coupon.updateMany({
            where: { id: coupon.id, reservedUses: { gt: 0 } },
            data: {
              reservedUses: { decrement: 1 },
              ...(coupon.maxUses === null ? {} : { remainingUses: { increment: 1 } }),
            },
          });
        }
      });
      throw error;
    }
  } catch (error) {
    console.error("POST /api/checkout error:", error);
    if (error instanceof Error && error.message === "Coupon has no uses remaining.") {
      return NextResponse.json({ error: "That coupon has no uses remaining." }, { status: 409 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "You have already redeemed this coupon." }, { status: 409 });
    }
    return NextResponse.json(
      { error: "Unable to initiate checkout." },
      { status: 500 }
    );
  }
}
