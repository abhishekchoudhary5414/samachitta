import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, otp, password } = await request.json();
    if (!email || !otp || !password || password.length < 8) {
      return NextResponse.json(
        { error: "Email, 6-digit OTP, and password (8+ characters) are required." },
        { status: 400 }
      );
    }

    const otpHash = crypto
      .createHash("sha256")
      .update(String(otp).trim())
      .digest("hex");

    const user = await prisma.user.findFirst({
      where: {
        email,
        resetToken: otpHash,
        resetTokenExpiry: { gt: new Date() },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid or expired OTP." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetToken: null, resetTokenExpiry: null },
    });

    return NextResponse.json({ message: "Password updated successfully." });
  } catch {
    return NextResponse.json(
      { error: "Unable to reset password." },
      { status: 500 }
    );
  }
}
