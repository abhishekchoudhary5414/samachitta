import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { BlogStatus } from "@prisma/client";
import { deleteBlogImageFromDrive } from "@/lib/google/drive";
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
    const previous = await prisma.blog.findUnique({ where: { id }, select: { slug: true } });

    const data: Record<string, unknown> = {};
    if (body.title !== undefined) data.title = String(body.title).trim();
    if (body.slug !== undefined) {
      data.slug = String(body.slug)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "");
    }
    if (body.excerpt !== undefined) data.excerpt = String(body.excerpt).trim();
    if (body.content !== undefined) data.content = String(body.content);
    if (body.featuredImage !== undefined)
      data.featuredImage = body.featuredImage || null;
    if (body.categoryId !== undefined) data.categoryId = body.categoryId || null;
    if (Array.isArray(body.tags)) data.tags = body.tags;
    if (body.metaTitle !== undefined)
      data.metaTitle = body.metaTitle ? String(body.metaTitle).trim() : null;
    if (body.metaDescription !== undefined)
      data.metaDescription = body.metaDescription
        ? String(body.metaDescription).trim()
        : null;
    if (body.canonicalUrl !== undefined)
      data.canonicalUrl = body.canonicalUrl
        ? String(body.canonicalUrl).trim()
        : null;

    if (body.status !== undefined) {
      const nextStatus = body.status as BlogStatus;
      data.status = nextStatus;
      if (nextStatus === "PUBLISHED") {
        data.publishedAt = new Date();
      } else if (nextStatus === "SCHEDULED" && body.scheduledAt) {
        data.scheduledAt = new Date(body.scheduledAt);
      }
    }

    const updated = await prisma.blog.update({
      where: { id },
      data,
    });

    await revalidatePublicSeo(updated.status === "PUBLISHED" ? [`/blog/${updated.slug}`, ...(previous && previous.slug !== updated.slug ? [`/blog/${previous.slug}`] : [])] : previous ? [`/blog/${previous.slug}`] : []);
    return NextResponse.json({ blog: updated });
  } catch (error) {
    console.error("PATCH /api/admin/blogs/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update blog." },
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
    const blog = await prisma.blog.findUnique({ where: { id }, select: { slug: true } });
    const images = await prisma.blogImage.findMany({
      where: { blogId: id },
      select: { driveFileId: true },
    });

    for (const img of images) {
      await deleteBlogImageFromDrive(img.driveFileId).catch(() => {});
    }

    await prisma.blog.delete({ where: { id } });
    await revalidatePublicSeo(blog ? [`/blog/${blog.slug}`] : []);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/admin/blogs/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete blog." },
      { status: 500 }
    );
  }
}
