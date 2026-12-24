import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publicResourceSelect, serializeResource } from "@/lib/resources";
import { getSession } from "@/lib/auth";
import { parseResourceVisitorId } from "@/lib/free-resource-visitor";

const sortable = new Set(["latest", "popular", "downloads", "likes", "oldest"]);

const resourceTypes = ["PDF", "VIDEO", "WORKBOOK", "WORKSHEET", "EBOOK"] as const;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const page = Math.max(1, Math.min(10000, Number(params.get("page")) || 1));
  const limit = Math.max(1, Math.min(48, Number(params.get("limit")) || 12));
  const query = (params.get("q") || "").trim().slice(0, 100);
  const requestedType = params.get("type") as (typeof resourceTypes)[number] | null;
  const type = requestedType && resourceTypes.includes(requestedType) ? requestedType : null;
  const category = params.get("category");
  const sort = params.get("sort") || "latest";
  if (params.get("type") && !type) return NextResponse.json({ error: "Invalid resource type." }, { status: 400 });
  if (!sortable.has(sort)) return NextResponse.json({ error: "Invalid sort order." }, { status: 400 });

  const where = {
    status: "PUBLISHED" as const,
    ...(type ? { resourceType: type } : {}),
    ...(category ? { category: { slug: category, isActive: true } } : { category: { isActive: true } }),
    ...(query ? { OR: [{ title: { contains: query, mode: "insensitive" as const } }, { shortDescription: { contains: query, mode: "insensitive" as const } }, { tags: { has: query } }] } : {}),
  };
  const orderBy = sort === "oldest" ? [{ publishedAt: "asc" as const }, { createdAt: "asc" as const }] : sort === "popular" ? [{ viewCount: "desc" as const }, { publishedAt: "desc" as const }] : sort === "downloads" ? [{ downloadCount: "desc" as const }, { publishedAt: "desc" as const }] : sort === "likes" ? [{ likeCount: "desc" as const }, { publishedAt: "desc" as const }] : [{ publishedAt: "desc" as const }, { createdAt: "desc" as const }];
  const [total, resources, session] = await Promise.all([
    prisma.freeResource.count({ where }),
    prisma.freeResource.findMany({ where, select: publicResourceSelect(), orderBy, skip: (page - 1) * limit, take: limit }),
    getSession(),
  ]);
  const visitorId = parseResourceVisitorId(request);
  const likedIds = resources.length && session?.role === "CUSTOMER"
    ? await prisma.resourceLike.findMany({ where: { studentId: session.userId, resourceId: { in: resources.map((resource) => resource.id) } }, select: { resourceId: true } })
    : resources.length && visitorId
      ? await prisma.resourceLike.findMany({ where: { anonymousVisitorId: visitorId, resourceId: { in: resources.map((resource) => resource.id) } }, select: { resourceId: true } })
      : [];
  const liked = new Set(likedIds.map((entry) => entry.resourceId));
  return NextResponse.json(
    { resources: resources.map((item) => ({ ...serializeResource(item), liked: liked.has(item.id) })), total, page, pages: Math.ceil(total / limit) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
