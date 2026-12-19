import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { orderId } = await request.json();
    if (typeof orderId !== "string") {
      return NextResponse.json({ error: "Order ID is required." }, { status: 400 });
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: session.userId, status: "PENDING" },
      select: { id: true, couponId: true },
    });
    if (!order) return NextResponse.json({ cancelled: true });

    await prisma.$transaction(async (tx) => {
      const claimed = await tx.order.updateMany({
        where: { id: order.id, userId: session.userId, status: "PENDING" },
        data: { status: "FAILED" },
      });
      if (!claimed.count) return;

      await tx.payment.updateMany({
        where: { orderId: order.id, status: "PENDING" },
        data: { status: "FAILED" },
      });
      await tx.couponRedemption.deleteMany({
        where: { orderId: order.id, status: "PENDING" },
      });

      if (order.couponId) {
        const coupon = await tx.coupon.findUnique({
          where: { id: order.couponId },
          select: { maxUses: true },
        });
        if (coupon) {
          await tx.coupon.updateMany({
            where: { id: order.couponId, reservedUses: { gt: 0 } },
            data: {
              reservedUses: { decrement: 1 },
              ...(coupon.maxUses === null ? {} : { remainingUses: { increment: 1 } }),
            },
          });
        }
      }
    });

    return NextResponse.json({ cancelled: true });
  } catch (error) {
    console.error("POST /api/checkout/cancel error:", error);
    return NextResponse.json({ error: "Unable to cancel checkout." }, { status: 500 });
  }
}
