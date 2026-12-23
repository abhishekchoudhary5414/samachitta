import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { z } from "zod";

const profileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  shortBio: z.string().trim().min(1).max(160).optional(),
  biography: z.string().trim().min(1).max(10000).optional(),
  profileImage: z.string().trim().max(500).refine((value) => !value || value.startsWith("/api/blogs/image/"), "Choose a valid uploaded profile photo.").optional(),
  philosophy: z.string().trim().max(2000).optional(),
  qualifications: z.string().trim().max(2000).optional(),
  certifications: z.string().trim().max(2000).optional(),
  specializations: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  languages: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
}).strict();

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "LIFE_COACH") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const coach = await prisma.lifeCoach.findUnique({
      where: { userId: session.userId },
      include: {
        user: { select: { name: true, email: true, countryCode: true, timezone: true } },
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

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);

    const weeklySessions = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(startOfToday);
      date.setDate(date.getDate() - (6 - i));
      const next = new Date(date);
      next.setDate(next.getDate() + 1);
      const value = studentMeetings.filter((meeting) =>
        meeting.startTime >= date && meeting.startTime < next
        && meeting.meetingStatus !== "CANCELLED"
      ).length;
      return { label: date.toLocaleDateString("en-US", { weekday: "short" }), value };
    });

    const monthlySessions = Array.from({ length: 6 }, (_, i) => {
      const end = new Date(startOfToday);
      end.setDate(end.getDate() - i * 7);
      const start = new Date(end);
      start.setDate(start.getDate() - 7);
      const value = studentMeetings.filter((meeting) =>
        meeting.startTime >= start && meeting.startTime < end
        && meeting.meetingStatus !== "CANCELLED"
      ).length;
      return { label: `W${6 - i}`, value };
    }).reverse();

    const practiceLevels = Array.from({ length: 84 }, (_, i) => {
      const date = new Date(startOfToday);
      date.setDate(date.getDate() - (83 - i));
      const next = new Date(date);
      next.setDate(next.getDate() + 1);
      const count = studentMeetings.filter((meeting) =>
        meeting.startTime >= date && meeting.startTime < next
        && meeting.meetingStatus !== "CANCELLED"
      ).length;
      return Math.min(count, 4);
    });

    const schedule = studentMeetings
      .filter((meeting) => meeting.startTime >= startOfToday && meeting.startTime < endOfToday)
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime())
      .map((meeting) => ({
        id: meeting.id,
        student: meeting.customer?.name || meeting.booking?.guestName || "Student",
        course: meeting.sessionType?.name || "Guided Session",
        time: meeting.booking?.scheduledTime || meeting.startTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        mode: "video" as const,
      }));

    const activity = [
      ...coach.sessionNotes.slice(0, 5).map((note) => ({
        id: note.id,
        text: `Session note saved for ${note.student.name}`,
        time: note.createdAt.toISOString(),
        kind: "note" as const,
      })),
      ...studentMeetings.slice(0, 5).map((meeting) => ({
        id: meeting.id,
        text: `${meeting.customer?.name || meeting.booking?.guestName || "Student"} session ${meeting.meetingStatus.toLowerCase()}`,
        time: meeting.startTime.toISOString(),
        kind: "student" as const,
      })),
    ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 8);

    const studentProgress: Array<{ id: string; name: string; progress: number }> = [];
    for (const assignment of coach.assignments) {
      if (!assignment.course) continue;
      const course = await prisma.course.findUnique({
        where: { id: assignment.course.id },
        select: { modules: { select: { lessons: { select: { id: true } } } } },
      });
      const lessonIds = course?.modules.flatMap((module) => module.lessons.map((lesson) => lesson.id)) || [];
      if (lessonIds.length === 0) continue;
      const completed = await prisma.lessonProgress.count({
        where: { userId: assignment.student.id, lessonId: { in: lessonIds }, completed: true },
      });
      studentProgress.push({
        id: assignment.student.id,
        name: assignment.student.name,
        progress: Math.round((completed / lessonIds.length) * 100),
      });
    }

    return NextResponse.json({ coach, studentMeetings, overview: { weeklySessions, monthlySessions, progressTrend: [], studentProgress, schedule, activity, practiceLevels } });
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

    const parsed = profileSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Check the profile fields and try again.", details: parsed.error.flatten() }, { status: 400 });
    }
    const body = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      if (body.name !== undefined) {
        await tx.user.update({ where: { id: session.userId }, data: { name: body.name } });
      }
      return tx.lifeCoach.update({
        where: { userId: session.userId },
        data: {
          ...(body.shortBio !== undefined ? { shortBio: body.shortBio } : {}),
          ...(body.biography !== undefined ? { biography: body.biography } : {}),
          ...(body.profileImage !== undefined ? { profileImage: body.profileImage || null } : {}),
          ...(body.philosophy !== undefined ? { philosophy: body.philosophy || null } : {}),
          ...(body.qualifications !== undefined ? { qualifications: body.qualifications || null } : {}),
          ...(body.certifications !== undefined ? { certifications: body.certifications || null } : {}),
          ...(body.specializations !== undefined ? { specializations: body.specializations } : {}),
          ...(body.languages !== undefined ? { languages: body.languages } : {}),
        },
      });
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
