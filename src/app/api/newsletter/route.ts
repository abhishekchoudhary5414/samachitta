import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { newsletterSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    const name = typeof body.name === "string" ? body.name.trim() : null;
    const phone = typeof body.phone === "string" ? body.phone.trim() : null;
    const country = typeof body.country === "string" ? body.country.trim() : null;
    const service = typeof body.service === "string" ? body.service.trim() : null;

    await prisma.newsletterSubscriber.upsert({
      where: { email: parsed.data.email },
      update: {
        isActive: true,
        ...(name ? { name } : {}),
        ...(phone ? { phone } : {}),
        ...(country ? { country } : {}),
        ...(service ? { service } : {}),
      },
      create: {
        email: parsed.data.email,
        name,
        phone,
        country,
        service,
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to subscribe." },
      { status: 500 }
    );
  }
}
