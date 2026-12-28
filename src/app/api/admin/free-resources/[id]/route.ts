import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { deleteBlogImageFromDrive } from "@/lib/google/drive";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";
import { slugify, validYouTubeUrl } from "@/lib/resources";

const patchSchema = z.object({
  title: z.string().trim().min(2).max(180).optional(), slug: z.string().trim().min(2).max(120).optional(), categoryId: z.string().min(1).optional(), subtitle: z.string().trim().max(250).nullable().optional(), shortDescription: z.string().trim().min(5).max(320).optional(), detailedDescription: z.string().trim().min(5).max(20000).optional(), resourceType: z.enum(["PDF", "VIDEO", "WORKBOOK", "WORKSHEET", "EBOOK"]).optional(), author: z.string().trim().max(120).nullable().optional(), benefits: z.array(z.string().max(250)).max(30).optional(), usageInstructions: z.string().max(6000).nullable().optional(), tags: z.array(z.string().max(40)).max(30).optional(), thumbnailDriveId: z.string().max(200).nullable().optional(), thumbnailUrl: z.string().max(500).nullable().optional(), fileDriveId: z.string().max(200).nullable().optional(), videoUrl: z.string().max(500).nullable().optional(), videoSource: z.enum(["DRIVE", "YOUTUBE"]).nullable().optional(), originalFileName: z.string().max(255).nullable().optional(), mimeType: z.string().max(120).nullable().optional(), fileSize: z.union([z.string().regex(/^\d+$/), z.number().int().nonnegative()]).nullable().optional(), pageCount: z.number().int().min(0).nullable().optional(), durationSeconds: z.number().int().min(0).nullable().optional(), isDownloadable: z.boolean().optional(), isFeatured: z.boolean().optional(), status: z.enum(["DRAFT", "PUBLISHED"]).optional(), displayOrder: z.number().int().min(0).optional(), metaTitle: z.string().max(180).nullable().optional(), metaDescription: z.string().max(320).nullable().optional(), primaryKeyword: z.string().max(100).nullable().optional(), secondaryKeywords: z.array(z.string().max(100)).max(20).optional(), imageAltText: z.string().max(250).nullable().optional(), ogTitle: z.string().max(180).nullable().optional(), ogDescription: z.string().max(320).nullable().optional(), canonicalUrl: z.string().url().max(500).nullable().optional(), isIndexable: z.boolean().optional(),
});

async function adminOnly() { const session = await getSession(); return session?.role === "ADMIN" ? session : null; }

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await adminOnly())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  const resource = await prisma.freeResource.findUnique({ where: { id }, include: { category: true } });
  if (!resource) return Response.json({ error: "Resource not found." }, { status: 404 });
  return Response.json({ resource: { ...resource, fileSize: resource.fileSize?.toString() ?? null } });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await adminOnly())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  const current = await prisma.freeResource.findUnique({ where: { id }, select: { slug: true, status: true, isIndexable: true, resourceType: true, fileDriveId: true, videoUrl: true, videoSource: true } });
  if (!current) return Response.json({ error: "Resource not found." }, { status: 404 });
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid resource details.", details: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  const effectiveType = input.resourceType ?? current.resourceType;
  const effectiveFile = input.fileDriveId !== undefined ? input.fileDriveId : current.fileDriveId;
  const effectiveVideoUrl = input.videoUrl !== undefined ? input.videoUrl : current.videoUrl;
  const effectiveVideoSource = input.videoSource !== undefined ? input.videoSource : current.videoSource;
  const publishing = (input.status ?? current.status) === "PUBLISHED";
  if (publishing && effectiveType === "VIDEO") {
    const youtubeVideo = effectiveVideoSource === "YOUTUBE" && Boolean(validYouTubeUrl(effectiveVideoUrl || ""));
    const driveVideo = Boolean(effectiveFile && effectiveVideoSource !== "YOUTUBE");
    if (!youtubeVideo && !driveVideo) {
      return Response.json({ error: "Add a valid YouTube video or upload a video file before publishing." }, { status: 400 });
    }
  } else if (publishing && !effectiveFile) {
    return Response.json({ error: "Upload a resource file before publishing." }, { status: 400 });
  }
  if (effectiveVideoSource === "YOUTUBE" && effectiveType !== "VIDEO") {
    return Response.json({ error: "YouTube URLs are only valid for video resources." }, { status: 400 });
  }
  if (effectiveVideoSource === "YOUTUBE" && effectiveVideoUrl && !validYouTubeUrl(effectiveVideoUrl)) {
    return Response.json({ error: "Enter a valid YouTube video URL." }, { status: 400 });
  }
  const update: Record<string, unknown> = { ...input };
  if (input.slug !== undefined) update.slug = slugify(input.slug);
  if (input.subtitle !== undefined) update.subtitle = input.subtitle || null;
  if (input.fileSize !== undefined) update.fileSize = input.fileSize === null ? null : BigInt(input.fileSize);
  if (input.categoryId) {
    const category = await prisma.resourceCategory.findFirst({ where: { id: input.categoryId, isActive: true }, select: { id: true } });
    if (!category) return Response.json({ error: "Select an active resource category." }, { status: 400 });
  }
  if (input.videoSource === "YOUTUBE" && input.videoUrl !== undefined && !validYouTubeUrl(input.videoUrl || "")) return Response.json({ error: "Enter a valid YouTube video URL." }, { status: 400 });
  if (input.videoSource === "YOUTUBE" && input.videoUrl) update.videoUrl = validYouTubeUrl(input.videoUrl);
  if (input.status === "PUBLISHED") update.publishedAt = current.status === "PUBLISHED" ? undefined : new Date();
  if (input.status === "DRAFT") update.publishedAt = null;
  try {
    const resource = await prisma.freeResource.update({ where: { id }, data: update });
    const changedPaths = new Set<string>();
    if (current.status === "PUBLISHED" && current.isIndexable) changedPaths.add(`/free-resources/${current.slug}`);
    if (resource.status === "PUBLISHED" && resource.isIndexable) changedPaths.add(`/free-resources/${resource.slug}`);
    await revalidatePublicSeo(["/free-resources", ...changedPaths]);
    return Response.json({ resource: { ...resource, fileSize: resource.fileSize?.toString() ?? null } });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") return Response.json({ error: "That resource slug is already in use." }, { status: 409 });
    return Response.json({ error: "Could not update this resource." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await adminOnly())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  const resource = await prisma.freeResource.findUnique({ where: { id }, select: { slug: true, status: true, isIndexable: true, fileDriveId: true, thumbnailDriveId: true } });
  if (!resource) return Response.json({ error: "Resource not found." }, { status: 404 });
  await prisma.freeResource.delete({ where: { id } });
  for (const driveId of new Set([resource.fileDriveId, resource.thumbnailDriveId].filter((value): value is string => Boolean(value)))) {
    await deleteBlogImageFromDrive(driveId).catch(() => {});
  }
  await revalidatePublicSeo(["/free-resources", ...(resource.status === "PUBLISHED" && resource.isIndexable ? [`/free-resources/${resource.slug}`] : [])]);
  return Response.json({ deleted: true });
}
