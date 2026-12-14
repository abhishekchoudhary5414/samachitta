import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  questionUpsertSchema,
  reorderQuestionsSchema,
} from "@/lib/assessments/validation";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const parsed = questionUpsertSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid question data.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const question = await prisma.assessmentQuestion.create({
      data: {
        assessmentId: id,
        questionText: parsed.data.questionText,
        category: parsed.data.category,
        questionOrder: parsed.data.questionOrder,
        isActive: parsed.data.isActive,
      },
    });

    const count = await prisma.assessmentQuestion.count({
      where: { assessmentId: id, isActive: true },
    });
    await prisma.assessment.update({
      where: { id },
      data: { totalQuestions: count },
    });

    return NextResponse.json({ question }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/assessments/[id]/questions error:", error);
    return NextResponse.json(
      { error: "Failed to create question." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const parsed = reorderQuestionsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid reorder payload." },
        { status: 400 }
      );
    }

    // Offset orders temporarily to avoid unique constraint collision on (assessmentId, questionOrder)
    await prisma.$transaction(async (tx) => {
      for (let i = 0; i < parsed.data.orderedIds.length; i++) {
        await tx.assessmentQuestion.update({
          where: { id: parsed.data.orderedIds[i], assessmentId: id },
          data: { questionOrder: 1000 + i + 1 },
        });
      }
      for (let i = 0; i < parsed.data.orderedIds.length; i++) {
        await tx.assessmentQuestion.update({
          where: { id: parsed.data.orderedIds[i], assessmentId: id },
          data: { questionOrder: i + 1 },
        });
      }
    });

    return NextResponse.json({ reordered: true });
  } catch (error) {
    console.error("PATCH /api/admin/assessments/[id]/questions error:", error);
    return NextResponse.json(
      { error: "Failed to reorder questions." },
      { status: 500 }
    );
  }
}
