import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { publicResourceSelect, serializeResource } from "@/lib/resources";
import { parseResourceVisitorId } from "@/lib/free-resource-visitor";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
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
  const visitorId = session?.role === "CUSTOMER" ? null : parseResourceVisitorId(request);
  const like = session?.role === "CUSTOMER"
    ? await prisma.resourceLike.findUnique({ where: { studentId_resourceId: { studentId: session.userId, resourceId: resource.id } }, select: { id: true } })
    : visitorId
      ? await prisma.resourceLike.findFirst({ where: { anonymousVisitorId: visitorId, resourceId: resource.id }, select: { id: true } })
      : null;
  return NextResponse.json(
    { resource: { ...serializeResource(resource), liked: Boolean(like) }, related: related.map(serializeResource), courseRecommendations },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
