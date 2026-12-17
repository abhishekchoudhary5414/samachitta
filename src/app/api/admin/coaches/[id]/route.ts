import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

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

    const data: Record<string, unknown> = {};
    if (body.designation !== undefined) data.designation = body.designation;
    if (body.shortBio !== undefined) data.shortBio = body.shortBio;
    if (body.biography !== undefined) data.biography = body.biography;
    if (body.status !== undefined) data.status = body.status;
    if (body.experienceYears !== undefined)
      data.experienceYears = Number(body.experienceYears);
    if (body.specializations !== undefined)
      data.specializations = body.specializations;
    if (body.languages !== undefined) data.languages = body.languages;

    const updated = await prisma.lifeCoach.update({
      where: { id },
      data,
    });

    if (Array.isArray(body.courseIds)) {
      await prisma.coachCourse.deleteMany({ where: { coachId: id } });
      if (body.courseIds.length > 0) {
        await prisma.coachCourse.createMany({
          data: body.courseIds.map((courseId: string) => ({
            coachId: id,
            courseId,
          })),
          skipDuplicates: true,
        });
      }
    }

    return NextResponse.json({ coach: updated });
  } catch (error) {
    console.error("PATCH /api/admin/coaches/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update life coach." },
      { status: 500 }
    );
  }
}
