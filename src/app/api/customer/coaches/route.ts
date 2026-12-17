import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const assignments = await prisma.coachStudentAssignment.findMany({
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
            user: { select: { name: true } },
          },
        },
        course: { select: { id: true, title: true, slug: true } },
      },
    });

    return NextResponse.json({ assignments });
  } catch (error) {
    console.error("GET /api/customer/coaches error:", error);
    return NextResponse.json(
      { error: "Failed to load your life coaches." },
      { status: 500 }
    );
  }
}
