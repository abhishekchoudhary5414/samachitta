import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { questionUpsertSchema } from "@/lib/assessments/validation";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; questionId: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id, questionId } = await context.params;
    const body = await req.json();
    const parsed = questionUpsertSchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid question update." },
        { status: 400 }
      );
    }

    const updated = await prisma.assessmentQuestion.update({
      where: { id: questionId, assessmentId: id },
      data: parsed.data,
    });

    return NextResponse.json({ question: updated });
  } catch (error) {
    console.error(
      "PATCH /api/admin/assessments/[id]/questions/[questionId] error:",
      error
    );
    return NextResponse.json(
      { error: "Failed to update question." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string; questionId: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id, questionId } = await context.params;
    await prisma.assessmentQuestion.delete({
      where: { id: questionId, assessmentId: id },
    });

    const count = await prisma.assessmentQuestion.count({
      where: { assessmentId: id, isActive: true },
    });
    await prisma.assessment.update({
      where: { id },
      data: { totalQuestions: count },
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error(
      "DELETE /api/admin/assessments/[id]/questions/[questionId] error:",
      error
    );
    return NextResponse.json(
      { error: "Failed to delete question." },
      { status: 500 }
    );
  }
}
