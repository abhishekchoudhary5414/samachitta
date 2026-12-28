import type { FreeResourceStatus as FreeResourceStatusType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { resourceThumbnailUrl } from "@/lib/free-resource-presentation";

export const RESOURCE_TYPES = ["PDF", "VIDEO", "WORKBOOK", "WORKSHEET", "EBOOK"] as const;
export const RESOURCE_STATUSES = ["DRAFT", "PUBLISHED"] as const;

export function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
}

export function safeText(value: unknown, max = 5000): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

export function publicResourceSelect() {
  return {
    id: true, title: true, slug: true, subtitle: true, shortDescription: true, detailedDescription: true,
    resourceType: true, author: true, benefits: true, usageInstructions: true, tags: true,
    thumbnailUrl: true, thumbnailDriveId: true, videoUrl: true,
    videoSource: true, fileDriveId: true, originalFileName: true, mimeType: true, fileSize: true,
    pageCount: true, durationSeconds: true, isDownloadable: true, isFeatured: true,
    publishedAt: true, createdAt: true, updatedAt: true, viewCount: true,
    downloadCount: true, likeCount: true, metaTitle: true, metaDescription: true,
    primaryKeyword: true, secondaryKeywords: true, imageAltText: true, ogTitle: true,
    ogDescription: true, canonicalUrl: true, isIndexable: true,
    category: { select: { id: true, name: true, slug: true, description: true } },
  } as const;
}

export function isPublicResource(resource: { status: FreeResourceStatusType; isIndexable: boolean }) {
  return resource.status === "PUBLISHED";
}

export async function getPublicResource(slug: string) {
  const resource = await prisma.freeResource.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: publicResourceSelect(),
  });
  if (!resource) return null;
  return {
    ...resource,
    thumbnailUrl: resourceThumbnailUrl(
      resource.thumbnailUrl,
      resource.thumbnailDriveId,
    ),
  };
}

export function serializeResource<
  T extends {
    fileSize?: bigint | null;
    fileDriveId?: string | null;
    thumbnailUrl?: string | null;
    thumbnailDriveId?: string | null;
  },
>(resource: T) {
  const { fileDriveId, thumbnailDriveId, thumbnailUrl, ...publicResource } =
    resource;
  return {
    ...publicResource,
    ...(thumbnailUrl !== undefined || thumbnailDriveId !== undefined
      ? { thumbnailUrl: resourceThumbnailUrl(thumbnailUrl ?? null, thumbnailDriveId ?? null) }
      : {}),
    ...(fileDriveId !== undefined ? { hasFile: Boolean(fileDriveId) } : {}),
    ...(resource.fileSize !== undefined ? { fileSize: resource.fileSize?.toString() ?? null } : {}),
  };
}

export function validYouTubeUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (["www.youtube.com", "youtube.com", "m.youtube.com"].includes(url.hostname)) {
      const id = url.searchParams.get("v");
      if (id && /^[\w-]{11}$/.test(id)) return `https://www.youtube.com/embed/${id}`;
    }
    if (url.hostname === "youtu.be") {
      const id = url.pathname.slice(1);
      if (/^[\w-]{11}$/.test(id)) return `https://www.youtube.com/embed/${id}`;
    }
  } catch { /* malformed URL */ }
  return null;
}
