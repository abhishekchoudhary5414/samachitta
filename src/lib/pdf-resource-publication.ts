import { prisma } from "@/lib/prisma";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";

export class PdfPublicationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function publishPdfResourceDocument(id: string) {
  const document = await prisma.pdfResourceDocument.findUnique({
    where: { id },
  });
  if (!document) throw new PdfPublicationError("Document not found.", 404);
  if (!document.fileDriveId || !document.pageCount) {
    throw new PdfPublicationError("Generate this PDF before publishing.", 409);
  }
  if (!document.markdown.trim()) {
    throw new PdfPublicationError(
      "Add content before publishing this resource.",
      409,
    );
  }
  if (document.status === "ARCHIVED") {
    throw new PdfPublicationError(
      "Restore this archived document to a draft before publishing.",
      409,
    );
  }
  if (document.status === "PUBLISHED" && document.resourceId) {
    return { document, resourceId: document.resourceId };
  }

  const existingResource = document.resourceId
    ? await prisma.freeResource.findUnique({
        where: { id: document.resourceId },
        select: { id: true, slug: true },
      })
    : null;
  const publishedSlug = existingResource?.slug ?? document.slug;
  const slugConflict = await prisma.freeResource.findFirst({
    where: {
      slug: publishedSlug,
      ...(existingResource ? { id: { not: existingResource.id } } : {}),
    },
    select: { id: true },
  });
  if (slugConflict) {
    throw new PdfPublicationError(
      "A Free Resource already uses this slug. Change the builder slug before publishing.",
      409,
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const resourceData = {
      title: document.title,
      slug: publishedSlug,
      subtitle: document.subtitle,
      shortDescription: document.shortDescription,
      detailedDescription:
        document.markdown.slice(0, 20_000) || document.shortDescription,
      author: document.author,
      tags: document.tags,
      categoryId: document.categoryId,
      thumbnailDriveId: document.thumbnailDriveId || document.coverDriveId,
      fileDriveId: document.fileDriveId,
      originalFileName: `${document.slug}.pdf`,
      mimeType: "application/pdf",
      fileSize: document.fileSize,
      pageCount: document.pageCount,
      isDownloadable: document.isDownloadable,
      isFeatured: document.isFeatured,
      resourceType: "PDF" as const,
      status: "PUBLISHED" as const,
      publishedAt: new Date(),
    };
    const resource = existingResource
      ? await tx.freeResource.update({
          where: { id: existingResource.id },
          data: resourceData,
        })
      : await tx.freeResource.create({
          data: { ...resourceData, createdBy: document.createdBy },
        });
    const updated = await tx.pdfResourceDocument.update({
      where: { id },
      data: {
        status: "PUBLISHED",
        scheduledAt: null,
        resourceId: resource.id,
      },
    });
    return { document: updated, resourceId: resource.id };
  });

  await revalidatePublicSeo([
    "/free-resources",
    `/free-resources/${publishedSlug}`,
  ]);
  return result;
}
