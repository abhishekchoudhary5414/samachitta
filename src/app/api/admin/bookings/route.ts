import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { sendEmail } from "@/lib/mail/send-email";

function generateMeetCode(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz";
  const seg = (len: number) =>
    Array.from({ length: len }, () => chars[crypto.randomInt(0, chars.length)]).join("");
  return `https://meet.google.com/${seg(3)}-${seg(4)}-${seg(3)}`;
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const {
    bookingId,
    status,
    scheduledDate,
    scheduledTime,
    meetingUrl,
    sendNotification,
  } = await request.json();

  const existing = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { meetingUrl: true },
  });

  const finalMeetingUrl =
    meetingUrl ||
    existing?.meetingUrl ||
    (status === "CONFIRMED" || sendNotification ? generateMeetCode() : null);

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      ...(status ? { status } : {}),
      ...(scheduledDate ? { scheduledDate: new Date(scheduledDate) } : {}),
      ...(scheduledTime ? { scheduledTime } : {}),
      ...(finalMeetingUrl ? { meetingUrl: finalMeetingUrl } : {}),
    },
    include: { sessionType: true },
  });

  if (sendNotification) {
    const dateStr = updated.scheduledDate.toISOString().split("T")[0];
    await sendEmail({
      to: updated.guestEmail,
      subject: `Session Confirmed: ${updated.sessionType.name}`,
      html: `<div style="font-family:sans-serif;padding:24px;"><h2>Session Schedule Update</h2><p>Hi ${updated.guestName},</p><p>Your <strong>${updated.sessionType.name}</strong> has been updated:</p><p><strong>Date:</strong> ${dateStr}<br/><strong>Time:</strong> ${updated.scheduledTime} (${updated.timezone})<br/><strong>Status:</strong> ${updated.status}${updated.meetingUrl ? `<br/><strong>Google Meet:</strong> <a href="${updated.meetingUrl}">${updated.meetingUrl}</a>` : ""}</p><p>Warmly,<br/>Samachitta</p></div>`,
      text: `Hi ${updated.guestName}, your ${updated.sessionType.name} is scheduled for ${dateStr} at ${updated.scheduledTime} (${updated.timezone}).${updated.meetingUrl ? ` Join Google Meet: ${updated.meetingUrl}` : ""}`,
      templateSlug: "booking-schedule-update",
    });
  }

  return NextResponse.json({ booking: updated });
}
