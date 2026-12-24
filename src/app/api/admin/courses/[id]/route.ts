import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { CourseLevel } from "@prisma/client";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";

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
    const previous = await prisma.course.findUnique({ where: { id }, select: { slug: true, isPublished: true, noIndex: true, isArchived: true } });
    const seo = body.seo && typeof body.seo === "object" ? body.seo as Record<string, unknown> : {};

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
        ...(body.metaTitle !== undefined || seo.title !== undefined ? { metaTitle: body.metaTitle ?? seo.title } : {}),
        ...(body.metaDescription !== undefined || seo.description !== undefined ? { metaDescription: body.metaDescription ?? seo.description } : {}),
        ...(body.canonicalUrl !== undefined || seo.canonicalPath !== undefined ? { canonicalUrl: body.canonicalUrl ?? seo.canonicalPath } : {}),
        ...(body.ogImage !== undefined || seo.ogImage !== undefined ? { ogImage: body.ogImage ?? seo.ogImage } : {}),
        ...(body.noIndex !== undefined || seo.noIndex !== undefined ? { noIndex: Boolean(body.noIndex ?? seo.noIndex) } : {}),
      },
    });

    const changedPaths = new Set<string>();
    if (previous?.isPublished && !previous.noIndex && !previous.isArchived) changedPaths.add(`/courses/${previous.slug}`);
    if (updated.isPublished && !updated.noIndex && !updated.isArchived) changedPaths.add(`/courses/${updated.slug}`);
    await revalidatePublicSeo([...changedPaths]);
    revalidateTag("homepage-course-categories", "max");
    revalidateTag("public-courses", "max");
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
    const course = await prisma.course.findUnique({ where: { id }, select: { slug: true, isPublished: true, noIndex: true, isArchived: true } });
    const enrollmentCount = await prisma.enrollment.count({
      where: { courseId: id },
    });

    if (enrollmentCount > 0) {
      await prisma.course.update({
        where: { id },
        data: { isArchived: true, isPublished: false },
      });
      revalidateTag("homepage-course-categories", "max");
      revalidateTag("public-courses", "max");
      await revalidatePublicSeo(course?.isPublished && !course.noIndex && !course.isArchived ? [`/courses/${course.slug}`] : []);
      return NextResponse.json({ archived: true });
    }

    await prisma.course.delete({ where: { id } });
    revalidateTag("homepage-course-categories", "max");
    revalidateTag("public-courses", "max");
    await revalidatePublicSeo(course?.isPublished && !course.noIndex && !course.isArchived ? [`/courses/${course.slug}`] : []);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/admin/courses/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete course." },
      { status: 500 }
    );
  }
}
