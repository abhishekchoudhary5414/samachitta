import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { ensureMeetingForBooking } from "@/lib/meetings/service";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [bookings, sessionTypes] = await Promise.all([
      prisma.booking.findMany({
        orderBy: { scheduledDate: "desc" },
        include: {
          sessionType: { select: { name: true, durationMinutes: true } },
          meeting: true,
        },
      }),
      prisma.sessionType.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, durationMinutes: true },
      }),
    ]);

    const rows = bookings.map((b) => ({
      bookingId: b.id,
      customerName: b.guestName,
      customerEmail: b.guestEmail,
      sessionName: b.sessionType.name,
      bookingDate: b.createdAt.toISOString(),
      scheduledDate: b.scheduledDate.toISOString(),
      scheduledTime: b.scheduledTime,
      timezone: b.timezone,
      durationMinutes:
        b.meeting?.durationMinutes || b.sessionType.durationMinutes,
      paymentStatus: b.paymentStatus,
      meetingStatus: b.meeting?.meetingStatus || "PENDING",
      googleMeetUrl: b.meeting?.googleMeetUrl || b.meetingUrl || null,
      googleEventId: b.meeting?.googleEventId || null,
      lastError: b.meeting?.lastError || null,
    }));

    return NextResponse.json({
      meetings: rows,
      sessionTypes,
      summary: {
        total: rows.length,
        upcoming: rows.filter(
          (r) =>
            r.meetingStatus === "SCHEDULED" || r.meetingStatus === "RESCHEDULED"
        ).length,
        completed: rows.filter((r) => r.meetingStatus === "COMPLETED").length,
        cancelled: rows.filter((r) => r.meetingStatus === "CANCELLED").length,
      },
    });
  } catch (error) {
    console.error("GET /api/admin/meetings error:", error);
    return NextResponse.json(
      { error: "Failed to load sessions and meetings." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const {
      sessionTypeId,
      guestName,
      guestEmail,
      scheduledDate,
      scheduledTime,
      timezone = "America/New_York",
    } = body;

    if (!sessionTypeId || !guestName || !guestEmail || !scheduledDate || !scheduledTime) {
      return NextResponse.json(
        { error: "All session fields are required." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: String(guestEmail).trim().toLowerCase() },
      select: { id: true },
    });

    const booking = await prisma.booking.create({
      data: {
        userId: user?.id || null,
        sessionTypeId,
        guestName: String(guestName).trim(),
        guestEmail: String(guestEmail).trim().toLowerCase(),
        scheduledDate: new Date(scheduledDate),
        scheduledTime: String(scheduledTime).trim(),
        timezone,
        paymentStatus: "PAID",
      },
    });

    const meeting = await ensureMeetingForBooking(booking.id);
    return NextResponse.json({ booking, meeting }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/meetings error:", error);
    return NextResponse.json(
      { error: "Failed to schedule session." },
      { status: 500 }
    );
  }
}
