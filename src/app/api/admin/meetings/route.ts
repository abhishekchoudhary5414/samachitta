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

    const [bookings, sessionTypes, activeCoaches] = await Promise.all([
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
      prisma.lifeCoach.findMany({
        where: { status: "ACTIVE" },
        include: {
          user: { select: { name: true, timezone: true } },
          weeklyAvailability: { where: { isActive: true } },
          unavailableDates: true,
        },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    const userIds = Array.from(
      new Set(bookings.map((b) => b.userId).filter(Boolean) as string[])
    );
    const [enrollments, progressRows, assignments] = await Promise.all([
      userIds.length > 0
        ? prisma.enrollment.findMany({
            where: { userId: { in: userIds } },
            include: {
              course: {
                include: {
                  modules: {
                    orderBy: { sortOrder: "asc" },
                    include: { lessons: { orderBy: { sortOrder: "asc" } } },
                  },
                },
              },
            },
          })
        : Promise.resolve([]),
      userIds.length > 0
        ? prisma.lessonProgress.findMany({
            where: { userId: { in: userIds }, completed: true },
            select: { userId: true, lessonId: true },
          })
        : Promise.resolve([]),
      userIds.length > 0
        ? prisma.coachStudentAssignment.findMany({
            where: { studentId: { in: userIds }, assignmentStatus: "ACTIVE" },
            include: { coach: { include: { user: { select: { name: true } } } } },
          })
        : Promise.resolve([]),
    ]);

    const coachByStudent = new Map(
      assignments.map((a) => [
        a.studentId,
        { id: a.coachId, name: a.coach.user.name },
      ])
    );

    const completedSet = new Set(
      progressRows.map((p) => `${p.userId}:${p.lessonId}`)
    );

    const rows = bookings.flatMap((b) => {
      const userEnrollments = b.userId
        ? enrollments.filter((e) => e.userId === b.userId)
        : [];
      const allLessons = userEnrollments.flatMap((e) =>
        e.course.modules.flatMap((m) => m.lessons)
      );

      if (allLessons.length === 0) {
        return [
          {
            bookingId: b.id,
            customerName: b.guestName,
            customerEmail: b.guestEmail,
            coachId: b.userId ? coachByStudent.get(b.userId)?.id || null : null,
            coachName: b.userId ? coachByStudent.get(b.userId)?.name || "Unassigned" : "Unassigned",
            sessionName: b.sessionType.name,
            notes: b.notes || null,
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
          },
        ];
      }

      return allLessons.map((lesson, idx) => {
        const d = new Date(b.scheduledDate);
        if (idx > 0) d.setDate(d.getDate() + idx);
        const isDone = b.userId
          ? completedSet.has(`${b.userId}:${lesson.id}`)
          : false;
        return {
          bookingId: `${b.id}__${lesson.id}`,
          customerName: b.guestName,
          customerEmail: b.guestEmail,
          coachId: b.userId ? coachByStudent.get(b.userId)?.id || null : null,
          coachName: b.userId ? coachByStudent.get(b.userId)?.name || "Unassigned" : "Unassigned",
          sessionName: lesson.title,
          notes: lesson.description || null,
          bookingDate: b.createdAt.toISOString(),
          scheduledDate: d.toISOString(),
          scheduledTime: b.scheduledTime,
          timezone: b.timezone,
          durationMinutes:
            lesson.durationMinutes ||
            b.meeting?.durationMinutes ||
            b.sessionType.durationMinutes,
          paymentStatus: b.paymentStatus,
          meetingStatus: isDone
            ? "COMPLETED"
            : b.meeting?.meetingStatus && b.meeting.meetingStatus !== "COMPLETED"
              ? b.meeting.meetingStatus
              : "PENDING",
          googleMeetUrl: b.meeting?.googleMeetUrl || b.meetingUrl || null,
          googleEventId: b.meeting?.googleEventId || null,
          lastError: b.meeting?.lastError || null,
        };
      });
    });

    return NextResponse.json({
      meetings: rows,
      sessionTypes,
      coaches: activeCoaches.map((c) => ({
        id: c.id,
        name: c.user.name,
        timezone: c.user.timezone,
        weeklyAvailability: c.weeklyAvailability.map((w) => ({
          dayOfWeek: w.dayOfWeek,
          startLocal: w.startLocal,
          endLocal: w.endLocal,
        })),
        unavailableDates: c.unavailableDates.map((u) =>
          u.date.toISOString().slice(0, 10)
        ),
      })),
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
