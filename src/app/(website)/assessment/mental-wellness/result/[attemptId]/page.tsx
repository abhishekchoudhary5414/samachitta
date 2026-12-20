import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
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
import AssessmentResult from "@/components/assessment/AssessmentResult";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your Mental Wellness Result | SamaChitta",
  description:
    "View your personalized Mental Wellness Assessment score, breakdown, and supportive wellness recommendations.",
  robots: { index: false, follow: false, noarchive: true },
};

export default async function MentalWellnessResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const session = await getSession();

  const attempt = await prisma.assessmentAttempt.findUnique({
    where: { id: attemptId },
    include: {
      assessment: true,
      answers: {
        include: { question: true },
        orderBy: { question: { questionOrder: "asc" } },
      },
    },
  });

  if (!attempt) {
    notFound();
  }

  if (attempt.userId) {
    if (
      !session ||
      (session.userId !== attempt.userId && session.role !== "ADMIN")
    ) {
      notFound();
    }
  } else {
    const cookieStore = await cookies();
    const guestIds = (cookieStore.get("guest_attempt_ids")?.value || "")
      .split(",")
      .filter(Boolean);
    if (
      guestIds.length > 0 &&
      !guestIds.includes(attempt.id) &&
      session?.role !== "ADMIN"
    ) {
      notFound();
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

  return (
    <main>
      <AssessmentResult
        data={{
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
        }}
      />
    </main>
  );
}
