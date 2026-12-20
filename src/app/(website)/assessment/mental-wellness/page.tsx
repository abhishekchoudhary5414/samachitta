import React from "react";
import { prisma } from "@/lib/prisma";
import { pageMetadata } from "@/lib/seo/metadata";
import {
  DEFAULT_ANSWER_OPTIONS,
  MENTAL_WELLNESS_SLUG,
  type AnswerOptionDef,
} from "@/lib/assessments/questions";
import AssessmentRunner from "@/components/assessment/AssessmentRunner";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata("/assessment/mental-wellness");

export default async function MentalWellnessAssessmentPage() {
  const assessment = await prisma.assessment.findUnique({
    where: { slug: MENTAL_WELLNESS_SLUG },
    include: {
      questions: {
        where: { isActive: true },
        orderBy: { questionOrder: "asc" },
        select: {
          id: true,
          questionOrder: true,
          category: true,
          questionText: true,
        },
      },
    },
  });

  if (!assessment || !assessment.isActive) {
    return (
      <main>
        <AssessmentRunner
          title="Mental Wellness Assessment"
          slug={MENTAL_WELLNESS_SLUG}
          questions={[]}
          answerOptions={DEFAULT_ANSWER_OPTIONS}
        />
      </main>
    );
  }

  const answerOptions =
    (assessment.answerOptions as unknown as AnswerOptionDef[] | null) ||
    DEFAULT_ANSWER_OPTIONS;

  return (
    <main>
      <AssessmentRunner
        title={assessment.title}
        slug={assessment.slug}
        questions={assessment.questions}
        answerOptions={answerOptions}
      />
    </main>
  );
}
