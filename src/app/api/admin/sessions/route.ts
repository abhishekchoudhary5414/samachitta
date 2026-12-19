import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatDualTimezone } from "@/lib/scheduling/timezone";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const sessions = await prisma.courseSession.findMany({
      orderBy: [{ scheduledStartAt: "asc" }, { createdAt: "desc" }],
      include: {
        rescheduleHistory: { orderBy: { createdAt: "desc" }, take: 5 },
      },
    });

    const userIds = Array.from(
      new Set(sessions.map((s) => s.studentId).filter(Boolean))
    );
    const coachIds = Array.from(
      new Set(sessions.map((s) => s.lifeCoachId).filter(Boolean) as string[])
    );
    const courseIds = Array.from(
      new Set(sessions.map((s) => s.courseId).filter(Boolean))
    );

    const [students, coaches, courses] = await Promise.all([
      prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true, email: true, timezone: true },
      }),
      prisma.lifeCoach.findMany({
        where: { id: { in: coachIds } },
        include: { user: { select: { name: true, timezone: true } } },
      }),
      prisma.course.findMany({
        where: { id: { in: courseIds } },
        select: { id: true, title: true, slug: true },
      }),
    ]);

    const studentMap = new Map(students.map((u) => [u.id, u]));
    const coachMap = new Map(coaches.map((c) => [c.id, c]));
    const courseMap = new Map(courses.map((c) => [c.id, c]));

    const now = new Date();
    const todayIst = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(now);

    const enriched = sessions.map((s) => {
      const student = studentMap.get(s.studentId);
      const coach = s.lifeCoachId ? coachMap.get(s.lifeCoachId) : null;
      const course = courseMap.get(s.courseId);
      const dual = s.scheduledStartAt
        ? formatDualTimezone(s.scheduledStartAt, s.studentTimezone)
        : { studentLocal: "Pending", ist: "Pending" };
      return {
        ...s,
        studentName: student?.name || "Student",
        studentEmail: student?.email || "",
        coachName: coach?.user?.name || "Unassigned",
        courseTitle: course?.title || "Course",
        studentLocalTime: dual.studentLocal,
        istTime: dual.ist,
      };
    });

    const summary = {
      total: enriched.length,
      today: enriched.filter(
        (s) =>
          s.scheduledStartAt &&
          new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
            new Date(s.scheduledStartAt)
          ) === todayIst
      ).length,
      upcoming: enriched.filter(
        (s) => s.sessionStatus === "SCHEDULED" && s.scheduledStartAt && new Date(s.scheduledStartAt) > now
      ).length,
      completed: enriched.filter((s) => s.sessionStatus === "COMPLETED").length,
      pending: enriched.filter((s) => s.sessionStatus === "PENDING_SCHEDULING").length,
      rescheduled: enriched.filter((s) => s.rescheduleCount > 0).length,
      cancelled: enriched.filter((s) => s.sessionStatus === "CANCELLED").length,
      missed: enriched.filter((s) => s.sessionStatus === "MISSED").length,
    };

    return NextResponse.json({ summary, sessions: enriched });
  } catch (error) {
    console.error("GET /api/admin/sessions error:", error);
    return NextResponse.json(
      { error: "Failed to load sessions." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const {
      id,
      sessionStatus,
      attendanceStatus,
      meetingUrl,
      lifeCoachId,
      scheduledStartAt,
      scheduledEndAt,
      reason,
    } = body;

    if (!id) {
      return NextResponse.json({ error: "Session ID required." }, { status: 400 });
    }

    const existing = await prisma.courseSession.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (scheduledStartAt && scheduledEndAt) {
        await tx.sessionRescheduleHistory.create({
          data: {
            sessionId: existing.id,
            requestedById: session.userId,
            requestedByRole: "ADMIN",
            previousStartAt: existing.scheduledStartAt,
            previousEndAt: existing.scheduledEndAt,
            proposedStartAt: new Date(scheduledStartAt),
            proposedEndAt: new Date(scheduledEndAt),
            reason: reason || "Admin rescheduled",
            requestStatus: "APPROVED",
            reviewedById: session.userId,
            reviewedAt: new Date(),
          },
        });
      }

      return tx.courseSession.update({
        where: { id },
        data: {
          ...(sessionStatus ? { sessionStatus } : {}),
          ...(sessionStatus === "COMPLETED" ? { completedAt: new Date() } : {}),
          ...(attendanceStatus ? { attendanceStatus } : {}),
          ...(meetingUrl !== undefined ? { meetingUrl } : {}),
          ...(lifeCoachId !== undefined ? { lifeCoachId } : {}),
          ...(scheduledStartAt
            ? {
                scheduledStartAt: new Date(scheduledStartAt),
                rescheduleCount: { increment: 1 },
              }
            : {}),
          ...(scheduledEndAt ? { scheduledEndAt: new Date(scheduledEndAt) } : {}),
        },
      });
    });

    return NextResponse.json({ session: updated });
  } catch (error) {
    console.error("PATCH /api/admin/sessions error:", error);
    return NextResponse.json(
      { error: "Failed to update session." },
      { status: 500 }
    );
  }
}
