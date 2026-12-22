import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { submitAssessmentSchema } from "@/lib/assessments/validation";
import {
  DEFAULT_ANSWER_OPTIONS,
  type AnswerOptionDef,
} from "@/lib/assessments/questions";
import {
  calculateTotalScore,
  DEFAULT_RESULT_CATEGORIES,
  getResultCategory,
  type ResultCategoryDef,
} from "@/lib/assessments/scoring";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = submitAssessmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid assessment submission.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      assessmentSlug,
      participantName,
      participantEmail,
      participantPhone,
      answers,
    } = parsed.data;
    const session = await getSession();

    const assessment = await prisma.assessment.findUnique({
      where: { slug: assessmentSlug },
      include: {
        questions: {
          where: { isActive: true },
          orderBy: { questionOrder: "asc" },
        },
      },
    });

    if (!assessment || !assessment.isActive) {
      return NextResponse.json(
        { error: "Assessment not found or inactive." },
        { status: 404 }
      );
    }

    const activeQuestions = assessment.questions;
    if (answers.length !== activeQuestions.length) {
      return NextResponse.json(
        { error: `Please answer all ${activeQuestions.length} questions.` },
        { status: 400 }
      );
    }

    const optionDefs =
      (assessment.answerOptions as unknown as AnswerOptionDef[] | null) ||
      DEFAULT_ANSWER_OPTIONS;
    const optionMap = new Map(optionDefs.map((o) => [o.label, o.score]));
    const questionMap = new Map(activeQuestions.map((q) => [q.id, q]));

    const seenQuestionIds = new Set<string>();
    const validatedAnswers: Array<{
      questionId: string;
      selectedAnswer: string;
      score: number;
    }> = [];

    for (const ans of answers) {
      if (!questionMap.has(ans.questionId)) {
        return NextResponse.json(
          { error: "Invalid question ID in submission." },
          { status: 400 }
        );
      }
      if (seenQuestionIds.has(ans.questionId)) {
        return NextResponse.json(
          { error: "Duplicate question answer detected." },
          { status: 400 }
        );
      }
      const score = optionMap.get(ans.selectedAnswer);
      if (score === undefined) {
        return NextResponse.json(
          { error: `Invalid answer option: ${ans.selectedAnswer}` },
          { status: 400 }
        );
      }
      seenQuestionIds.add(ans.questionId);
      validatedAnswers.push({
        questionId: ans.questionId,
        selectedAnswer: ans.selectedAnswer,
        score,
      });
    }

    const totalScore = calculateTotalScore(validatedAnswers.map((a) => a.score));
    const categories =
      (assessment.resultCategories as unknown as ResultCategoryDef[] | null) ||
      DEFAULT_RESULT_CATEGORIES;
    const category = getResultCategory(totalScore, categories);

    const attempt = await prisma.assessmentAttempt.create({
      data: {
        userId: session?.userId ?? null,
        assessmentId: assessment.id,
        participantName: (participantName || session?.name || "Guest").trim(),
        participantEmail: (participantEmail || session?.email || "").trim().toLowerCase(),
        participantPhone: participantPhone ? participantPhone.trim() : null,
        marketingConsent: parsed.data.marketingConsent,
        marketingConsentAt: parsed.data.marketingConsent ? new Date() : null,
        totalScore,
        resultCategory: category.label,
        completedAt: new Date(),
        answers: {
          create: validatedAnswers,
        },
      },
    });

    if (session?.userId) {
      await prisma.user.update({
        where: { id: session.userId },
        data: { isAssessmentComplete: true },
      });
    }

    const response = NextResponse.json(
      {
        attemptId: attempt.id,
        totalScore,
        resultCategory: category.label,
      },
      { status: 201 }
    );

    if (!session) {
      const cookieStore = await cookies();
      const existing = cookieStore.get("guest_attempt_ids")?.value || "";
      const ids = existing ? existing.split(",").filter(Boolean) : [];
      if (!ids.includes(attempt.id)) {
        ids.push(attempt.id);
      }
      response.cookies.set("guest_attempt_ids", ids.slice(-10).join(","), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }

    return response;
  } catch (error) {
    console.error("POST /api/assessments/submit error:", error);
    return NextResponse.json(
      { error: "Failed to submit assessment." },
      { status: 500 }
    );
  }
}
