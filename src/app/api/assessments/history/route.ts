import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const attempts = await prisma.assessmentAttempt.findMany({
      where: { userId: session.userId },
      orderBy: { completedAt: "desc" },
      include: {
        assessment: {
          select: {
            title: true,
            slug: true,
            maximumScore: true,
          },
        },
      },
    });

    return NextResponse.json({
      attempts: attempts.map((a) => ({
        id: a.id,
        assessmentTitle: a.assessment.title,
        assessmentSlug: a.assessment.slug,
        totalScore: a.totalScore,
        maximumScore: a.assessment.maximumScore,
        resultCategory: a.resultCategory,
        completedAt: a.completedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/assessments/history error:", error);
    return NextResponse.json(
      { error: "Failed to load assessment history." },
      { status: 500 }
    );
  }
}
