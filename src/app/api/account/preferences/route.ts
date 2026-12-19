import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isCurrencyCode } from "@/lib/currency";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { currency } = await request.json();
    if (!isCurrencyCode(currency)) {
      return NextResponse.json({ error: "Choose a supported currency." }, { status: 400 });
    }

    const user = await prisma.user.update({
      where: { id: session.userId },
      data: { currency },
      select: { currency: true },
    });
    return NextResponse.json(user);
  } catch (error) {
    console.error("PATCH /api/account/preferences error:", error);
    return NextResponse.json({ error: "Unable to save account preferences." }, { status: 500 });
  }
}
