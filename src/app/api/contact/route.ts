import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { contactSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { phone, ...contact } = parsed.data;
    await prisma.contactMessage.create({
      data: {
        ...contact,
        message: phone ? `Phone: ${phone}\n\n${contact.message}` : contact.message,
      },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to send message." },
      { status: 500 }
    );
  }
}
