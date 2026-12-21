import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { slugify } from "@/lib/resources";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";

const categoryInput = z.object({ name: z.string().trim().min(2).max(100), slug: z.string().trim().min(2).max(120).optional(), description: z.string().max(2000).optional().nullable(), thumbnailDriveId: z.string().max(200).optional().nullable(), thumbnailUrl: z.string().max(500).optional().nullable(), displayOrder: z.number().int().min(0).default(0), isActive: z.boolean().default(true) });

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
  const categories = await prisma.resourceCategory.findMany({ include: { _count: { select: { resources: true } } }, orderBy: [{ displayOrder: "asc" }, { name: "asc" }] });
  return Response.json({ categories });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
  const parsed = categoryInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid category details." }, { status: 400 });
  const input = parsed.data;
  try {
    const category = await prisma.resourceCategory.create({ data: { ...input, slug: slugify(input.slug || input.name), description: input.description || null, thumbnailDriveId: input.thumbnailDriveId || null, thumbnailUrl: input.thumbnailUrl || null } });
    await revalidatePublicSeo(["/free-resources"]);
    return Response.json({ category }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") return Response.json({ error: "Category name or slug already exists." }, { status: 409 });
    return Response.json({ error: "Could not save category." }, { status: 500 });
  }
}
