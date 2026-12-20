import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { publicResourceSelect, serializeResource } from "@/lib/resources";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const resource = await prisma.freeResource.findFirst({
    where: { status: "PUBLISHED", OR: [{ id }, { slug: id }] },
    select: publicResourceSelect(),
  });
  if (!resource) return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  const [session, related, courseRecommendations] = await Promise.all([
    getSession(),
    prisma.freeResource.findMany({ where: { status: "PUBLISHED", categoryId: resource.category.id, id: { not: resource.id } }, select: publicResourceSelect(), orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }], take: 4 }),
    prisma.course.findMany({ where: { isPublished: true, isArchived: false, category: { isPublished: true } }, select: { title: true, slug: true, subtitle: true, imageUrl: true }, orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }], take: 3 }),
  ]);
  const liked = session?.role === "CUSTOMER" ? Boolean(await prisma.resourceLike.findUnique({ where: { studentId_resourceId: { studentId: session.userId, resourceId: resource.id } }, select: { id: true } })) : false;
  return NextResponse.json({ resource: { ...serializeResource(resource), liked }, related: related.map(serializeResource), courseRecommendations });
}
