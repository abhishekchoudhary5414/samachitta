import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { deleteBlogImageFromDrive } from "@/lib/google/drive";
import { slugify } from "@/lib/resources";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";

const inputSchema = z.object({ name: z.string().trim().min(2).max(100).optional(), slug: z.string().trim().min(2).max(120).optional(), description: z.string().max(2000).nullable().optional(), thumbnailDriveId: z.string().max(200).nullable().optional(), thumbnailUrl: z.string().max(500).nullable().optional(), displayOrder: z.number().int().min(0).optional(), isActive: z.boolean().optional() });

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid category details." }, { status: 400 });
  const data = { ...parsed.data, ...(parsed.data.slug ? { slug: slugify(parsed.data.slug) } : {}), ...(parsed.data.name && !parsed.data.slug ? { slug: slugify(parsed.data.name) } : {}) };
  try {
    const category = await prisma.resourceCategory.update({ where: { id }, data });
    await revalidatePublicSeo(["/free-resources"]);
    return Response.json({ category });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") return Response.json({ error: "Category name or slug already exists." }, { status: 409 });
    return Response.json({ error: "Could not update category." }, { status: 404 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  const category = await prisma.resourceCategory.findUnique({ where: { id }, include: { _count: { select: { resources: true } } } });
  if (!category) return Response.json({ error: "Category not found." }, { status: 404 });
  if (category._count.resources) return Response.json({ error: "This category has resources. Move them or deactivate the category instead." }, { status: 409 });
  await prisma.resourceCategory.delete({ where: { id } });
  if (category.thumbnailDriveId) await deleteBlogImageFromDrive(category.thumbnailDriveId).catch(() => {});
  await revalidatePublicSeo(["/free-resources"]);
  return Response.json({ deleted: true });
}
