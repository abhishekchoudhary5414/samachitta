import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { ensureMeetingForBooking } from "@/lib/meetings/service";
import { updateGoogleMeetEvent } from "@/lib/google/calendar";

const clockToMinutes = (value: string) => {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
};

const minutesToClock = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${String(hour12).padStart(2, "0")}:${String(mins).padStart(2, "0")} ${period}`;
};

const getDayOfWeek = (dateParam: string) =>
  new Date(`${dateParam}T12:00:00Z`).getUTCDay();

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(req.url);
    const dateParam =
      url.searchParams.get("date") || new Date().toISOString().slice(0, 10);
    const coachIdParam = url.searchParams.get("coachId") || "";

    const targetDate = new Date(dateParam);
    const nextDate = new Date(targetDate);
    nextDate.setDate(nextDate.getDate() + 1);

    const coaches = await prisma.lifeCoach.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        designation: true,
        user: { select: { name: true, timezone: true } },
      },
    });

    const activeAssignment = await prisma.coachStudentAssignment.findFirst({
      where: { studentId: session.userId, assignmentStatus: "ACTIVE" },
      include: { coach: { select: { id: true, user: { select: { name: true, timezone: true } } } } },
      orderBy: { updatedAt: "desc" },
    });

    const activeCoachId =
      coachIdParam ||
      activeAssignment?.coach.id ||
      coaches[0]?.id ||
      "";

    const [userBooking, bookedOnDate, coachAvailability] =
      await Promise.all([
        prisma.booking.findFirst({
          where: {
            OR: [{ userId: session.userId }, { guestEmail: session.email }],
            status: { not: "CANCELLED" },
          },
          orderBy: { createdAt: "desc" },
          include: { meeting: true, sessionType: true },
        }),
        prisma.booking.findMany({
          where: {
            scheduledDate: { gte: targetDate, lt: nextDate },
            status: { not: "CANCELLED" },
            ...(activeCoachId
              ? { notes: { contains: `coach:${activeCoachId}` } }
              : {}),
          },
          select: { scheduledTime: true },
        }),
        prisma.coachWeeklyAvailability.findFirst({
          where: {
            coachId: activeCoachId,
            dayOfWeek: getDayOfWeek(dateParam),
            isActive: true,
          },
        }),
      ]);

    const taken = new Set(bookedOnDate.map((b) => b.scheduledTime));
    const allSlots: string[] = [];

    if (coachAvailability) {
      const sessionMinutes = coachAvailability.sessionMinutes;
      const breakStart = coachAvailability.breakStartLocal
        ? clockToMinutes(coachAvailability.breakStartLocal)
        : null;
      const breakEnd = coachAvailability.breakEndLocal
        ? clockToMinutes(coachAvailability.breakEndLocal)
        : null;

      let cursor = clockToMinutes(coachAvailability.startLocal);
      const end = clockToMinutes(coachAvailability.endLocal);

      while (cursor + sessionMinutes <= end) {
        const inBreak = breakStart !== null && breakEnd !== null
          && cursor >= breakStart
          && cursor < breakEnd;

        if (!inBreak) {
          allSlots.push(minutesToClock(cursor));
        }
        cursor += sessionMinutes;
      }

      if (coachAvailability.maxSessions) {
        allSlots.splice(coachAvailability.maxSessions);
      }
    }

    const emptySlots = allSlots.filter((slot) => !taken.has(slot));

    return NextResponse.json({
      coaches,
      selectedCoachId: activeCoachId,
      booking: userBooking
        ? {
            bookingId: userBooking.id,
            scheduledDate: userBooking.scheduledDate.toISOString(),
            scheduledTime: userBooking.scheduledTime,
            timezone: userBooking.timezone,
            durationMinutes:
              (userBooking.meeting?.durationMinutes && userBooking.meeting.durationMinutes > 0
                ? userBooking.meeting.durationMinutes
                : userBooking.sessionType.durationMinutes && userBooking.sessionType.durationMinutes > 0
                  ? userBooking.sessionType.durationMinutes
                  : coachAvailability?.sessionMinutes && coachAvailability.sessionMinutes > 0
                    ? coachAvailability.sessionMinutes
                    : null),
            meetingStatus: userBooking.meeting?.meetingStatus || "PENDING",
            googleMeetUrl:
              userBooking.meeting?.googleMeetUrl ||
              userBooking.meetingUrl ||
              null,
            coachId: activeAssignment?.coach.id || null,
            coachName: activeAssignment?.coach.user.name || null,
          }
        : null,
      emptySlots,
    });
  } catch (error) {
    console.error("GET /api/customer/courses/[slug]/slot error:", error);
    return NextResponse.json(
      { error: "Failed to load session slots." },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await context.params;
    const { date, time, coachId, timezone = "America/New_York" } =
      await req.json();

    if (!date || !time) {
      return NextResponse.json(
        { error: "Date and time slot are required." },
        { status: 400 }
      );
    }

    const targetDate = new Date(date);
    const nextDate = new Date(targetDate);
    nextDate.setDate(nextDate.getDate() + 1);

    // Check if slot is empty for this coach
    const conflict = await prisma.booking.findFirst({
      where: {
        scheduledDate: { gte: targetDate, lt: nextDate },
        scheduledTime: time,
        status: { not: "CANCELLED" },
        ...(coachId ? { notes: { contains: `coach:${coachId}` } } : {}),
        NOT: {
          userId: session.userId,
          notes: { contains: `course:${slug}` },
        },
      },
    });

    if (conflict) {
      return NextResponse.json(
        { error: "This slot is already booked. Please choose another empty slot." },
        { status: 409 }
      );
    }

    const existingBooking = await prisma.booking.findFirst({
      where: {
        userId: session.userId,
        notes: { contains: `course:${slug}` },
        status: { not: "CANCELLED" },
      },
      include: { meeting: true, sessionType: true },
    });

    if (existingBooking) {
      const meetingStatus = existingBooking.meeting?.meetingStatus?.toUpperCase();
      if (meetingStatus === "COMPLETED" || meetingStatus === "CANCELLED") {
        return NextResponse.json(
          { error: "A completed or cancelled session cannot be rescheduled." },
          { status: 409 }
        );
      }

      await prisma.booking.update({
        where: { id: existingBooking.id },
        data: {
          scheduledDate: targetDate,
          scheduledTime: time,
          timezone,
        },
      });

      if (existingBooking.meeting?.googleEventId) {
        const startTime = new Date(targetDate);
        const endTime = new Date(
          startTime.getTime() +
            (existingBooking.meeting.durationMinutes || 45) * 60 * 1000
        );
        await updateGoogleMeetEvent({
          eventId: existingBooking.meeting.googleEventId,
          startTime,
          endTime,
          timezone,
        }).catch(() => {});

        await prisma.meeting.update({
          where: { id: existingBooking.meeting.id },
          data: {
            startTime,
            endTime,
            timezone,
            meetingStatus: "RESCHEDULED",
          },
        });
      } else {
        await ensureMeetingForBooking(existingBooking.id);
      }

      return NextResponse.json({ updated: true });
    }

    const defaultSessionType = await prisma.sessionType.findFirst({
      where: { isActive: true },
    });
    if (!defaultSessionType) {
      return NextResponse.json(
        { error: "No active session type configured." },
        { status: 400 }
      );
    }

    const created = await prisma.booking.create({
      data: {
        userId: session.userId,
        sessionTypeId: defaultSessionType.id,
        guestName: session.name,
        guestEmail: session.email,
        scheduledDate: targetDate,
        scheduledTime: time,
        timezone,
        notes: coachId ? `course:${slug}|coach:${coachId}` : `course:${slug}`,
        paymentStatus: "PAID",
      },
    });

    await ensureMeetingForBooking(created.id);
    return NextResponse.json({ created: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/customer/courses/[slug]/slot error:", error);
    return NextResponse.json(
      { error: "Failed to book or change slot." },
      { status: 500 }
    );
  }
}
