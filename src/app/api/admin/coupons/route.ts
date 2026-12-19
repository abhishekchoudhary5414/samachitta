import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const session = await getSession();
  return session?.role === "ADMIN";
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      code: true,
      discountPercent: true,
      maxUses: true,
      usageCount: true,
      reservedUses: true,
      remainingUses: true,
      isActive: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ coupons });
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const discountPercent = Number(body.discountPercent);
    const maxUses = body.maxUses === "" || body.maxUses === null || body.maxUses === undefined
      ? null
      : Number(body.maxUses);

    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
      return NextResponse.json({ error: "Use 3–32 letters, numbers, hyphens, or underscores." }, { status: 400 });
    }
    if (!Number.isInteger(discountPercent) || discountPercent < 1 || discountPercent > 100) {
      return NextResponse.json({ error: "Discount must be a whole number from 1 to 100." }, { status: 400 });
    }
    if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 1_000_000)) {
      return NextResponse.json({ error: "Maximum uses must be a positive whole number or unlimited." }, { status: 400 });
    }

    const coupon = await prisma.coupon.create({
      data: {
        code,
        discountPercent,
        maxUses,
        remainingUses: maxUses,
      },
    });
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "A coupon with this code already exists." }, { status: 409 });
    }
    console.error("POST /api/admin/coupons error:", error);
    return NextResponse.json({ error: "Unable to create coupon." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    if (typeof body.id !== "string" || typeof body.isActive !== "boolean") {
      return NextResponse.json({ error: "Coupon ID and active status are required." }, { status: 400 });
    }
    const coupon = await prisma.coupon.update({
      where: { id: body.id },
      data: { isActive: body.isActive },
    });
    return NextResponse.json({ coupon });
  } catch (error) {
    console.error("PATCH /api/admin/coupons error:", error);
    return NextResponse.json({ error: "Unable to update coupon." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await request.json();
    if (typeof id !== "string") {
      return NextResponse.json({ error: "Coupon ID is required." }, { status: 400 });
    }
    await prisma.coupon.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/admin/coupons error:", error);
    return NextResponse.json({ error: "Unable to delete coupon." }, { status: 500 });
  }
}
