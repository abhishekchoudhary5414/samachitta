import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, hashPassword } from "@/lib/auth";
import { sendCoachWelcomeEmail } from "@/lib/mail/coach-emails";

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
            user: { select: { id: true, name: true, email: true, status: true } },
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
          select: { id: true, name: true, email: true, dob: true, gender: true },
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
    } = body;

    if (!name || !email || !password || !designation || !shortBio || !biography) {
      return NextResponse.json(
        { error: "Name, email, password, designation, and bio are required." },
        { status: 400 }
      );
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

    const coach = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: String(name).trim(),
          email: normalizedEmail,
          passwordHash,
          role: "LIFE_COACH",
          status: "ACTIVE",
        },
      });

      const createdCoach = await tx.lifeCoach.create({
        data: {
          userId: user.id,
          designation: String(designation).trim(),
          shortBio: String(shortBio).trim(),
          biography: String(biography).trim(),
          philosophy: philosophy ? String(philosophy).trim() : null,
          profileImage: profileImage ? String(profileImage).trim() : null,
          coverImage: coverImage ? String(coverImage).trim() : null,
          phone: phone ? String(phone).trim() : null,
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
        },
      });

      return createdCoach;
    });

    await sendCoachWelcomeEmail({
      to: normalizedEmail,
      name: String(name).trim(),
      password: String(password),
      designation: String(designation).trim(),
    }).catch((err) => console.error("Coach welcome email failed:", err));

    return NextResponse.json({ coach }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/coaches error:", error);
    return NextResponse.json(
      { error: "Failed to create life coach." },
      { status: 500 }
    );
  }
}
