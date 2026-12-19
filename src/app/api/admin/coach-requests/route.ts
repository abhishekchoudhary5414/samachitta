import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [requests, coaches, activeAssignments, totalCustomers] =
      await Promise.all([
        prisma.coachAssignmentRequest.findMany({
          orderBy: { createdAt: "desc" },
          include: {
            student: { select: { id: true, name: true, email: true } },
            requestedCoach: {
              include: {
                user: { select: { name: true } },
                availability: true,
                _count: {
                  select: {
                    assignments: { where: { assignmentStatus: "ACTIVE" } },
                  },
                },
              },
            },
            offeredCoach: {
              include: { user: { select: { name: true } } },
            },
            course: { select: { id: true, title: true } },
          },
        }),
        prisma.lifeCoach.findMany({
          orderBy: { createdAt: "asc" },
          include: {
            user: { select: { name: true, email: true } },
            availability: true,
            _count: {
              select: {
                assignments: { where: { assignmentStatus: "ACTIVE" } },
              },
            },
          },
        }),
        prisma.coachStudentAssignment.findMany({
          where: { assignmentStatus: "ACTIVE" },
          select: { studentId: true },
        }),
        prisma.user.count({ where: { role: "CUSTOMER" } }),
      ]);

    const assignedStudentIds = new Set(
      activeAssignments.map((a) => a.studentId)
    );

    const overview = {
      totalRequests: requests.length,
      pendingRequests: requests.filter((r) => r.status === "PENDING").length,
      underReviewRequests: requests.filter((r) => r.status === "UNDER_REVIEW")
        .length,
      approvedRequests: requests.filter((r) => r.status === "APPROVED").length,
      rejectedRequests: requests.filter((r) => r.status === "REJECTED").length,
      alternativeOffers: requests.filter(
        (r) => r.status === "ALTERNATIVE_OFFERED"
      ).length,
      activeAssignments: activeAssignments.length,
      studentsWithoutCoach: Math.max(
        0,
        totalCustomers - assignedStudentIds.size
      ),
    };

    return NextResponse.json({ requests, coaches, overview });
  } catch (error) {
    console.error("GET /api/admin/coach-requests error:", error);
    return NextResponse.json(
      { error: "Failed to load coach requests." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const {
      requestId,
      action,
      coachId,
      adminResponse,
      overrideCapacity,
      overrideReason,
    } = body;

    if (!requestId || !action) {
      return NextResponse.json(
        { error: "Request ID and action are required." },
        { status: 400 }
      );
    }

    const requestRecord = await prisma.coachAssignmentRequest.findUnique({
      where: { id: requestId },
    });
    if (!requestRecord) {
      return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }

    if (action === "under_review") {
      const updated = await prisma.coachAssignmentRequest.update({
        where: { id: requestId },
        data: {
          status: "UNDER_REVIEW",
          reviewedBy: session.userId,
          reviewedAt: new Date(),
        },
      });
      return NextResponse.json({ request: updated });
    }

    if (action === "reject") {
      if (!adminResponse) {
        return NextResponse.json(
          { error: "Rejection reason is required." },
          { status: 400 }
        );
      }
      const updated = await prisma.coachAssignmentRequest.update({
        where: { id: requestId },
        data: {
          status: "REJECTED",
          adminResponse: String(adminResponse).trim(),
          reviewedBy: session.userId,
          reviewedAt: new Date(),
        },
      });
      return NextResponse.json({ request: updated });
    }

    if (action === "cancel") {
      const updated = await prisma.coachAssignmentRequest.update({
        where: { id: requestId },
        data: {
          status: "CANCELLED",
          adminResponse: adminResponse ? String(adminResponse).trim() : null,
          reviewedBy: session.userId,
          reviewedAt: new Date(),
        },
      });
      return NextResponse.json({ request: updated });
    }

    if (action === "offer_alternative") {
      if (!coachId || !adminResponse) {
        return NextResponse.json(
          { error: "Alternative coach and explanation are required." },
          { status: 400 }
        );
      }

      const targetCoach = await prisma.lifeCoach.findUnique({
        where: { id: coachId },
      });
      if (!targetCoach || targetCoach.status !== "ACTIVE") {
        return NextResponse.json(
          { error: "Cannot offer an inactive Life Coach." },
          { status: 400 }
        );
      }

      const updated = await prisma.coachAssignmentRequest.update({
        where: { id: requestId },
        data: {
          status: "ALTERNATIVE_OFFERED",
          offeredCoachId: coachId,
          adminResponse: String(adminResponse).trim(),
          reviewedBy: session.userId,
          reviewedAt: new Date(),
        },
      });
      return NextResponse.json({ request: updated });
    }

    if (action === "approve_preferred" || action === "assign_recommended") {
      const targetCoachId =
        action === "approve_preferred"
          ? requestRecord.requestedCoachId
          : coachId;

      if (!targetCoachId) {
        return NextResponse.json(
          { error: "Target Life Coach ID is required." },
          { status: 400 }
        );
      }

      const targetCoach = await prisma.lifeCoach.findUnique({
        where: { id: targetCoachId },
        include: {
          availability: true,
          _count: {
            select: {
              assignments: { where: { assignmentStatus: "ACTIVE" } },
            },
          },
        },
      });

      if (!targetCoach || targetCoach.status !== "ACTIVE") {
        return NextResponse.json(
          { error: "Cannot assign an inactive Life Coach." },
          { status: 400 }
        );
      }

      const maxStudents = targetCoach.availability?.maxStudents ?? 15;
      const currentCount = targetCoach._count.assignments;
      if (currentCount >= maxStudents && !overrideCapacity) {
        return NextResponse.json(
          {
            error: `Coach is at maximum capacity (${currentCount}/${maxStudents}). Provide an explicit capacity override reason to proceed.`,
            capacityExceeded: true,
          },
          { status: 409 }
        );
      }

      const result = await prisma.$transaction(async (tx) => {
        const existingAssignment = await tx.coachStudentAssignment.findFirst({
          where: {
            studentId: requestRecord.studentId,
            assignmentStatus: "ACTIVE",
            ...(requestRecord.courseId
              ? { OR: [{ courseId: requestRecord.courseId }, { courseId: null }] }
              : {}),
          },
          orderBy: { updatedAt: "desc" },
        });

        const assignment = existingAssignment
          ? await tx.coachStudentAssignment.update({
              where: { id: existingAssignment.id },
              data: {
                coachId: targetCoachId,
                courseId: requestRecord.courseId,
                assignedBy: session.userId,
                assignmentStatus: "ACTIVE",
                requestId: requestRecord.id,
                notes: overrideCapacity
                  ? `Capacity Override: ${overrideReason || "Admin override"}`
                  : adminResponse || existingAssignment.notes,
              },
            })
          : await tx.coachStudentAssignment.create({
              data: {
                coachId: targetCoachId,
                studentId: requestRecord.studentId,
                courseId: requestRecord.courseId,
                requestId: requestRecord.id,
                assignedBy: session.userId,
                assignmentStatus: "ACTIVE",
                notes: overrideCapacity
                  ? `Capacity Override: ${overrideReason || "Admin override"}`
                  : adminResponse || null,
              },
            });

        await tx.coachAssignmentHistory.create({
          data: {
            assignmentId: assignment.id,
            previousCoachId: existingAssignment?.coachId ?? null,
            newCoachId: targetCoachId,
            changedBy: session.userId,
            changeReason:
              action === "approve_preferred"
                ? "Approved student preferred coach request"
                : "Assigned recommended coach by admin",
          },
        });

        const updatedReq = await tx.coachAssignmentRequest.update({
          where: { id: requestRecord.id },
          data: {
            status: "APPROVED",
            adminResponse: adminResponse ? String(adminResponse).trim() : null,
            reviewedBy: session.userId,
            reviewedAt: new Date(),
          },
        });

        return { assignment, request: updatedReq };
      });

      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    console.error("POST /api/admin/coach-requests error:", error);
    return NextResponse.json(
      { error: "Failed to process coach request." },
      { status: 500 }
    );
  }
}
