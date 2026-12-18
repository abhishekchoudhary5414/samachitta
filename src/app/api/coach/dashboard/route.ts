import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "LIFE_COACH") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const coach = await prisma.lifeCoach.findUnique({
      where: { userId: session.userId },
      include: {
        user: { select: { name: true, email: true } },
        courses: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
                slug: true,
                durationLabel: true,
                _count: { select: { enrollments: true } },
              },
            },
          },
        },
        assignments: {
          orderBy: { createdAt: "desc" },
          include: {
            student: {
              select: { id: true, name: true, email: true, dob: true, gender: true },
            },
            course: { select: { id: true, title: true } },
          },
        },
        sessionNotes: {
          orderBy: { createdAt: "desc" },
          include: {
            student: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!coach) {
      return NextResponse.json(
        { error: "Life Coach profile not found." },
        { status: 404 }
      );
    }

    const assignedStudentIds = coach.assignments.map((a) => a.student.id);
    const studentMeetings = await prisma.meeting.findMany({
      where: {
        OR: [
          ...(assignedStudentIds.length > 0
            ? [{ customerId: { in: assignedStudentIds } }]
            : []),
          { booking: { notes: { contains: `coach:${coach.id}` } } },
        ],
      },
      orderBy: { startTime: "desc" },
      include: {
        customer: { select: { name: true, email: true } },
        sessionType: { select: { name: true } },
        booking: {
          select: { guestName: true, guestEmail: true, scheduledTime: true },
        },
      },
    });

    return NextResponse.json({ coach, studentMeetings });
  } catch (error) {
    console.error("GET /api/coach/dashboard error:", error);
    return NextResponse.json(
      { error: "Failed to load coach dashboard." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "LIFE_COACH") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const updated = await prisma.lifeCoach.update({
      where: { userId: session.userId },
      data: {
        ...(body.shortBio !== undefined ? { shortBio: body.shortBio } : {}),
        ...(body.biography !== undefined ? { biography: body.biography } : {}),
        ...(body.profileImage !== undefined
          ? { profileImage: body.profileImage }
          : {}),
        ...(Array.isArray(body.specializations)
          ? { specializations: body.specializations }
          : {}),
        ...(Array.isArray(body.languages)
          ? { languages: body.languages }
          : {}),
      },
    });

    return NextResponse.json({ coach: updated });
  } catch (error) {
    console.error("PATCH /api/coach/dashboard error:", error);
    return NextResponse.json(
      { error: "Failed to update profile." },
      { status: 500 }
    );
  }
}
