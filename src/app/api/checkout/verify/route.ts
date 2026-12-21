import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getRazorpayConfig } from "@/lib/payment";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = await request.json();

    if (
      !orderId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return NextResponse.json(
        { error: "Missing payment verification details." },
        { status: 400 }
      );
    }

    const { keySecret, isConfigured } = getRazorpayConfig();
    if (!isConfigured) {
      return NextResponse.json(
        { error: "Payment gateway is not configured." },
        { status: 503 }
      );
    }

    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expected = Buffer.from(expectedSignature, "hex");
    const received = Buffer.from(razorpay_signature, "hex");
    if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
      return NextResponse.json(
        { error: "Invalid payment signature." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: session.userId },
      include: { payments: true, course: { select: { id: true, slug: true } } },
    });

    if (!order || !order.courseId || !order.course) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (order.status === "PAID") {
      const paidPayment = order.payments.find((item) => item.status === "PAID");
      return NextResponse.json({
        verified: true,
        analytics: {
          transactionId: order.id,
          courseId: order.course.id,
          courseSlug: order.course.slug,
          currency: paidPayment?.currency || order.currency,
          value: (paidPayment?.amountUsd ?? order.amountUsd) / 100,
        },
      });
    }

    const payment = order.payments.find(
      (item) =>
        item.provider === "razorpay" &&
        item.providerTransactionId === razorpay_order_id &&
        item.currency.toUpperCase() === order.currency.toUpperCase()
    );
    if (!payment || order.status !== "PENDING") {
      return NextResponse.json({ error: "Payment order does not match." }, { status: 400 });
    }

    const keyId =
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
      process.env.RAZORPAY_KEY_ID?.trim() ||
      "";
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const gatewayResponse = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpay_payment_id)}`,
      { headers: { Authorization: `Basic ${auth}` }, cache: "no-store" }
    );
    if (!gatewayResponse.ok) {
      return NextResponse.json({ error: "Unable to confirm payment with Razorpay." }, { status: 502 });
    }

    const gatewayPayment = (await gatewayResponse.json()) as {
      order_id?: string;
      amount?: number;
      currency?: string;
      status?: string;
    };
    if (
      gatewayPayment.order_id !== razorpay_order_id ||
      gatewayPayment.amount !== payment.amountUsd ||
      gatewayPayment.currency?.toLowerCase() !== payment.currency.toLowerCase() ||
      gatewayPayment.currency?.toUpperCase() !== order.currency.toUpperCase() ||
      gatewayPayment.status !== "captured"
    ) {
      return NextResponse.json({ error: "Payment has not been captured." }, { status: 400 });
    }

    const courseId = order.courseId;

    await prisma.$transaction(async (tx) => {
      const claimedOrder = await tx.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: { status: "PAID" },
      });
      if (!claimedOrder.count) return;

      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "PAID", providerTransactionId: razorpay_payment_id },
      });
      if (order.couponId) {
        await tx.coupon.updateMany({
          where: { id: order.couponId, reservedUses: { gt: 0 } },
          data: { reservedUses: { decrement: 1 }, usageCount: { increment: 1 } },
        });
        await tx.couponRedemption.updateMany({
          where: { orderId: order.id, status: "PENDING" },
          data: { status: "PAID" },
        });
      }
      await tx.enrollment.upsert({
        where: {
          userId_courseId: { userId: session.userId, courseId },
        },
        update: {},
        create: { userId: session.userId, courseId },
      });
    });

    return NextResponse.json({
      verified: true,
      analytics: {
        transactionId: order.id,
        courseId: order.course.id,
        courseSlug: order.course.slug,
        currency: payment.currency,
        value: payment.amountUsd / 100,
      },
    });
  } catch (error) {
    console.error("POST /api/checkout/verify error:", error);
    return NextResponse.json(
      { error: "Payment verification failed." },
      { status: 500 }
    );
  }
}
