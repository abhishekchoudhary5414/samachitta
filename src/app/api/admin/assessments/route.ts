import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createAssessmentSchema } from "@/lib/assessments/validation";
import { DEFAULT_ANSWER_OPTIONS } from "@/lib/assessments/questions";
import { DEFAULT_RESULT_CATEGORIES } from "@/lib/assessments/scoring";
import { DEFAULT_RECOMMENDATION_RULES } from "@/lib/assessments/recommendations";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const assessments = await prisma.assessment.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        questions: {
          orderBy: { questionOrder: "asc" },
        },
        _count: {
          select: { attempts: true },
        },
      },
    });

    // Aggregate participation statistics
    const stats = await prisma.assessmentAttempt.aggregate({
      _count: { id: true },
      _avg: { totalScore: true },
    });

    const recentAttempts = await prisma.assessmentAttempt.findMany({
      take: 25,
      orderBy: { completedAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        assessment: { select: { title: true, slug: true, maximumScore: true } },
      },
    });

    return NextResponse.json({
      assessments,
      stats: {
        totalAttempts: stats._count.id,
        averageScore: stats._avg.totalScore
          ? Number(stats._avg.totalScore.toFixed(1))
          : 0,
      },
      recentAttempts: recentAttempts.map((a) => ({
        id: a.id,
        userName: a.participantName || a.user?.name || "Guest User",
        userEmail: a.participantEmail || a.user?.email || null,
        userPhone: a.participantPhone || null,
        assessmentTitle: a.assessment.title,
        assessmentSlug: a.assessment.slug,
        totalScore: a.totalScore,
        maximumScore: a.assessment.maximumScore,
        resultCategory: a.resultCategory,
        completedAt: a.completedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/assessments error:", error);
    return NextResponse.json(
      { error: "Failed to load assessments." },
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
    const parsed = createAssessmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid assessment data.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.assessment.findUnique({
      where: { slug: parsed.data.slug },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An assessment with this slug already exists." },
        { status: 409 }
      );
    }

    const created = await prisma.assessment.create({
      data: {
        title: parsed.data.title,
        slug: parsed.data.slug,
        description: parsed.data.description,
        isActive: parsed.data.isActive,
        totalQuestions: 0,
        minimumScore: 0,
        maximumScore: 0,
        answerOptions: DEFAULT_ANSWER_OPTIONS as unknown as object,
        resultCategories: DEFAULT_RESULT_CATEGORIES as unknown as object,
        recommendations: DEFAULT_RECOMMENDATION_RULES as unknown as object,
      },
    });

    return NextResponse.json({ assessment: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/assessments error:", error);
    return NextResponse.json(
      { error: "Failed to create assessment." },
      { status: 500 }
    );
  }
}
