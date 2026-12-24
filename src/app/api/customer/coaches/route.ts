import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "CUSTOMER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [assignments, coaches] = await Promise.all([
      prisma.coachStudentAssignment.findMany({
        where: { studentId: session.userId },
        orderBy: { createdAt: "desc" },
        include: {
          coach: {
            select: {
              id: true,
              designation: true,
              shortBio: true,
              profileImage: true,
              specializations: true,
              languages: true,
              experienceYears: true,
              status: true,
              user: { select: { name: true, email: true } },
            },
          },
          course: { select: { id: true, title: true, slug: true } },
        },
      }),
      prisma.lifeCoach.findMany({
        where: { status: "ACTIVE", user: { status: "ACTIVE" } },
        orderBy: [{ showOnHomepage: "desc" }, { createdAt: "desc" }],
        include: {
          user: { select: { id: true, name: true, email: true, status: true } },
        },
      }),
    ]);

    return NextResponse.json({ assignments, coaches });
  } catch (error) {
    console.error("GET /api/customer/coaches error:", error);
    return NextResponse.json(
      { error: "Failed to load life coaches." },
      { status: 500 }
    );
  }
}
