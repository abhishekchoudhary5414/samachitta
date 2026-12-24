import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";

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
    const previous = await prisma.courseCategory.findUnique({ where: { id }, select: { slug: true, isPublished: true } });

    const updated = await prisma.courseCategory.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
        ...(body.shortDescription !== undefined
          ? { shortDescription: body.shortDescription }
          : {}),
        ...(body.description !== undefined
          ? { description: body.description }
          : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
        ...(body.imageAlt !== undefined ? { imageAlt: body.imageAlt } : {}),
        ...(body.displayOrder !== undefined
          ? { displayOrder: Number(body.displayOrder) }
          : {}),
        ...(body.seoTitle !== undefined ? { seoTitle: body.seoTitle } : {}),
        ...(body.seoDescription !== undefined
          ? { seoDescription: body.seoDescription }
          : {}),
        ...(body.isPublished !== undefined
          ? { isPublished: Boolean(body.isPublished) }
          : {}),
        ...(body.isFeatured !== undefined
          ? { isFeatured: Boolean(body.isFeatured) }
          : {}),
      },
    });

    revalidateTag("city-landing-categories", "max");
    revalidateTag("homepage-course-categories", "max");
    revalidateTag("public-courses", "max");
    await revalidatePublicSeo(updated.isPublished ? [`/courses/${updated.slug}`] : previous?.isPublished ? [`/courses/${updated.slug}`] : []);

    return NextResponse.json({ category: updated });
  } catch (error) {
    console.error("PATCH /api/admin/categories/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update category." },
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
    const category = await prisma.courseCategory.findUnique({ where: { id }, select: { slug: true, isPublished: true } });
    await prisma.courseCategory.delete({ where: { id } });
    revalidateTag("city-landing-categories", "max");
    revalidateTag("homepage-course-categories", "max");
    revalidateTag("public-courses", "max");
    await revalidatePublicSeo(category?.isPublished ? [`/courses/${category.slug}`] : []);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/admin/categories/[id] error:", error);
    return NextResponse.json(
      { error: "Cannot delete category with existing courses." },
      { status: 400 }
    );
  }
}
