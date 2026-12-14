import nodemailer, { type Transporter } from "nodemailer";

let cachedTransporter: Transporter | null = null;

export function getTransporter(): Transporter | null {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;

  if (!host || !user || !pass || host.includes("yourprovider")) {
    return null;
  }

  if (!cachedTransporter) {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === "true" || port === 465;
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
  }

  return cachedTransporter;
}

export async function verifySmtpConnection(): Promise<{
  ok: boolean;
  message: string;
}> {
  const transporter = getTransporter();
  if (!transporter) {
    return {
      ok: false,
      message: "SMTP environment variables are not configured.",
    };
  }
  try {
    await transporter.verify();
    return { ok: true, message: "SMTP connection verified successfully." };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "SMTP verification failed.",
    };
  }
}
