import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { orderId } = await req.json();
    if (!orderId) {
      return NextResponse.json({ error: "Order ID required." }, { status: 400 });
    }

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (order.status !== "PAID") {
      return NextResponse.json(
        { error: "Only PAID orders can be refunded." },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { status: "REFUNDED" },
      });
      if (order.courseId) {
        await tx.enrollment.deleteMany({
          where: { userId: order.userId, courseId: order.courseId },
        });
      }
    });

    return NextResponse.json({ refunded: true });
  } catch (error) {
    console.error("POST /api/admin/orders/refund error:", error);
    return NextResponse.json(
      { error: "Failed to process refund." },
      { status: 500 }
    );
  }
}
