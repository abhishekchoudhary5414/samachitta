import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ANSWER_OPTIONS } from "@/lib/assessments/questions";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const assessment = await prisma.assessment.findUnique({
      where: { slug },
      include: {
        questions: {
          where: { isActive: true },
          orderBy: { questionOrder: "asc" },
          select: {
            id: true,
            questionText: true,
            questionOrder: true,
            category: true,
          },
        },
      },
    });

    if (!assessment || !assessment.isActive) {
      return NextResponse.json(
        { error: "Assessment not found or inactive." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: assessment.id,
      title: assessment.title,
      slug: assessment.slug,
      description: assessment.description,
      totalQuestions: assessment.questions.length,
      minimumScore: assessment.minimumScore,
      maximumScore: assessment.maximumScore,
      answerOptions: assessment.answerOptions || DEFAULT_ANSWER_OPTIONS,
      questions: assessment.questions,
    });
  } catch (error) {
    console.error("GET /api/assessments/[slug] error:", error);
    return NextResponse.json(
      { error: "Failed to load assessment." },
      { status: 500 }
    );
  }
}
