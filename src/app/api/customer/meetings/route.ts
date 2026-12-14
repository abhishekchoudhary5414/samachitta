import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const bookings = await prisma.booking.findMany({
      where: { userId: session.userId },
      orderBy: { scheduledDate: "desc" },
      include: {
        sessionType: { select: { name: true, durationMinutes: true } },
        meeting: true,
      },
    });

    return NextResponse.json({
      sessions: bookings.map((b) => ({
        bookingId: b.id,
        sessionName: b.sessionType.name,
        scheduledDate: b.scheduledDate.toISOString(),
        scheduledTime: b.scheduledTime,
        timezone: b.timezone,
        durationMinutes:
          b.meeting?.durationMinutes || b.sessionType.durationMinutes,
        instructor: "Samachitta Meditation Expert",
        meetingStatus: b.meeting?.meetingStatus || "PENDING",
        googleMeetUrl: b.meeting?.googleMeetUrl || b.meetingUrl || null,
        startTime: b.meeting?.startTime?.toISOString() || b.scheduledDate.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/customer/meetings error:", error);
    return NextResponse.json(
      { error: "Failed to load your sessions." },
      { status: 500 }
    );
  }
}
