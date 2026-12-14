import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { stripe } from "@/lib/payment";
import { getPublishedCourses } from "@/lib/course-utils";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { courseId, provider = "stripe" } = await request.json();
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

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    const order = await prisma.order.create({
      data: {
        userId: session.userId,
        courseId: dbCourse.id,
        amountUsd: dbCourse.priceUsd,
        status:
          provider === "stripe" && stripe
            ? "PENDING"
            : provider === "razorpay" && process.env.RAZORPAY_KEY_ID
              ? "PENDING"
              : "PAID",
      },
    });

    if (dbCourse.priceUsd <= 0) {
      await prisma.order.update({
        where: { id: order.id },
        data: { status: "PAID" },
      });
      await prisma.enrollment.upsert({
        where: {
          userId_courseId: { userId: session.userId, courseId: dbCourse.id },
        },
        update: {},
        create: { userId: session.userId, courseId: dbCourse.id },
      });
      return NextResponse.json({
        url: `${siteUrl}/dashboard/courses/${dbCourse.slug}`,
      });
    }

    if (provider === "razorpay") {
      if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        await prisma.enrollment.upsert({
          where: {
            userId_courseId: { userId: session.userId, courseId: dbCourse.id },
          },
          update: {},
          create: { userId: session.userId, courseId: dbCourse.id },
        });
        return NextResponse.json({
          url: `${siteUrl}/dashboard/courses/${dbCourse.slug}`,
        });
      }

      const auth = Buffer.from(
        `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
      ).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: dbCourse.priceUsd,
          currency: "USD",
          receipt: order.id,
        }),
      });
      const rzpOrder = await rzpRes.json();
      return NextResponse.json({
        razorpayOrderId: rzpOrder.id,
        amount: dbCourse.priceUsd,
        currency: "USD",
        keyId: process.env.RAZORPAY_KEY_ID,
      });
    }

    if (!stripe) {
      await prisma.enrollment.upsert({
        where: {
          userId_courseId: { userId: session.userId, courseId: dbCourse.id },
        },
        update: {},
        create: { userId: session.userId, courseId: dbCourse.id },
      });
      return NextResponse.json({
        url: `${siteUrl}/dashboard/courses/${dbCourse.slug}`,
      });
    }

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: session.email,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: dbCourse.title,
              description: dbCourse.subtitle || undefined,
            },
            unit_amount: dbCourse.priceUsd,
          },
          quantity: 1,
        },
      ],
      metadata: {
        orderId: order.id,
        userId: session.userId,
        courseId: dbCourse.id,
      },
      success_url: `${siteUrl}/dashboard/courses/${dbCourse.slug}?success=1`,
      cancel_url: `${siteUrl}/courses/${dbCourse.slug}?canceled=1`,
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: checkoutSession.id },
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch {
    return NextResponse.json(
      { error: "Unable to initiate checkout." },
      { status: 500 }
    );
  }
}
