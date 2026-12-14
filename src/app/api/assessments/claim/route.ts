import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { claimAttemptSchema } from "@/lib/assessments/validation";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = await req.json();
    const parsed = claimAttemptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: parsed.data.attemptId },
    });

    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }

    if (attempt.userId && attempt.userId !== session.userId) {
      return NextResponse.json(
        { error: "This result belongs to another account." },
        { status: 403 }
      );
    }

    const updated = await prisma.assessmentAttempt.update({
      where: { id: attempt.id },
      data: { userId: session.userId },
    });

    return NextResponse.json({
      claimed: true,
      attemptId: updated.id,
    });
  } catch (error) {
    console.error("POST /api/assessments/claim error:", error);
    return NextResponse.json(
      { error: "Failed to save result to account." },
      { status: 500 }
    );
  }
}
