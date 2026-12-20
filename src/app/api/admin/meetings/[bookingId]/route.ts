import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { ensureMeetingForBooking } from "@/lib/meetings/service";
import {
  cancelGoogleMeetEvent,
  updateGoogleMeetEvent,
} from "@/lib/google/calendar";
import { sendMeetingNotificationEmail } from "@/lib/mail/meeting-emails";
import { MeetingStatus } from "@prisma/client";

export async function POST(
  req: Request,
  context: { params: Promise<{ bookingId: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { bookingId: rawBookingId } = await context.params;
    const [bookingId, lessonId] = rawBookingId.split("__");
    const body = await req.json();
    const action = body.action as string;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { sessionType: true, meeting: true },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    if (action === "generate" || action === "regenerate") {
      if (booking.paymentStatus !== "PAID") {
        await prisma.booking.update({
          where: { id: bookingId },
          data: { paymentStatus: "PAID" },
        });
      }
      if (action === "regenerate" && booking.meeting) {
        await prisma.meeting.update({
          where: { id: booking.meeting.id },
          data: { meetingStatus: "PENDING", googleMeetUrl: null },
        });
      }
      const meeting = await ensureMeetingForBooking(bookingId);
      return NextResponse.json({ meeting });
    }

    if (action === "reschedule") {
      const startTime = new Date(body.startTime);
      const durationMinutes = Number(
        body.durationMinutes ||
          booking.meeting?.durationMinutes ||
          booking.sessionType.durationMinutes
      );
      const endTime = new Date(startTime.getTime() + durationMinutes * 60 * 1000);
      const timezone = body.timezone || booking.timezone;

      if (booking.meeting?.googleEventId) {
        await updateGoogleMeetEvent({
          eventId: booking.meeting.googleEventId,
          startTime,
          endTime,
          timezone,
        });
      }

      const updated = await prisma.meeting.upsert({
        where: { bookingId },
        update: {
          startTime,
          endTime,
          durationMinutes,
          timezone,
          meetingStatus: "RESCHEDULED",
        },
        create: {
          bookingId,
          customerId: booking.userId,
          sessionId: booking.sessionTypeId,
          customerEmail: booking.guestEmail,
          startTime,
          endTime,
          durationMinutes,
          timezone,
          meetingStatus: "RESCHEDULED",
        },
      });

      await sendMeetingNotificationEmail({
        to: booking.guestEmail,
        customerName: booking.guestName,
        sessionTitle: booking.sessionType.name,
        startTime,
        durationMinutes,
        timezone,
        meetUrl: updated.googleMeetUrl,
        type: "RESCHEDULED",
      }).catch(() => {});

      return NextResponse.json({ meeting: updated });
    }

    if (action === "cancel") {
      if (booking.meeting?.googleEventId) {
        await cancelGoogleMeetEvent(booking.meeting.googleEventId).catch((e) =>
          console.error("Google Calendar cancel error:", e)
        );
      }

      await prisma.$transaction([
        prisma.booking.update({
          where: { id: bookingId },
          data: { status: "CANCELLED" },
        }),
        prisma.meeting.upsert({
          where: { bookingId },
          update: { meetingStatus: "CANCELLED" },
          create: {
            bookingId,
            customerId: booking.userId,
            sessionId: booking.sessionTypeId,
            customerEmail: booking.guestEmail,
            startTime: booking.scheduledDate,
            endTime: booking.scheduledDate,
            timezone: booking.timezone,
            durationMinutes: booking.sessionType.durationMinutes,
            meetingStatus: "CANCELLED",
          },
        }),
      ]);

      await sendMeetingNotificationEmail({
        to: booking.guestEmail,
        customerName: booking.guestName,
        sessionTitle: booking.sessionType.name,
        startTime: booking.meeting?.startTime || booking.scheduledDate,
        durationMinutes:
          booking.meeting?.durationMinutes ||
          booking.sessionType.durationMinutes,
        timezone: booking.timezone,
        type: "CANCELLED",
      }).catch(() => {});

      return NextResponse.json({ cancelled: true });
    }

    if (action === "status") {
      const status = body.meetingStatus as MeetingStatus;
      const durationMinutes = body.durationMinutes
        ? Number(body.durationMinutes)
        : undefined;

      if (status === "COMPLETED" && lessonId && booking.userId) {
        await prisma.lessonProgress.upsert({
          where: {
            userId_lessonId: { userId: booking.userId, lessonId },
          },
          update: {
            completed: status === "COMPLETED",
            completedAt: status === "COMPLETED" ? new Date() : null,
          },
          create: {
            userId: booking.userId,
            lessonId,
            completed: status === "COMPLETED",
            completedAt: status === "COMPLETED" ? new Date() : null,
          },
        });

        return NextResponse.json({ lessonCompleted: status === "COMPLETED" });
      }

      const updated = await prisma.meeting.upsert({
        where: { bookingId },
        update: {
          meetingStatus: status,
          ...(durationMinutes ? { durationMinutes } : {}),
        },
        create: {
          bookingId,
          customerId: booking.userId,
          sessionId: booking.sessionTypeId,
          customerEmail: booking.guestEmail,
          startTime: booking.scheduledDate,
          endTime: booking.scheduledDate,
          timezone: booking.timezone,
          durationMinutes:
            durationMinutes || booking.sessionType.durationMinutes,
          meetingStatus: status,
        },
      });

      return NextResponse.json({ meeting: updated });
    }

    if (action === "resend_email") {
      await sendMeetingNotificationEmail({
        to: booking.guestEmail,
        customerName: booking.guestName,
        sessionTitle: booking.sessionType.name,
        startTime: booking.meeting?.startTime || booking.scheduledDate,
        durationMinutes:
          booking.meeting?.durationMinutes ||
          booking.sessionType.durationMinutes,
        timezone: booking.timezone,
        meetUrl: booking.meeting?.googleMeetUrl || booking.meetingUrl,
        type: "CONFIRMED",
      });
      return NextResponse.json({ sent: true });
    }

    if (action === "assign_coach") {
      const coachId = typeof body.coachId === "string" ? body.coachId.trim() : "";
      if (!coachId) {
        return NextResponse.json({ error: "Please select a Life Coach." }, { status: 400 });
      }

      const coach = await prisma.lifeCoach.findUnique({
        where: { id: coachId },
        include: { user: { select: { timezone: true } } },
      });
      if (!coach || coach.status !== "ACTIVE") {
        return NextResponse.json({ error: "Selected Life Coach is inactive or unavailable." }, { status: 400 });
      }

      const scheduledDate = typeof body.scheduledDate === "string" ? body.scheduledDate : booking.scheduledDate.toISOString().slice(0, 10);
      const scheduledTime = typeof body.scheduledTime === "string" && body.scheduledTime
        ? body.scheduledTime
        : booking.scheduledTime;

      if (booking.userId) {
        const existingAssignment = await prisma.coachStudentAssignment.findFirst({
          where: { studentId: booking.userId, assignmentStatus: "ACTIVE" },
          orderBy: { updatedAt: "desc" },
        });

        const assignment = existingAssignment
          ? await prisma.coachStudentAssignment.update({
              where: { id: existingAssignment.id },
              data: {
                coachId,
                assignedBy: session.userId,
                assignmentStatus: "ACTIVE",
                requestId: existingAssignment.requestId,
              },
            })
          : await prisma.coachStudentAssignment.create({
              data: {
                coachId,
                studentId: booking.userId,
                assignedBy: session.userId,
                assignmentStatus: "ACTIVE",
              },
            });

        await prisma.coachAssignmentHistory.create({
          data: {
            assignmentId: assignment.id,
            previousCoachId: existingAssignment?.coachId ?? null,
            newCoachId: coachId,
            changedBy: session.userId,
            changeReason: "Coach assigned from Session & Meeting Management",
          },
        });
      }

      const timezone = coach.user.timezone || booking.timezone;
      const updatedBooking = await prisma.booking.update({
        where: { id: bookingId },
        data: {
          scheduledDate: new Date(`${scheduledDate}T12:00:00`),
          scheduledTime,
          timezone,
          notes: [
            ...(booking.notes ? [booking.notes] : []),
            `coach:${coachId}`,
          ].filter((value, index, values) => values.indexOf(value) === index).join("|"),
        },
      });

      const match = scheduledTime.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
      let startTime = new Date(`${scheduledDate}T12:00:00`);
      if (match) {
        let hour = Number(match[1]) % 12;
        if (match[3].toUpperCase() === "PM") hour += 12;
        startTime = new Date(`${scheduledDate}T${String(hour).padStart(2, "0")}:${match[2]}:00`);
      }
      const durationMinutes = booking.meeting?.durationMinutes || booking.sessionType.durationMinutes;
      const endTime = new Date(startTime.getTime() + durationMinutes * 60 * 1000);

      if (booking.meeting?.googleEventId) {
        await updateGoogleMeetEvent({
          eventId: booking.meeting.googleEventId,
          startTime,
          endTime,
          timezone,
        }).catch((error) => console.error("Google Calendar update error:", error));
      }

      const updatedMeeting = await prisma.meeting.upsert({
        where: { bookingId },
        update: {
          startTime,
          endTime,
          durationMinutes,
          timezone,
          meetingStatus: "SCHEDULED",
        },
        create: {
          bookingId,
          customerId: booking.userId,
          sessionId: booking.sessionTypeId,
          customerEmail: booking.guestEmail,
          startTime,
          endTime,
          durationMinutes,
          timezone,
          meetingStatus: "SCHEDULED",
        },
      });

      return NextResponse.json({ booking: updatedBooking, meeting: updatedMeeting });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    console.error("POST /api/admin/meetings/[bookingId] error:", error);
    return NextResponse.json(
      { error: "Failed to perform meeting action." },
      { status: 500 }
    );
  }
}
