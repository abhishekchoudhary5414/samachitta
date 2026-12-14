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
    <div class="footer">Samachitta &bull; Online Meditation &amp; Manifestation (USA)</div>
  </div>
</body>
</html>`;
}

export function passwordResetTemplate(name: string, resetUrl: string) {
  return {
    subject: "Reset Your Samachitta Password",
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
