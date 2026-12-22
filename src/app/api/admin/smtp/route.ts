import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getAssessmentEmailRecipients } from "@/lib/assessments/assessment-email-recipients";
import { prisma } from "@/lib/prisma";
import { verifySmtpConnection } from "@/lib/mail/transporter";
import { sendEmail } from "@/lib/mail/send-email";
import { brandedAdminEmailTemplate } from "@/lib/mail/templates";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function textValue(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const result = await verifySmtpConnection();
  return NextResponse.json({
    ...result,
    connectedEmail: process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER || "",
  });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const payload: unknown = await request.json().catch(() => null);
  if (!isRecord(payload)) {
    return NextResponse.json({ error: "A valid email request is required." }, { status: 400 });
  }

  const mode = textValue(payload.mode) || "test";
  let email: { subject: string; html: string; text: string; templateSlug: string };

  if (mode === "test") {
    const to = textValue(payload.to);
    if (!EMAIL_RE.test(to)) {
      return NextResponse.json({ error: "Enter a valid recipient email address." }, { status: 400 });
    }
    email = {
      subject: "SamaChitta — SMTP Test Email",
      html: `<div style="font-family:Arial,sans-serif;padding:24px;color:#26352a;"><h2>SMTP Test Successful</h2><p>Your SamaChitta email configuration is working.</p></div>`,
      text: "SMTP Test Successful. Your SamaChitta email configuration is working.",
      templateSlug: "smtp-test",
    };
  } else if (mode === "compose") {
    const subject = textValue(payload.subject);
    const preheader = textValue(payload.preheader);
    const headline = textValue(payload.headline);
    const body = textValue(payload.body);
    const ctaText = textValue(payload.ctaText);
    const ctaUrl = textValue(payload.ctaUrl);
    const templateId = textValue(payload.templateId);

    if (!subject || subject.length > 180 || /[\r\n]/.test(subject)) {
      return NextResponse.json({ error: "Subject is required and must be 180 characters or less." }, { status: 400 });
    }
    if (!headline || headline.length > 180 || !body || body.length > 5000 || preheader.length > 180) {
      return NextResponse.json({ error: "Add a headline and message, and keep the content within the stated limits." }, { status: 400 });
    }
    if (ctaText && (!ctaUrl || !isHttpUrl(ctaUrl))) {
      return NextResponse.json({ error: "Use a valid http or https link for the call-to-action button." }, { status: 400 });
    }
    if (ctaUrl && (!isHttpUrl(ctaUrl) || ctaUrl.length > 2048)) {
      return NextResponse.json({ error: "The call-to-action link must be a valid http or https URL." }, { status: 400 });
    }

    const rendered = brandedAdminEmailTemplate({ preheader, headline, body, ctaText, ctaUrl });
    email = {
      subject,
      html: rendered.html,
      text: rendered.text,
      templateSlug: `admin-${templateId.replace(/[^a-z0-9-]/gi, "").slice(0, 40) || "custom"}`,
    };
  } else {
    return NextResponse.json({ error: "Unknown email mode." }, { status: 400 });
  }

  if (mode === "test") {
    const res = await sendEmail({ to: textValue(payload.to), ...email });
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 500 });
    }
    return NextResponse.json({ ok: true, sentCount: 1, failedCount: 0, messageId: res.messageId });
  }

  const requestedRecipients = Array.isArray(payload.recipients) ? payload.recipients : [];
  const requestedCustomRecipients = Array.isArray(payload.customRecipients) ? payload.customRecipients : [];
  const customConsentConfirmed = payload.customRecipientConsentConfirmed === true;
  const selectedRecipients = [...new Set(requestedRecipients.map(textValue).map((value) => value.toLowerCase()))];
  const customRecipients = [...new Set(requestedCustomRecipients.map(textValue).map((value) => value.toLowerCase()))];
  const recipients = [...new Set([...selectedRecipients, ...customRecipients])];
  if (recipients.length === 0 || recipients.length > 500) {
    return NextResponse.json({ error: "Select or add between 1 and 500 recipients." }, { status: 400 });
  }
  if (customRecipients.length > 0 && !customConsentConfirmed) {
    return NextResponse.json({ error: "Confirm that each custom recipient agreed to receive this email." }, { status: 400 });
  }
  if (recipients.some((recipient) => !EMAIL_RE.test(recipient))) {
    return NextResponse.json({ error: "One or more selected email addresses are invalid." }, { status: 400 });
  }

  const [activeSubscribers, assessmentAttempts] = await Promise.all([
    prisma.newsletterSubscriber.findMany({
      where: { isActive: true },
      select: { email: true },
    }),
    getAssessmentEmailRecipients(),
  ]);
  const consentedEmails = new Set([
    ...activeSubscribers.map((subscriber) => subscriber.email.trim().toLowerCase()),
    ...assessmentAttempts
      .filter((attempt) => attempt.marketingConsent)
      .map((attempt) => (attempt.participantEmail || attempt.userEmail || "").trim().toLowerCase())
      .filter(Boolean),
  ]);
  if (selectedRecipients.some((recipient) => !consentedEmails.has(recipient))) {
    return NextResponse.json(
      { error: "Selected contacts must have active newsletter status or recorded assessment email consent. Refresh the audience and select eligible recipients." },
      { status: 403 }
    );
  }

  let sentCount = 0;
  const failedRecipients: string[] = [];
  for (const recipient of recipients) {
    const result = await sendEmail({
      to: recipient,
      ...email,
      ...(customRecipients.includes(recipient)
        ? { templateSlug: `${email.templateSlug}-custom-consent-confirmed` }
        : {}),
    });
    if (result.ok) sentCount += 1;
    else failedRecipients.push(recipient);
  }

  if (sentCount === 0) {
    return NextResponse.json({ error: "Email could not be sent to any selected recipient." }, { status: 500 });
  }
  return NextResponse.json({
    ok: true,
    sentCount,
    failedCount: failedRecipients.length,
    failedRecipients,
  });
}
