import { prisma } from "@/lib/prisma";

export async function findBuilderImageAccess(driveId: string, isAdmin: boolean) {
  const documents = await prisma.pdfResourceDocument.findMany({ where: isAdmin ? {} : { status: "PUBLISHED" }, select: { coverDriveId: true, thumbnailDriveId: true, images: true } });
  const mentioned = documents.some((document) => document.coverDriveId === driveId || document.thumbnailDriveId === driveId || (Array.isArray(document.images) && document.images.some((image) => typeof image === "object" && image !== null && "driveFileId" in image && image.driveFileId === driveId)));
  return documents.length > 0 || mentioned;
}
