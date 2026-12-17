import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [requests, coaches, courses] = await Promise.all([
      prisma.coachAssignmentRequest.findMany({
        where: { studentId: session.userId },
        orderBy: { createdAt: "desc" },
        include: {
          requestedCoach: {
            select: {
              id: true,
              designation: true,
              user: { select: { name: true } },
            },
          },
          offeredCoach: {
            select: {
              id: true,
              designation: true,
              user: { select: { name: true } },
            },
          },
          course: { select: { id: true, title: true } },
        },
      }),
      prisma.lifeCoach.findMany({
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "asc" },
        include: {
          user: { select: { name: true } },
          availability: true,
          courses: {
            include: { course: { select: { id: true, title: true } } },
          },
          _count: {
            select: {
              assignments: { where: { assignmentStatus: "ACTIVE" } },
            },
          },
        },
      }),
      prisma.course.findMany({
        where: { isPublished: true },
        orderBy: { title: "asc" },
        select: { id: true, title: true },
      }),
    ]);

    return NextResponse.json({ requests, coaches, courses });
  } catch (error) {
    console.error("GET /api/customer/coach-requests error:", error);
    return NextResponse.json(
      { error: "Failed to load coach requests." },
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

    const body = await req.json();
    const {
      requestType,
      requestedCoachId,
      courseId,
      wellnessGoals,
      guidancePreferences,
      preferredLanguage = "English",
      preferredSessionTiming,
      additionalMessage,
    } = body;

    if (!requestType || !wellnessGoals || !guidancePreferences) {
      return NextResponse.json(
        { error: "Wellness goals and guidance preferences are required." },
        { status: 400 }
      );
    }

    if (requestType === "PREFERRED_COACH" && !requestedCoachId) {
      return NextResponse.json(
        { error: "Please select a preferred Life Coach." },
        { status: 400 }
      );
    }

    // Prevent duplicate pending requests for the same student and course
    const existingPending = await prisma.coachAssignmentRequest.findFirst({
      where: {
        studentId: session.userId,
        courseId: courseId || null,
        status: { in: ["PENDING", "UNDER_REVIEW", "ALTERNATIVE_OFFERED"] },
      },
    });

    if (existingPending) {
      return NextResponse.json(
        {
          error:
            "You already have an active pending request for this course/program.",
        },
        { status: 409 }
      );
    }

    const created = await prisma.coachAssignmentRequest.create({
      data: {
        studentId: session.userId,
        requestedCoachId:
          requestType === "PREFERRED_COACH" ? requestedCoachId : null,
        courseId: courseId || null,
        requestType,
        wellnessGoals: String(wellnessGoals).trim(),
        guidancePreferences: String(guidancePreferences).trim(),
        preferredLanguage: String(preferredLanguage).trim(),
        preferredSessionTiming: preferredSessionTiming
          ? String(preferredSessionTiming).trim()
          : null,
        additionalMessage: additionalMessage
          ? String(additionalMessage).trim()
          : null,
        status: "PENDING",
      },
    });

    return NextResponse.json({ request: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/customer/coach-requests error:", error);
    return NextResponse.json(
      { error: "Failed to submit coach request." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { requestId, action } = await req.json();
    if (!requestId || !action) {
      return NextResponse.json(
        { error: "Request ID and action are required." },
        { status: 400 }
      );
    }

    const existing = await prisma.coachAssignmentRequest.findUnique({
      where: { id: requestId },
    });

    if (!existing || existing.studentId !== session.userId) {
      return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }

    if (action === "cancel") {
      if (existing.status !== "PENDING" && existing.status !== "UNDER_REVIEW") {
        return NextResponse.json(
          { error: "Only pending or under-review requests can be cancelled." },
          { status: 400 }
        );
      }
      const updated = await prisma.coachAssignmentRequest.update({
        where: { id: requestId },
        data: { status: "CANCELLED" },
      });
      return NextResponse.json({ request: updated });
    }

    if (action === "accept_alternative") {
      if (existing.status !== "ALTERNATIVE_OFFERED" || !existing.offeredCoachId) {
        return NextResponse.json(
          { error: "No alternative coach offer to accept." },
          { status: 400 }
        );
      }

      const result = await prisma.$transaction(async (tx) => {
        const assignment = await tx.coachStudentAssignment.create({
          data: {
            coachId: existing.offeredCoachId!,
            studentId: existing.studentId,
            courseId: existing.courseId,
            requestId: existing.id,
            assignedBy: existing.reviewedBy || existing.studentId,
            assignmentStatus: "ACTIVE",
            notes: existing.adminResponse || "Accepted alternative coach offer",
          },
        });

        await tx.coachAssignmentHistory.create({
          data: {
            assignmentId: assignment.id,
            previousCoachId: null,
            newCoachId: existing.offeredCoachId!,
            changedBy: existing.studentId,
            changeReason: "Student accepted alternative coach offer",
          },
        });

        const updatedReq = await tx.coachAssignmentRequest.update({
          where: { id: existing.id },
          data: { status: "APPROVED" },
        });

        return { assignment, request: updatedReq };
      });

      return NextResponse.json(result);
    }

    if (action === "decline_alternative") {
      if (existing.status !== "ALTERNATIVE_OFFERED") {
        return NextResponse.json(
          { error: "No alternative coach offer to decline." },
          { status: 400 }
        );
      }
      const updated = await prisma.coachAssignmentRequest.update({
        where: { id: requestId },
        data: { status: "DECLINED_BY_STUDENT" },
      });
      return NextResponse.json({ request: updated });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (error) {
    console.error("PATCH /api/customer/coach-requests error:", error);
    return NextResponse.json(
      { error: "Failed to update request." },
      { status: 500 }
    );
  }
}
