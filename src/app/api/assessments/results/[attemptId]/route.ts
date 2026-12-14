import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  DEFAULT_RESULT_CATEGORIES,
  getResultCategory,
  type ResultCategoryDef,
} from "@/lib/assessments/scoring";
import {
  DEFAULT_RECOMMENDATION_RULES,
  getPersonalizedRecommendations,
  type RecommendationRule,
} from "@/lib/assessments/recommendations";

export async function GET(
  _req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await context.params;
    const session = await getSession();

    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: attemptId },
      include: {
        assessment: true,
        answers: {
          include: {
            question: true,
          },
          orderBy: {
            question: { questionOrder: "asc" },
          },
        },
      },
    });

    if (!attempt) {
      return NextResponse.json({ error: "Result not found." }, { status: 404 });
    }

    // Authorization check:
    // If attempt belongs to a user, only that user or ADMIN can view it.
    if (attempt.userId) {
      if (!session || (session.userId !== attempt.userId && session.role !== "ADMIN")) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
      }
    } else {
      // Guest attempt: verify via guest_attempt_ids cookie if present
      const cookieStore = await cookies();
      const guestIds = (cookieStore.get("guest_attempt_ids")?.value || "")
        .split(",")
        .filter(Boolean);
      if (guestIds.length > 0 && !guestIds.includes(attempt.id) && session?.role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
      }
    }

    const categories =
      (attempt.assessment.resultCategories as unknown as ResultCategoryDef[] | null) ||
      DEFAULT_RESULT_CATEGORIES;
    const categoryDetails = getResultCategory(attempt.totalScore, categories);

    const rules =
      (attempt.assessment.recommendations as unknown as RecommendationRule[] | null) ||
      DEFAULT_RECOMMENDATION_RULES;

    const breakdown = attempt.answers.map((a) => ({
      questionId: a.questionId,
      questionOrder: a.question.questionOrder,
      category: a.question.category,
      questionText: a.question.questionText,
      selectedAnswer: a.selectedAnswer,
      score: a.score,
    }));

    const recommendations = getPersonalizedRecommendations(
      breakdown.map((b) => ({ category: b.category, score: b.score })),
      rules
    );

    return NextResponse.json({
      attemptId: attempt.id,
      assessmentTitle: attempt.assessment.title,
      assessmentSlug: attempt.assessment.slug,
      totalScore: attempt.totalScore,
      minimumScore: attempt.assessment.minimumScore,
      maximumScore: attempt.assessment.maximumScore,
      completedAt: attempt.completedAt.toISOString(),
      isGuest: !attempt.userId,
      canClaim: !attempt.userId && Boolean(session),
      category: categoryDetails,
      breakdown,
      recommendations,
    });
  } catch (error) {
    console.error("GET /api/assessments/results/[attemptId] error:", error);
    return NextResponse.json(
      { error: "Failed to load assessment result." },
      { status: 500 }
    );
  }
}
