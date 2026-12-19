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
          update: { completed: true, completedAt: new Date() },
          create: {
            userId: booking.userId,
            lessonId,
            completed: true,
            completedAt: new Date(),
          },
        });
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

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    console.error("POST /api/admin/meetings/[bookingId] error:", error);
    return NextResponse.json(
      { error: "Failed to perform meeting action." },
      { status: 500 }
    );
  }
}
