import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { newsletterSchema } from "@/lib/validation";
import { isPhoneCountryCode, normalizePhoneNumber } from "@/lib/phone";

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
    const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
    const rawCountry = typeof body.country === "string" ? body.country.trim() : "";
    if (rawCountry && !isPhoneCountryCode(rawCountry)) {
      return NextResponse.json({ error: "Select a valid phone country." }, { status: 400 });
    }
    const phone = rawPhone ? normalizePhoneNumber(rawPhone, rawCountry || undefined) : null;
    if (rawPhone && !phone) {
      return NextResponse.json({ error: "Enter a valid phone number for the selected country." }, { status: 400 });
    }
    const country = rawCountry ? rawCountry.toUpperCase() : null;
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
