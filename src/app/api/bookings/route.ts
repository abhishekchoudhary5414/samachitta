import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { bookingSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = bookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking details" },
        { status: 400 }
      );
    }

    const session = await getSession();
    const {
      sessionTypeId,
      guestName,
      guestEmail,
      scheduledDate,
      scheduledTime,
      timezone,
      notes,
    } = parsed.data;

    const roomCode = crypto.randomBytes(6).toString("hex");
    const meetingUrl = `https://meet.jit.si/samachitta-${roomCode}`;

    const booking = await prisma.booking.create({
      data: {
        userId: session?.userId || null,
        sessionTypeId,
        guestName,
        guestEmail,
        scheduledDate: new Date(scheduledDate),
        scheduledTime,
        timezone,
        notes: notes || null,
        meetingUrl,
      },
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create booking." },
      { status: 500 }
    );
  }
}
