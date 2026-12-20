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

    const [enrollments, assignments, bookings, coaches] = await Promise.all([
      prisma.enrollment.findMany({
        orderBy: { enrolledAt: "desc" },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true, dob: true, gender: true } },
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
      prisma.lifeCoach.findMany({
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true } } },
      }),
    ]);

    const paidOrders = await prisma.order.findMany({
      where: { status: "PAID" },
      orderBy: { createdAt: "desc" },
      select: {
        userId: true,
        courseId: true,
        amountUsd: true,
        currency: true,
        payments: {
          where: { status: "PAID" },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { amountUsd: true, currency: true },
        },
      },
    });

    return NextResponse.json({
      coaches: coaches.map((coach) => ({ id: coach.id, name: coach.user.name })),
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

        const paidPayment = paidOrder?.payments[0];

        return {
          id: e.id,
          userId: e.user.id,
          courseId: e.course.id,
          purchasedPriceUsd: paidPayment?.amountUsd ?? paidOrder?.amountUsd ?? null,
          purchasedCurrency: (paidPayment?.currency || paidOrder?.currency || "USD").toUpperCase(),
          discountPriceUsd: e.course.discountPriceUsd ?? null,
          studentName: e.user.name,
          studentEmail: e.user.email,
          studentPhone: e.user.phone || null,
          studentDob: e.user.dob ? e.user.dob.toISOString() : null,
          studentGender: e.user.gender || null,
          courseTitle: e.course.title,
          courseSlug: e.course.slug,
          durationLabel: e.course.durationLabel,
          priceUsd: e.course.priceUsd,
          enrolledAt: e.enrolledAt.toISOString(),
          coachId: assignment?.coachId || null,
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

    const { action, coachId, courseId, userId, courseSlug, bookingId, date, time } = await req.json();

    if (action === "assign_coach") {
      if (!coachId || !userId) {
        return NextResponse.json({ error: "Coach and student are required." }, { status: 400 });
      }

      const [coach, student] = await Promise.all([
        prisma.lifeCoach.findUnique({ where: { id: coachId } }),
        prisma.user.findUnique({ where: { id: userId }, select: { id: true } }),
      ]);

      if (!coach || coach.status !== "ACTIVE") {
        return NextResponse.json({ error: "Select a valid active Life Coach." }, { status: 400 });
      }
      if (!student) {
        return NextResponse.json({ error: "Student not found." }, { status: 404 });
      }

      const result = await prisma.$transaction(async (tx) => {
        const existing = courseId
          ? await tx.coachStudentAssignment.findFirst({
              where: { studentId: userId, courseId, assignmentStatus: "ACTIVE" },
              orderBy: { updatedAt: "desc" },
            })
          : await tx.coachStudentAssignment.findFirst({
              where: { studentId: userId, assignmentStatus: "ACTIVE" },
              orderBy: { updatedAt: "desc" },
            });

        const assignment = existing
          ? await tx.coachStudentAssignment.update({
              where: { id: existing.id },
              data: { coachId, courseId: courseId || null, assignmentStatus: "ACTIVE", assignedBy: session.userId },
            })
          : await tx.coachStudentAssignment.create({
              data: {
                coachId,
                studentId: userId,
                courseId: courseId || null,
                assignedBy: session.userId,
                assignmentStatus: "ACTIVE",
                startDate: new Date(),
              },
            });

        await tx.coachAssignmentHistory.create({
          data: {
            assignmentId: assignment.id,
            previousCoachId: existing?.coachId || null,
            newCoachId: coachId,
            changedBy: session.userId,
            changeReason: existing?.coachId === coachId ? "Coach assignment confirmed" : "Student assigned from enrolled courses",
          },
        });

        return assignment;
      });

      return NextResponse.json({ assigned: true, assignmentId: result.id });
    }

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
