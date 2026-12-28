import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession, hashPassword } from "@/lib/auth";
import { sendCoachWelcomeEmail } from "@/lib/mail/coach-emails";
import { isTimezoneInCountry } from "@/lib/country-timezone";
import { normalizePhoneNumber } from "@/lib/phone";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [coaches, courses, students, assignments, categories] =
      await Promise.all([
        prisma.lifeCoach.findMany({
          orderBy: { createdAt: "desc" },
          include: {
            user: { select: { id: true, name: true, email: true, status: true, phone: true, countryCode: true, timezone: true } },
            weeklyAvailability: true,
            courses: {
              include: { course: { select: { id: true, title: true, slug: true } } },
            },
            assignments: {
              include: {
                student: { select: { id: true, name: true, email: true } },
                course: { select: { id: true, title: true } },
              },
            },
          },
        }),
        prisma.course.findMany({
          where: { isPublished: true },
          orderBy: { title: "asc" },
          select: { id: true, title: true, slug: true },
        }),
        prisma.user.findMany({
          where: { role: "CUSTOMER" },
          orderBy: { name: "asc" },
          select: { id: true, name: true, email: true, dob: true, gender: true, countryCode: true, timezone: true },
        }),
        prisma.coachStudentAssignment.findMany({
          orderBy: { createdAt: "desc" },
          include: {
            coach: {
              include: { user: { select: { name: true, email: true } } },
            },
            student: { select: { id: true, name: true, email: true } },
            course: { select: { id: true, title: true } },
          },
        }),
        prisma.expertiseCategory.findMany({ orderBy: { name: "asc" } }),
      ]);

    const assignedStudentIds = new Set(
      assignments
        .filter((a) => a.assignmentStatus === "ACTIVE")
        .map((a) => a.studentId)
    );

    const analytics = {
      totalCoaches: coaches.length,
      activeCoaches: coaches.filter((c) => c.status === "ACTIVE").length,
      totalAssignedStudents: assignedStudentIds.size,
      totalActiveAssignments: assignments.filter(
        (a) => a.assignmentStatus === "ACTIVE"
      ).length,
      studentsWithoutCoach: students.filter(
        (s) => !assignedStudentIds.has(s.id)
      ).length,
      completedAssignments: assignments.filter(
        (a) => a.assignmentStatus === "COMPLETED"
      ).length,
    };

    return NextResponse.json({
      coaches,
      courses,
      students,
      assignments,
      categories,
      analytics,
    });
  } catch (error) {
    console.error("GET /api/admin/coaches error:", error);
    return NextResponse.json(
      { error: "Failed to load life coaches." },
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
      name,
      email,
      password,
      phone,
      countryCode,
      timezone,
      designation,
      shortBio,
      biography,
      philosophy,
      profileImage,
      coverImage,
      qualifications,
      certifications,
      experienceYears = 1,
      specializations = [],
      languages = ["English"],
      courseIds = [],
      availability,
      avatarUrl,
    } = body;

    if (!name || !email || !password || !designation || !shortBio || !biography) {
      return NextResponse.json(
        { error: "Name, email, password, designation, and bio are required." },
        { status: 400 }
      );
    }

    const normalizedCountry = typeof countryCode === "string" ? countryCode.trim().toUpperCase() : "";
    const normalizedTimezone = typeof timezone === "string" ? timezone.trim() : "";
    if (!/^[A-Z]{2}$/.test(normalizedCountry) || !isTimezoneInCountry(normalizedCountry, normalizedTimezone)) {
      return NextResponse.json({ error: "Select a valid coach country and matching time zone." }, { status: 400 });
    }
    const normalizedPhone = typeof phone === "string" ? normalizePhoneNumber(phone) : null;
    if (!normalizedPhone) {
      return NextResponse.json({ error: "Enter a valid international coach phone number." }, { status: 400 });
    }
    if (!availability || !Array.isArray(availability.days) || availability.days.length === 0) {
      return NextResponse.json({ error: "Choose at least one weekly availability day." }, { status: 400 });
    }
    const validClock = (value: unknown) => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    if (!validClock(availability.startLocal) || !validClock(availability.endLocal) || availability.startLocal >= availability.endLocal) {
      return NextResponse.json({ error: "Enter valid availability start and end times." }, { status: 400 });
    }
    if (!Number.isInteger(availability.sessionMinutes) || availability.sessionMinutes < 15 || availability.sessionMinutes > 240) {
      return NextResponse.json({ error: "Session duration must be from 15 to 240 minutes." }, { status: 400 });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return NextResponse.json(
        { error: "A user with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(String(password));
    let coach;
    try {
      coach = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: String(name).trim(),
            email: normalizedEmail,
            phone: normalizedPhone,
            passwordHash,
            role: "LIFE_COACH",
            status: "ACTIVE",
            countryCode: normalizedCountry,
            timezone: normalizedTimezone,
          },
        });

        const createdCoach = await tx.lifeCoach.create({
          data: {
            userId: user.id,
            designation: String(designation).trim(),
            shortBio: String(shortBio).trim(),
            biography: String(biography).trim(),
            philosophy: philosophy ? String(philosophy).trim() : null,
            profileImage: (profileImage || avatarUrl) ? String(profileImage || avatarUrl).trim() : null,
            coverImage: coverImage ? String(coverImage).trim() : null,
            phone: normalizedPhone,
            qualifications: qualifications ? String(qualifications).trim() : null,
            certifications: certifications ? String(certifications).trim() : null,
            experienceYears: Number(experienceYears) || 1,
            specializations: Array.isArray(specializations) ? specializations : [],
            languages: Array.isArray(languages) ? languages : ["English"],
            status: "ACTIVE",
            courses: {
              create: (Array.isArray(courseIds) ? courseIds : []).map(
                (courseId: string) => ({ courseId })
              ),
            },
            weeklyAvailability: {
              create: availability.days.map((day: number) => ({
                dayOfWeek: day,
                startLocal: availability.startLocal,
                endLocal: availability.endLocal,
                breakStartLocal: validClock(availability.breakStartLocal) ? availability.breakStartLocal : null,
                breakEndLocal: validClock(availability.breakEndLocal) ? availability.breakEndLocal : null,
                sessionMinutes: availability.sessionMinutes,
                timezone: normalizedTimezone,
                maxSessions: Number.isInteger(availability.maxSessionsPerDay) ? availability.maxSessionsPerDay : null,
              })),
            },
          },
        });

        return createdCoach;
      });
    } catch (error) {
      console.error("Transaction error:", error);
      const code = error instanceof Error && "code" in error ? error.code : undefined;
      const target = error instanceof Error && "meta" in error && error.meta && typeof error.meta === "object" && "target" in error.meta
        ? String(error.meta.target)
        : "";
      if (code === "P2002" && /email/i.test(target)) {
        return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });
      }
      throw error;
    }

    await sendCoachWelcomeEmail({
      to: normalizedEmail,
      name: String(name).trim(),
      password: String(password),
      designation: String(designation).trim(),
    }).catch((err) => console.error("Coach welcome email failed:", err));

    revalidateTag("homepage-life-coaches", "max");
    return NextResponse.json({ coach }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/coaches error:", error);
    return NextResponse.json(
      { error: "Failed to create life coach." },
      { status: 500 }
    );
  }
}
