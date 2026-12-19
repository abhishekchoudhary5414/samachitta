import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { ensureMeetingForBooking } from "@/lib/meetings/service";
import { updateGoogleMeetEvent } from "@/lib/google/calendar";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [enrollments, assignments, bookings] = await Promise.all([
      prisma.enrollment.findMany({
        orderBy: { enrolledAt: "desc" },
        include: {
          user: { select: { id: true, name: true, email: true, dob: true, gender: true } },
          course: {
            select: {
              id: true,
              title: true,
              slug: true,
              durationLabel: true,
              priceUsd: true,
              discountPriceUsd: true,
            },
          },
        },
      }),
      prisma.coachStudentAssignment.findMany({
        where: { assignmentStatus: "ACTIVE" },
        include: {
          coach: { include: { user: { select: { name: true } } } },
        },
      }),
      prisma.booking.findMany({
        where: { status: { not: "CANCELLED" } },
        orderBy: { createdAt: "desc" },
        include: { meeting: true },
      }),
    ]);

    const paidOrders = await prisma.order.findMany({
      where: { status: "PAID" },
      orderBy: { createdAt: "desc" },
      select: { userId: true, courseId: true, amountUsd: true, currency: true },
    });

    return NextResponse.json({
      enrollments: enrollments.map((e) => {
        const assignment =
          assignments.find(
            (a) => a.studentId === e.user.id && a.courseId === e.course.id
          ) || assignments.find((a) => a.studentId === e.user.id);

        const booking = bookings.find(
          (b) =>
            (b.userId === e.user.id || b.guestEmail === e.user.email) &&
            (!b.notes || b.notes.includes(`course:${e.course.slug}`))
        ) || bookings.find((b) => b.userId === e.user.id || b.guestEmail === e.user.email);

        const paidOrder = paidOrders.find(
          (o) => o.userId === e.user.id && o.courseId === e.course.id
        );

        return {
          id: e.id,
          userId: e.user.id,
          purchasedPriceUsd: paidOrder?.amountUsd ?? null,
          purchasedCurrency: paidOrder?.currency ?? "USD",
          discountPriceUsd: e.course.discountPriceUsd ?? null,
          studentName: e.user.name,
          studentEmail: e.user.email,
          studentDob: e.user.dob ? e.user.dob.toISOString() : null,
          studentGender: e.user.gender || null,
          courseTitle: e.course.title,
          courseSlug: e.course.slug,
          durationLabel: e.course.durationLabel,
          priceUsd: e.course.priceUsd,
          enrolledAt: e.enrolledAt.toISOString(),
          coachName: assignment?.coach.user.name || "Unassigned",
          bookingId: booking?.id || null,
          scheduledDate: booking?.scheduledDate?.toISOString() || null,
          scheduledTime: booking?.scheduledTime || null,
        };
      }),
    });
  } catch (error) {
    console.error("GET /api/admin/enrollments error:", error);
    return NextResponse.json(
      { error: "Failed to load enrolled courses." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { userId, courseSlug, bookingId, date, time } = await req.json();
    if (!date || !time) {
      return NextResponse.json(
        { error: "Date and time are required." },
        { status: 400 }
      );
    }

    const targetDate = new Date(date);

    if (bookingId) {
      const existing = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { meeting: true },
      });
      if (existing) {
        await prisma.booking.update({
          where: { id: bookingId },
          data: { scheduledDate: targetDate, scheduledTime: time },
        });
        if (existing.meeting?.googleEventId) {
          const endTime = new Date(
            targetDate.getTime() +
              (existing.meeting.durationMinutes || 45) * 60 * 1000
          );
          await updateGoogleMeetEvent({
            eventId: existing.meeting.googleEventId,
            startTime: targetDate,
            endTime,
            timezone: existing.timezone,
          }).catch(() => {});
          await prisma.meeting.update({
            where: { id: existing.meeting.id },
            data: {
              startTime: targetDate,
              endTime,
              meetingStatus: "RESCHEDULED",
            },
          });
        } else {
          await ensureMeetingForBooking(bookingId);
        }
        return NextResponse.json({ updated: true });
      }
    }

    const student = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, timezone: true },
    });
    const defaultSessionType = await prisma.sessionType.findFirst({
      where: { isActive: true },
    });

    if (!student || !defaultSessionType) {
      return NextResponse.json(
        { error: "Student or active session type not found." },
        { status: 404 }
      );
    }

    const created = await prisma.booking.create({
      data: {
        userId: student.id,
        sessionTypeId: defaultSessionType.id,
        guestName: student.name,
        guestEmail: student.email,
        scheduledDate: targetDate,
        scheduledTime: time,
        timezone: student.timezone || "America/New_York",
        notes: `course:${courseSlug}`,
        paymentStatus: "PAID",
      },
    });

    await ensureMeetingForBooking(created.id);
    return NextResponse.json({ created: true });
  } catch (error) {
    console.error("PATCH /api/admin/enrollments error:", error);
    return NextResponse.json(
      { error: "Failed to update session time." },
      { status: 500 }
    );
  }
}
