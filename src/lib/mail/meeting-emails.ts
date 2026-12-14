import { sendEmail } from "@/lib/mail/send-email";

export interface MeetingEmailPayload {
  to: string;
  customerName: string;
  sessionTitle: string;
  startTime: Date;
  durationMinutes: number;
  timezone: string;
  meetUrl?: string | null;
  type: "CONFIRMED" | "RESCHEDULED" | "CANCELLED" | "REGENERATED" | "FAILED";
}

export async function sendMeetingNotificationEmail(
  payload: MeetingEmailPayload
): Promise<void> {
  const dateStr = payload.startTime.toLocaleString("en-US", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: payload.timezone || "UTC",
  });

  const subjectMap: Record<MeetingEmailPayload["type"], string> = {
    CONFIRMED: `Booking Confirmed: ${payload.sessionTitle} — Samachitta`,
    RESCHEDULED: `Session Rescheduled: ${payload.sessionTitle} — Samachitta`,
    CANCELLED: `Session Cancelled: ${payload.sessionTitle} — Samachitta`,
    REGENERATED: `Updated Google Meet Link: ${payload.sessionTitle} — Samachitta`,
    FAILED: `Booking Received: ${payload.sessionTitle} — Samachitta`,
  };

  const headingMap: Record<MeetingEmailPayload["type"], string> = {
    CONFIRMED: "Your Session is Confirmed",
    RESCHEDULED: "Your Session Has Been Rescheduled",
    CANCELLED: "Your Session Has Been Cancelled",
    REGENERATED: "Your Updated Google Meet Link",
    FAILED: "Booking Received — Meeting Link Pending",
  };

  const meetSection =
    payload.meetUrl && payload.type !== "CANCELLED"
      ? `<p><strong>Google Meet Link:</strong> <a href="${payload.meetUrl}">${payload.meetUrl}</a></p>
         <p style="font-size:13px;color:#344638;">Join instructions: Click the Google Meet link 5 minutes before your scheduled time from any browser or the Google Meet app.</p>`
      : payload.type === "FAILED"
      ? `<p style="font-size:13px;color:#344638;">Your payment and booking are confirmed. Our team is finalizing your Google Meet link and will send it to you shortly.</p>`
      : "";

  const html = `
    <div style="font-family:sans-serif;padding:24px;max-width:600px;color:#243B2D;">
      <h2 style="color:#355E3B;">${headingMap[payload.type]}</h2>
      <p>Hi ${payload.customerName},</p>
      <p><strong>Session:</strong> ${payload.sessionTitle}</p>
      <p><strong>Date &amp; Time:</strong> ${dateStr} (${payload.timezone})</p>
      <p><strong>Duration:</strong> ${payload.durationMinutes} minutes</p>
      ${meetSection}
      <p style="margin-top:20px;">Warmly,<br/><strong>Samachitta</strong></p>
    </div>
  `;

  await sendEmail({
    to: payload.to,
    subject: subjectMap[payload.type],
    html,
  });
}
