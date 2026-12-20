import juice from "juice";
import { sendEmail } from "@/lib/mail/send-email";

export async function sendCoachWelcomeEmail(params: {
  to: string;
  name: string;
  password: string;
  designation: string;
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.samachitta.com";
  const loginUrl = `${siteUrl}/login`;

  const rawHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; color: #243B2D; background-color: #F7FAF3; margin: 0; padding: 24px; }
          .card { max-width: 560px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E1E9DC; border-radius: 12px; padding: 28px; }
          .brand { font-size: 18px; font-weight: bold; color: #355E3B; margin-bottom: 16px; }
          h1 { font-size: 20px; color: #243B2D; margin: 0 0 12px; }
          p { font-size: 14px; line-height: 1.6; color: #344638; margin: 0 0 12px; }
          .creds { background: #F7FAF3; border: 1px solid #E1E9DC; border-radius: 8px; padding: 14px; margin: 16px 0; }
          .btn { display: inline-block; padding: 12px 24px; background-color: #648B57; color: #FFFFFF; text-decoration: none; border-radius: 999px; font-weight: bold; font-size: 14px; }
          .footer { font-size: 12px; color: #788675; margin-top: 20px; border-top: 1px solid #E1E9DC; padding-top: 12px; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="brand">SamaChitta</div>
          <h1>Welcome to SamaChitta, ${params.name}</h1>
          <p>Your Life Coach account (${params.designation}) has been created. You can now sign in to view your assigned courses, students, and sessions.</p>
          <div class="creds">
            <p><strong>Login URL:</strong> <a href="${loginUrl}">${loginUrl}</a></p>
            <p><strong>Email:</strong> ${params.to}</p>
            <p><strong>Temporary Password:</strong> ${params.password}</p>
          </div>
          <p><a class="btn" href="${loginUrl}">Sign In to Coach Dashboard</a></p>
          <div class="footer">
            SamaChitta • Meditation &amp; Mindfulness Platform<br/>
            If you did not expect this email, please contact our support team.
          </div>
        </div>
      </body>
    </html>
  `;

  const inlinedHtml = juice(rawHtml);
  const text = `Welcome to SamaChitta, ${params.name}\n\nYour Life Coach account (${params.designation}) is ready.\nLogin URL: ${loginUrl}\nEmail: ${params.to}\nTemporary Password: ${params.password}\n`;

  await sendEmail({
    to: params.to,
    subject: "Your SamaChitta Life Coach Account",
    html: inlinedHtml,
    text,
  });
}
