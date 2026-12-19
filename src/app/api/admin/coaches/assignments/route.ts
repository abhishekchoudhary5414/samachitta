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

    const coach = await prisma.lifeCoach.findUnique({
      where: { id: coachId },
      include: {
        availability: true,
        _count: {
          select: {
            assignments: { where: { assignmentStatus: "ACTIVE" } },
          },
        },
      },
    });
    if (!coach || coach.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Select a valid active Life Coach." },
        { status: 400 }
      );
    }

    const students = await prisma.user.findMany({
      where: { id: { in: targetStudentIds }, role: "CUSTOMER" },
      select: { id: true },
    });
    const validStudentIds = new Set(students.map((student) => student.id));
    const invalidStudentIds = targetStudentIds.filter((id) => !validStudentIds.has(id));
    if (invalidStudentIds.length > 0) {
      return NextResponse.json(
        { error: "One or more selected students are invalid." },
        { status: 400 }
      );
    }

    if (courseId) {
      const course = await prisma.course.findUnique({
        where: { id: courseId },
        select: { id: true },
      });
      if (!course)
        return NextResponse.json(
          { error: "Selected course is invalid." },
          { status: 400 }
        );
    }

    const assigned = [];
    for (const sid of targetStudentIds) {
      const existing = await prisma.coachStudentAssignment.findFirst({
        where: {
          studentId: sid,
          assignmentStatus: "ACTIVE",
          ...(courseId ? { OR: [{ courseId }, { courseId: null }] } : {}),
        },
        orderBy: { updatedAt: "desc" },
      });

      if (existing) {
        const previousCoachId = existing.coachId;
        const updated = await prisma.coachStudentAssignment.update({
          where: { id: existing.id },
          data: {
            coachId,
            courseId: courseId || null,
            assignedBy: session.userId,
            assignmentStatus: "ACTIVE",
            startDate: startDate ? new Date(startDate) : existing.startDate,
            endDate: endDate ? new Date(endDate) : null,
            notes: notes || existing.notes,
          },
        });

        await prisma.coachAssignmentHistory.create({
          data: {
            assignmentId: updated.id,
            previousCoachId,
            newCoachId: coachId,
            changedBy: session.userId,
            changeReason: previousCoachId === coachId
              ? "Direct admin assignment updated"
              : "Student reassigned by admin",
          },
        });
        assigned.push(updated);
        continue;
      }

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
      assigned.push(assignment);
    }

    return NextResponse.json(
      { assignments: assigned, count: assigned.length },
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
