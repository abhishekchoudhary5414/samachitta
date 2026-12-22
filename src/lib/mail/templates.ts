function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: Arial, sans-serif; background: #fcfafd; color: #2e2a33; margin: 0; padding: 24px; }
    .card { max-width: 580px; margin: 0 auto; background: #ffffff; border: 1px solid #e6e1ea; border-radius: 14px; overflow: hidden; }
    .header { background: #3b0a45; color: #ffffff; padding: 24px 28px; }
    .header h1 { margin: 0; font-size: 20px; }
    .content { padding: 28px; line-height: 1.65; font-size: 15px; }
    .btn { display: inline-block; padding: 12px 24px; background: #3b0a45; color: #ffffff !important; text-decoration: none; border-radius: 999px; font-weight: 600; margin-top: 16px; }
    .footer { padding: 18px 28px; background: #fcfafd; border-top: 1px solid #e6e1ea; font-size: 12px; color: #5c5566; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header"><h1>${title}</h1></div>
    <div class="content">${bodyHtml}</div>
    <div class="footer">SamaChitta &bull; Online Meditation &amp; Manifestation (USA)</div>
  </div>
</body>
</html>`;
}

export interface BrandedAdminEmailContent {
  preheader: string;
  headline: string;
  body: string;
  ctaText?: string;
  ctaUrl?: string;
}

function escapeEmailHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

function safeEmailUrl(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function brandedAdminEmailTemplate(content: BrandedAdminEmailContent) {
  const safeUrl = safeEmailUrl(content.ctaUrl);
  const paragraphs = content.body
    .split(/\r?\n/)
    .map((line) => `<p style="margin:0 0 16px;">${escapeEmailHtml(line) || "&nbsp;"}</p>`)
    .join("");
  const button = content.ctaText?.trim() && safeUrl
    ? `<p style="margin:26px 0 8px;"><a href="${escapeEmailHtml(safeUrl)}" style="display:inline-block;padding:13px 22px;border-radius:999px;background:#648a58;color:#ffffff;text-decoration:none;font-weight:700;">${escapeEmailHtml(content.ctaText.trim())}</a></p>`
    : "";

  return {
    subject: content.headline,
    text: [content.headline, content.body, content.ctaText && safeUrl ? `${content.ctaText}: ${safeUrl}` : ""]
      .filter(Boolean)
      .join("\n\n"),
    html: `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:32px 16px;background:#f3f7f1;color:#26352a;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeEmailHtml(content.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #dfe9db;border-radius:20px;overflow:hidden;">
    <tr><td style="padding:28px 32px;background:#eaf2e6;border-bottom:1px solid #dfe9db;">
      <p style="margin:0 0 10px;color:#648a58;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">SamaChitta</p>
      <h1 style="margin:0;color:#26352a;font-family:Georgia,serif;font-size:28px;line-height:1.25;">${escapeEmailHtml(content.headline)}</h1>
    </td></tr>
    <tr><td style="padding:30px 32px;font-size:16px;line-height:1.75;">${paragraphs}${button}</td></tr>
    <tr><td style="padding:18px 32px;background:#f8faf6;border-top:1px solid #e8eee5;color:#687469;font-size:12px;line-height:1.6;">With care,<br><strong style="color:#42633e;">The SamaChitta Team</strong><br><a href="https://www.samachitta.com" style="color:#648a58;">samachitta.com</a></td></tr>
  </table>
</body>
</html>`,
  };
}

export function passwordResetTemplate(name: string, resetUrl: string) {
  return {
    subject: "Reset Your SamaChitta Password",
    html: wrapEmailLayout(
      "Password Reset Request",
      `<p>Hi ${name},</p>
       <p>We received a request to reset your password. Click the button below to choose a new password (valid for 1 hour):</p>
       <a href="${resetUrl}" class="btn">Reset Password</a>
       <p style="margin-top:20px;font-size:13px;color:#5c5566;">If you did not request this, you can safely ignore this email.</p>`
    ),
    text: `Hi ${name}, reset your password here: ${resetUrl}`,
  };
}

export function enrollmentConfirmationTemplate(
  name: string,
  courseTitle: string,
  dashboardUrl: string
) {
  return {
    subject: `You're Enrolled: ${courseTitle}`,
    html: wrapEmailLayout(
      "Welcome to Your Course",
      `<p>Hi ${name},</p>
       <p>Thank you for enrolling in <strong>${courseTitle}</strong>. Your lessons are ready whenever you are.</p>
       <a href="${dashboardUrl}" class="btn">Go to My Courses</a>`
    ),
    text: `Hi ${name}, you are enrolled in ${courseTitle}. Access it here: ${dashboardUrl}`,
  };
}
