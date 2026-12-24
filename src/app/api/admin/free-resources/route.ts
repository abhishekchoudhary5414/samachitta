import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";
import { RESOURCE_STATUSES, RESOURCE_TYPES, safeText, slugify, validYouTubeUrl } from "@/lib/resources";

const schema = z.object({
  title: z.string().trim().min(2).max(180), slug: z.string().trim().min(2).max(120), categoryId: z.string().min(1),
  shortDescription: z.string().trim().min(5).max(320), detailedDescription: z.string().trim().min(5).max(20000),
  resourceType: z.enum(RESOURCE_TYPES),
  author: z.string().trim().max(120).optional().nullable(), benefits: z.array(z.string().max(250)).max(30).default([]), usageInstructions: z.string().max(6000).optional().nullable(), tags: z.array(z.string().max(40)).max(30).default([]),
  thumbnailDriveId: z.string().max(200).optional().nullable(), thumbnailUrl: z.string().max(500).optional().nullable(), fileDriveId: z.string().max(200).optional().nullable(), videoUrl: z.string().max(500).optional().nullable(), videoSource: z.enum(["DRIVE", "YOUTUBE"]).optional().nullable(), originalFileName: z.string().max(255).optional().nullable(), mimeType: z.string().max(120).optional().nullable(), fileSize: z.union([z.string(), z.number()]).optional().nullable(), pageCount: z.number().int().min(0).optional().nullable(), durationSeconds: z.number().int().min(0).optional().nullable(),
  isDownloadable: z.boolean().default(true), isFeatured: z.boolean().default(false), status: z.enum(RESOURCE_STATUSES).default("DRAFT"), displayOrder: z.number().int().min(0).default(0), metaTitle: z.string().max(180).optional().nullable(), metaDescription: z.string().max(320).optional().nullable(), primaryKeyword: z.string().max(100).optional().nullable(), secondaryKeywords: z.array(z.string().max(100)).max(20).default([]), imageAltText: z.string().max(250).optional().nullable(), ogTitle: z.string().max(180).optional().nullable(), ogDescription: z.string().max(320).optional().nullable(), canonicalUrl: z.string().url().max(500).optional().or(z.literal("")).nullable(), isIndexable: z.boolean().default(true),
});

async function adminOnly() {
  const session = await getSession();
  return session?.role === "ADMIN" ? session : null;
}

export async function GET(request: Request) {
  if (!(await adminOnly())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit")) || 20));
  const query = safeText(url.searchParams.get("q"), 100);
  const status = url.searchParams.get("status");
  const type = url.searchParams.get("type");
  const statusFilter = status && RESOURCE_STATUSES.includes(status as (typeof RESOURCE_STATUSES)[number]) ? status as (typeof RESOURCE_STATUSES)[number] : undefined;
  const typeFilter = type && RESOURCE_TYPES.includes(type as (typeof RESOURCE_TYPES)[number]) ? type as (typeof RESOURCE_TYPES)[number] : undefined;
  const where = { ...(statusFilter ? { status: statusFilter } : {}), ...(typeFilter ? { resourceType: typeFilter } : {}), ...(query ? { OR: [{ title: { contains: query, mode: "insensitive" as const } }, { slug: { contains: query, mode: "insensitive" as const } }] } : {}) };
  const [total, resources, categories, resourceViews, resourceDownloads, resourceLikes] = await Promise.all([
    prisma.freeResource.count({ where }),
    prisma.freeResource.findMany({ where, include: { category: { select: { id: true, name: true, slug: true } } }, orderBy: [{ displayOrder: "asc" }, { updatedAt: "desc" }], skip: (page - 1) * limit, take: limit }),
    prisma.resourceCategory.findMany({ where: { isActive: true }, orderBy: [{ displayOrder: "asc" }, { name: "asc" }] }),
    prisma.resourceView.groupBy({ by: ["resourceId"], _count: { _all: true } }),
    prisma.resourceDownload.groupBy({ by: ["resourceId"], _count: { _all: true } }),
    prisma.resourceLike.groupBy({ by: ["resourceId"], _count: { _all: true } }),
  ]);
  const views = new Map(resourceViews.map(({ resourceId, _count }) => [resourceId, _count._all]));
  const downloads = new Map(resourceDownloads.map(({ resourceId, _count }) => [resourceId, _count._all]));
  const likes = new Map(resourceLikes.map(({ resourceId, _count }) => [resourceId, _count._all]));
  return Response.json({
    resources: resources.map((item) => ({
      ...item,
      viewCount: views.get(item.id) ?? 0,
      downloadCount: downloads.get(item.id) ?? 0,
      likeCount: likes.get(item.id) ?? 0,
      fileSize: item.fileSize?.toString() ?? null,
    })),
    categories,
    total,
    page,
    pages: Math.ceil(total / limit),
  });
}

export async function POST(request: Request) {
  const session = await adminOnly();
  if (!session) return Response.json({ error: "Forbidden" }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid resource details.", details: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;
  const cleanSlug = slugify(data.slug || data.title);
  if (!cleanSlug) return Response.json({ error: "A valid slug is required." }, { status: 400 });
  const category = await prisma.resourceCategory.findFirst({ where: { id: data.categoryId, isActive: true }, select: { id: true } });
  if (!category) return Response.json({ error: "Select an active resource category." }, { status: 400 });
  if (data.status === "PUBLISHED" && data.resourceType === "VIDEO" && !(data.fileDriveId || (data.videoSource === "YOUTUBE" && validYouTubeUrl(data.videoUrl || "")))) return Response.json({ error: "Upload a video file or provide a valid YouTube URL before publishing." }, { status: 400 });
  if (data.status === "PUBLISHED" && data.resourceType !== "VIDEO" && !data.fileDriveId) return Response.json({ error: "Upload a resource file before publishing." }, { status: 400 });
  if (data.videoSource === "YOUTUBE" && data.resourceType !== "VIDEO") return Response.json({ error: "YouTube URLs are only valid for video resources." }, { status: 400 });
  if (data.videoSource === "YOUTUBE" && !validYouTubeUrl(data.videoUrl || "")) return Response.json({ error: "Enter a valid YouTube video URL." }, { status: 400 });
  try {
    const resource = await prisma.freeResource.create({ data: {
      ...data,
      ...(data.videoSource === "YOUTUBE" ? { videoUrl: validYouTubeUrl(data.videoUrl || "") } : {}),
      slug: cleanSlug,
      author: data.author || null,
      usageInstructions: data.usageInstructions || null,
      thumbnailDriveId: data.thumbnailDriveId || null,
      thumbnailUrl: data.thumbnailUrl || null,
      fileDriveId: data.fileDriveId || null,
      videoUrl: data.videoUrl || null,
      originalFileName: data.originalFileName || null,
      mimeType: data.mimeType || null,
      fileSize: data.fileSize ? BigInt(data.fileSize) : null,
      canonicalUrl: data.canonicalUrl || null,
      publishedAt: data.status === "PUBLISHED" ? new Date() : null,
      createdBy: session.userId,
    } });
    await revalidatePublicSeo(["/free-resources", ...(resource.status === "PUBLISHED" && resource.isIndexable ? [`/free-resources/${resource.slug}`] : [])]);
    return Response.json({ resource: { ...resource, fileSize: resource.fileSize?.toString() ?? null } }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") return Response.json({ error: "That resource slug is already in use." }, { status: 409 });
    return Response.json({ error: "Could not save this resource." }, { status: 500 });
  }
}
