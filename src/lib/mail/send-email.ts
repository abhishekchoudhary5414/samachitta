import juice from "juice";
import { prisma } from "@/lib/prisma";
import { getTransporter } from "./transporter";

export async function sendEmail({
  to,
  subject,
  html,
  text,
  templateSlug,
}: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  templateSlug?: string;
}) {
  const inlinedHtml = juice(html);
  const transporter = getTransporter();

  if (!transporter) {
    await prisma.emailLog
      .create({
        data: {
          recipient: to,
          subject,
          templateSlug: templateSlug || null,
          status: "FAILED",
          errorMessage: "SMTP not configured in environment variables.",
        },
      })
      .catch(() => {});
    return { ok: false, error: "SMTP not configured" };
  }

  try {
    const info = await transporter.sendMail({
      from: {
        name: process.env.SMTP_FROM_NAME || "SamaChitta",
        address: process.env.SMTP_FROM_EMAIL || "contact@samachitta.com",
      },
      to,
      subject,
      html: inlinedHtml,
      text: text || subject,
    });

    await prisma.emailLog
      .create({
        data: {
          recipient: to,
          subject,
          templateSlug: templateSlug || null,
          status: "SENT",
          providerMessageId: info.messageId || null,
        },
      })
      .catch(() => {});

    return { ok: true, messageId: info.messageId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to send email";
    await prisma.emailLog
      .create({
        data: {
          recipient: to,
          subject,
          templateSlug: templateSlug || null,
          status: "FAILED",
          errorMessage: msg,
        },
      })
      .catch(() => {});
    return { ok: false, error: msg };
  }
}
