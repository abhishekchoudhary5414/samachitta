import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "LIFE_COACH") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const coach = await prisma.lifeCoach.findUnique({
      where: { userId: session.userId },
      select: { id: true },
    });
    if (!coach) {
      return NextResponse.json({ error: "Coach not found" }, { status: 404 });
    }

    const { studentId, courseId, privateNotes, sessionSummary } =
      await req.json();
    if (!studentId || !privateNotes) {
      return NextResponse.json(
        { error: "Student and private notes are required." },
        { status: 400 }
      );
    }

    // Verify student is assigned to this coach
    const assigned = await prisma.coachStudentAssignment.findFirst({
      where: { coachId: coach.id, studentId },
    });
    if (!assigned) {
      return NextResponse.json(
        { error: "You can only add notes for your assigned students." },
        { status: 403 }
      );
    }

    const note = await prisma.coachSessionNote.create({
      data: {
        coachId: coach.id,
        studentId,
        courseId: courseId || null,
        privateNotes: String(privateNotes).trim(),
        sessionSummary: sessionSummary ? String(sessionSummary).trim() : null,
      },
    });

    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    console.error("POST /api/coach/notes error:", error);
    return NextResponse.json(
      { error: "Failed to save session note." },
      { status: 500 }
    );
  }
}
