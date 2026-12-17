import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { coachId, studentId, studentIds, courseId, notes, startDate, endDate } =
      await req.json();

    const targetStudentIds: string[] = Array.isArray(studentIds)
      ? studentIds
      : studentId
      ? [studentId]
      : [];

    if (!coachId || targetStudentIds.length === 0) {
      return NextResponse.json(
        { error: "Coach and at least one student are required." },
        { status: 400 }
      );
    }

    const createdAssignments = [];
    for (const sid of targetStudentIds) {
      const duplicate = await prisma.coachStudentAssignment.findFirst({
        where: {
          coachId,
          studentId: sid,
          courseId: courseId || null,
          assignmentStatus: "ACTIVE",
        },
      });
      if (duplicate) continue;

      const assignment = await prisma.coachStudentAssignment.create({
        data: {
          coachId,
          studentId: sid,
          courseId: courseId || null,
          assignedBy: session.userId,
          assignmentStatus: "ACTIVE",
          startDate: startDate ? new Date(startDate) : new Date(),
          endDate: endDate ? new Date(endDate) : null,
          notes: notes || null,
        },
      });

      await prisma.coachAssignmentHistory.create({
        data: {
          assignmentId: assignment.id,
          previousCoachId: null,
          newCoachId: coachId,
          changedBy: session.userId,
          changeReason: "Direct admin assignment",
        },
      });

      createdAssignments.push(assignment);
    }

    if (createdAssignments.length === 0) {
      return NextResponse.json(
        {
          error:
            "All selected students already have active assignments with this coach for this course.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { assignments: createdAssignments, count: createdAssignments.length },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/coaches/assignments error:", error);
    return NextResponse.json(
      { error: "Failed to create assignment." },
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

    const { assignmentId, assignmentStatus, coachId } = await req.json();
    if (!assignmentId) {
      return NextResponse.json(
        { error: "Assignment ID is required." },
        { status: 400 }
      );
    }

    const updated = await prisma.coachStudentAssignment.update({
      where: { id: assignmentId },
      data: {
        ...(assignmentStatus ? { assignmentStatus } : {}),
        ...(coachId ? { coachId } : {}),
      },
    });

    return NextResponse.json({ assignment: updated });
  } catch (error) {
    console.error("PATCH /api/admin/coaches/assignments error:", error);
    return NextResponse.json(
      { error: "Failed to update assignment." },
      { status: 500 }
    );
  }
}
