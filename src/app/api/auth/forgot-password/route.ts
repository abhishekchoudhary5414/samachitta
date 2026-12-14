import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mail/send-email";

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const otp = crypto.randomInt(100000, 1000000).toString();
      const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
      const resetTokenExpiry = new Date(Date.now() + 1000 * 60 * 15); // 15 minutes

      await prisma.user.update({
        where: { id: user.id },
        data: { resetToken: otpHash, resetTokenExpiry },
      });

      await sendEmail({
        to: user.email,
        subject: "Your Samachitta Password Reset OTP",
        html: `<div style="font-family:sans-serif;padding:24px;"><h2>Password Reset OTP</h2><p>Hi ${user.name},</p><p>Your 6-digit verification code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:4px;color:#3b0a45;">${otp}</p><p>This code expires in 15 minutes.</p></div>`,
        text: `Your Samachitta password reset OTP is: ${otp} (valid for 15 minutes).`,
        templateSlug: "password-reset-otp",
      });
    }

    return NextResponse.json({
      message:
        "If an account exists for that email, a 6-digit OTP has been sent.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process request." },
      { status: 500 }
    );
  }
}
