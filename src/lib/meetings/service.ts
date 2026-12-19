import { prisma } from "@/lib/prisma";
import { createGoogleMeetEvent } from "@/lib/google/calendar";
import { sendMeetingNotificationEmail } from "@/lib/mail/meeting-emails";

function parseBookingDateTime(date: Date, timeStr: string): Date {
  const base = new Date(date);
  const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) {
    base.setHours(10, 0, 0, 0);
    return base;
  }
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const ampm = match[3]?.toUpperCase();
  if (ampm === "PM" && hours < 12) hours += 12;
  if (ampm === "AM" && hours === 12) hours = 0;
  base.setHours(hours, minutes, 0, 0);
  return base;
}

export async function ensureMeetingForBooking(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      sessionType: true,
      meeting: true,
    },
  });

  if (!booking) {
    throw new Error("Booking not found.");
  }

  // Never generate a meeting link before successful payment confirmation
  if (booking.paymentStatus !== "PAID") {
    throw new Error("Cannot generate meeting link before payment is confirmed.");
  }

  // Idempotency: if already scheduled with a valid Meet URL, return it without duplicating
  if (
    booking.meeting &&
    booking.meeting.meetingStatus === "SCHEDULED" &&
    booking.meeting.googleMeetUrl
  ) {
    return booking.meeting;
  }

  const startTime = parseBookingDateTime(
    booking.scheduledDate,
    booking.scheduledTime
  );
  const durationMinutes =
    booking.meeting?.durationMinutes || booking.sessionType.durationMinutes || 45;
  const endTime = new Date(startTime.getTime() + durationMinutes * 60 * 1000);

  try {
    const gcal = await createGoogleMeetEvent({
      summary: `${booking.sessionType.name} — ${booking.guestName}`,
      description: `SamaChitta 1-on-1 Session with ${booking.guestName}${
        booking.notes ? `\nNotes: ${booking.notes}` : ""
      }`,
      startTime,
      endTime,
      timezone: booking.timezone,
      attendeeEmail: booking.guestEmail,
      requestId: `booking-${booking.id}-${Date.now()}`,
    });

    const meeting = await prisma.$transaction(async (tx) => {
      const upserted = await tx.meeting.upsert({
        where: { bookingId: booking.id },
        update: {
          googleEventId: gcal.eventId,
          googleMeetUrl: gcal.meetUrl,
          startTime,
          endTime,
          timezone: booking.timezone,
          durationMinutes,
          meetingStatus: "SCHEDULED",
          conferenceStatus: gcal.conferenceStatus,
          lastError: null,
        },
        create: {
          bookingId: booking.id,
          customerId: booking.userId,
          sessionId: booking.sessionTypeId,
          customerEmail: booking.guestEmail,
          googleEventId: gcal.eventId,
          googleMeetUrl: gcal.meetUrl,
          startTime,
          endTime,
          timezone: booking.timezone,
          durationMinutes,
          meetingStatus: "SCHEDULED",
          conferenceStatus: gcal.conferenceStatus,
        },
      });

      await tx.booking.update({
        where: { id: booking.id },
        data: {
          meetingUrl: gcal.meetUrl,
          status: "CONFIRMED",
        },
      });

      return upserted;
    });

    await sendMeetingNotificationEmail({
      to: booking.guestEmail,
      customerName: booking.guestName,
      sessionTitle: booking.sessionType.name,
      startTime,
      durationMinutes,
      timezone: booking.timezone,
      meetUrl: gcal.meetUrl,
      type: "CONFIRMED",
    }).catch((err) => console.error("Meeting confirmation email failed:", err));

    return meeting;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown Google Calendar error";
    console.error("Google Meet generation failed for booking", booking.id, message);

    const failedMeeting = await prisma.meeting.upsert({
      where: { bookingId: booking.id },
      update: {
        meetingStatus: "LINK_GENERATION_FAILED",
        conferenceStatus: "failed",
        lastError: message,
      },
      create: {
        bookingId: booking.id,
        customerId: booking.userId,
        sessionId: booking.sessionTypeId,
        customerEmail: booking.guestEmail,
        startTime,
        endTime,
        timezone: booking.timezone,
        durationMinutes,
        meetingStatus: "LINK_GENERATION_FAILED",
        conferenceStatus: "failed",
        lastError: message,
      },
    });

    await sendMeetingNotificationEmail({
      to: booking.guestEmail,
      customerName: booking.guestName,
      sessionTitle: booking.sessionType.name,
      startTime,
      durationMinutes,
      timezone: booking.timezone,
      type: "FAILED",
    }).catch(() => {});

    return failedMeeting;
  }
}
