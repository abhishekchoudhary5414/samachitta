import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { verifySmtpConnection } from "@/lib/mail/transporter";
import { sendEmail } from "@/lib/mail/send-email";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const result = await verifySmtpConnection();
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { to } = await request.json();
  if (!to) {
    return NextResponse.json(
      { error: "Recipient email is required." },
      { status: 400 }
    );
  }

  const res = await sendEmail({
    to,
    subject: "SamaChitta — SMTP Test Email",
    html: `<div style="font-family:sans-serif;padding:24px;"><h2>SMTP Test Successful</h2><p>Your Nodemailer + Juice email configuration is working.</p></div>`,
    text: "SMTP Test Successful. Your Nodemailer + Juice email configuration is working.",
    templateSlug: "smtp-test",
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true, messageId: res.messageId });
}
