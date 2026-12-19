import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatInTimezone } from "@/lib/scheduling/timezone";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { timezone: true },
    });
    const studentTz = user?.timezone || "America/New_York";

    const sessions = await prisma.courseSession.findMany({
      where: { studentId: session.userId },
      orderBy: [{ scheduledStartAt: "asc" }, { sessionNumber: "asc" }],
    });

    const formatted = sessions.map((s) => ({
      ...s,
      localTime: s.scheduledStartAt
        ? formatInTimezone(s.scheduledStartAt, studentTz)
        : "Pending Scheduling",
      studentTimezone: studentTz,
    }));

    return NextResponse.json({ timezone: studentTz, sessions: formatted });
  } catch (error) {
    console.error("GET /api/customer/sessions error:", error);
    return NextResponse.json(
      { error: "Failed to load sessions." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { sessionId, proposedStartAt, proposedEndAt, reason } = await req.json();
    if (!sessionId || !proposedStartAt || !proposedEndAt) {
      return NextResponse.json(
        { error: "Session ID and proposed times are required." },
        { status: 400 }
      );
    }

    const existing = await prisma.courseSession.findUnique({
      where: { id: sessionId },
    });
    if (!existing || existing.studentId !== session.userId) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }
    if (existing.sessionStatus === "COMPLETED") {
      return NextResponse.json(
        { error: "Completed sessions cannot be rescheduled." },
        { status: 400 }
      );
    }

    const config = await prisma.courseSessionConfig.findUnique({
      where: { courseId: existing.courseId },
    });
    const maxReschedules = config?.maximumReschedules ?? 3;
    if (existing.rescheduleCount >= maxReschedules) {
      return NextResponse.json(
        { error: `Maximum reschedule limit (${maxReschedules}) reached.` },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.sessionRescheduleHistory.create({
        data: {
          sessionId: existing.id,
          requestedById: session.userId,
          requestedByRole: "CUSTOMER",
          previousStartAt: existing.scheduledStartAt,
          previousEndAt: existing.scheduledEndAt,
          proposedStartAt: new Date(proposedStartAt),
          proposedEndAt: new Date(proposedEndAt),
          reason: reason || null,
          requestStatus: config?.requiresRescheduleApproval ? "PENDING" : "APPROVED",
          reviewedAt: config?.requiresRescheduleApproval ? null : new Date(),
        },
      });

      if (config?.requiresRescheduleApproval) {
        return existing;
      }

      return tx.courseSession.update({
        where: { id: existing.id },
        data: {
          scheduledStartAt: new Date(proposedStartAt),
          scheduledEndAt: new Date(proposedEndAt),
          rescheduleCount: { increment: 1 },
        },
      });
    });

    return NextResponse.json({ session: updated });
  } catch (error) {
    console.error("POST /api/customer/sessions error:", error);
    return NextResponse.json(
      { error: "Failed to reschedule session." },
      { status: 500 }
    );
  }
}
