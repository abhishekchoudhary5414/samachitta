import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { CourseLevel } from "@prisma/client";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        category: true,
        modules: {
          orderBy: { sortOrder: "asc" },
          include: { lessons: { orderBy: { sortOrder: "asc" } } },
        },
        images: true,
        _count: { select: { enrollments: true } },
      },
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }
    return NextResponse.json({ course });
  } catch (error) {
    console.error("GET /api/admin/courses/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load course." },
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

    const updated = await prisma.course.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
        ...(body.subtitle !== undefined ? { subtitle: body.subtitle } : {}),
        ...(body.description !== undefined
          ? { description: body.description }
          : {}),
        ...(body.categoryId !== undefined
          ? { categoryId: body.categoryId }
          : {}),
        ...(body.level !== undefined ? { level: body.level as CourseLevel } : {}),
        ...(body.language !== undefined ? { language: body.language } : {}),
        ...(body.durationLabel !== undefined
          ? { durationLabel: body.durationLabel }
          : {}),
        ...(body.priceUsd !== undefined
          ? { priceUsd: Math.round(Number(body.priceUsd)) }
          : {}),
        ...(body.discountPriceUsd !== undefined
          ? {
              discountPriceUsd: body.discountPriceUsd
                ? Math.round(Number(body.discountPriceUsd))
                : null,
            }
          : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
        ...(body.bannerUrl !== undefined ? { bannerUrl: body.bannerUrl } : {}),
        ...(body.sessionCount !== undefined
          ? { sessionCount: Number(body.sessionCount) || 1 }
          : {}),
        ...(Array.isArray(body.learningObjectives)
          ? { learningObjectives: body.learningObjectives }
          : {}),
        ...(Array.isArray(body.benefits) ? { benefits: body.benefits } : {}),
        ...(Array.isArray(body.whoShouldEnroll)
          ? { whoShouldEnroll: body.whoShouldEnroll }
          : {}),
        ...(Array.isArray(body.requirements)
          ? { requirements: body.requirements }
          : {}),
        ...(Array.isArray(body.faqs) ? { faqs: body.faqs } : {}),
        ...(body.isPublished !== undefined
          ? { isPublished: Boolean(body.isPublished) }
          : {}),
        ...(body.isFeatured !== undefined
          ? { isFeatured: Boolean(body.isFeatured) }
          : {}),
        ...(body.isArchived !== undefined
          ? { isArchived: Boolean(body.isArchived) }
          : {}),
        ...(body.metaTitle !== undefined ? { metaTitle: body.metaTitle } : {}),
        ...(body.metaDescription !== undefined
          ? { metaDescription: body.metaDescription }
          : {}),
        ...(body.ogImage !== undefined ? { ogImage: body.ogImage } : {}),
      },
    });

    return NextResponse.json({ course: updated });
  } catch (error) {
    console.error("PATCH /api/admin/courses/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update course." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const enrollmentCount = await prisma.enrollment.count({
      where: { courseId: id },
    });

    if (enrollmentCount > 0) {
      await prisma.course.update({
        where: { id },
        data: { isArchived: true, isPublished: false },
      });
      return NextResponse.json({ archived: true });
    }

    await prisma.course.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/admin/courses/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete course." },
      { status: 500 }
    );
  }
}
