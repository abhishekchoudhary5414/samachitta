import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { updateAssessmentSchema } from "@/lib/assessments/validation";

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
    const parsed = updateAssessmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.title !== undefined) data.title = parsed.data.title;
    if (parsed.data.description !== undefined)
      data.description = parsed.data.description;
    if (parsed.data.isActive !== undefined) data.isActive = parsed.data.isActive;
    if (parsed.data.answerOptions !== undefined)
      data.answerOptions = parsed.data.answerOptions;
    if (parsed.data.resultCategories !== undefined)
      data.resultCategories = parsed.data.resultCategories;
    if (parsed.data.recommendations !== undefined)
      data.recommendations = parsed.data.recommendations;

    const updated = await prisma.assessment.update({
      where: { id },
      data,
    });

    return NextResponse.json({ assessment: updated });
  } catch (error) {
    console.error("PATCH /api/admin/assessments/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update assessment." },
      { status: 500 }
    );
  }
}
