import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";
import {
  PdfPublicationError,
  publishPdfResourceDocument,
} from "@/lib/pdf-resource-publication";

type PdfDocumentRecord = {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  shortDescription: string;
  author: string | null;
  categoryId: string;
  tags: string[];
  markdown: string;
  template: string;
  settings: unknown;
  status: string;
  isDownloadable: boolean;
  isFeatured: boolean;
  coverDriveId: string | null;
  thumbnailDriveId: string | null;
  fileDriveId: string | null;
  fileSize: bigint | null;
  pageCount: number | null;
  resourceId: string | null;
  createdBy: string;
  versions: Array<{ id: string; version: number; fileSize: bigint }>;
};

type PdfResourceDb = {
  pdfResourceDocument: {
    findUnique(args: { where: { id: string }; include?: unknown; select?: unknown }): Promise<PdfDocumentRecord | null>;
    update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<PdfDocumentRecord>;
    delete(args: { where: { id: string } }): Promise<PdfDocumentRecord>;
  };
};

const pdfDb = prisma as unknown as PdfResourceDb;

async function adminOnly() { const session = await getSession(); return session?.role === "ADMIN" ? session : null; }
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await adminOnly())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params; const document = await pdfDb.pdfResourceDocument.findUnique({ where: { id }, include: { category: true, versions: { orderBy: { version: "desc" } } } });
  if (!document) return Response.json({ error: "Document not found." }, { status: 404 });
  return Response.json({ document: { ...document, fileSize: document.fileSize?.toString() ?? null, versions: document.versions.map((version) => ({ ...version, fileSize: version.fileSize.toString() })) } });
}
const statusSchema = z.object({
  status: z.enum(["DRAFT", "GENERATED", "SCHEDULED", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"]),
  scheduledAt: z.string().datetime().optional(),
});
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await adminOnly(); if (!session) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params; const parsed = statusSchema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return Response.json({ error: "Invalid status." }, { status: 400 });
  const document = await pdfDb.pdfResourceDocument.findUnique({ where: { id } }); if (!document) return Response.json({ error: "Document not found." }, { status: 404 });
  if (document.createdBy !== session.userId) return Response.json({ error: "You do not have permission to change this document." }, { status: 403 });
  const nextStatus = parsed.data.status;
  if (nextStatus === "PUBLISHED") {
    try {
      const result = await publishPdfResourceDocument(id);
      return Response.json({
        document: { ...result.document, fileSize: result.document.fileSize?.toString() ?? null },
        resourceId: result.resourceId,
      });
    } catch (error) {
      if (error instanceof PdfPublicationError) {
        return Response.json({ error: error.message }, { status: error.status });
      }
      throw error;
    }
  }
  if (nextStatus === "SCHEDULED") {
    const scheduledAt = parsed.data.scheduledAt
      ? new Date(parsed.data.scheduledAt)
      : null;
    if (!scheduledAt || scheduledAt <= new Date()) {
      return Response.json({ error: "Choose a future date and time to schedule publication." }, { status: 400 });
    }
    if (!document.fileDriveId || !document.pageCount) {
      return Response.json({ error: "Generate the PDF before scheduling publication." }, { status: 409 });
    }
    if (document.status === "ARCHIVED" || document.status === "PUBLISHED") {
      return Response.json({ error: "Restore or unpublish this document before scheduling it." }, { status: 409 });
    }
    const updated = await pdfDb.pdfResourceDocument.update({
      where: { id },
      data: { status: "SCHEDULED", scheduledAt },
    });
    return Response.json({ document: { ...updated, fileSize: updated.fileSize?.toString() ?? null } });
  }
  if (nextStatus === "GENERATED" && !document.fileDriveId) return Response.json({ error: "Generate the PDF before setting this status." }, { status: 409 });
  if (["UNPUBLISHED", "ARCHIVED"].includes(nextStatus) && document.resourceId) {
    const updated = await prisma.$transaction(async (tx) => {
      const pdfTx = tx as unknown as PdfResourceDb;
      await tx.freeResource.update({ where: { id: document.resourceId! }, data: { status: "DRAFT", publishedAt: null } });
      return pdfTx.pdfResourceDocument.update({ where: { id }, data: { status: nextStatus, scheduledAt: null } });
    });
    await revalidatePublicSeo([`/free-resources/${document.slug}`]);
    return Response.json({ document: { ...updated, fileSize: updated.fileSize?.toString() ?? null } });
  }
  if (document.status === "PUBLISHED") return Response.json({ error: "Unpublish this resource before changing its status." }, { status: 409 });
  if (document.status === "ARCHIVED" && nextStatus !== "DRAFT") return Response.json({ error: "Restore this archived document to draft before changing its status." }, { status: 409 });
  if (["UNPUBLISHED", "ARCHIVED", "DRAFT"].includes(nextStatus) && document.resourceId) {
    const updated = await prisma.$transaction(async (tx) => {
      const pdfTx = tx as unknown as PdfResourceDb;
      await tx.freeResource.update({ where: { id: document.resourceId! }, data: { status: "DRAFT", publishedAt: null } });
      return pdfTx.pdfResourceDocument.update({ where: { id }, data: { status: nextStatus, scheduledAt: null } });
    });
    await revalidatePublicSeo([`/free-resources/${document.slug}`]);
    return Response.json({ document: { ...updated, fileSize: updated.fileSize?.toString() ?? null } });
  }
  const updated = await pdfDb.pdfResourceDocument.update({ where: { id }, data: { status: nextStatus, scheduledAt: null } });
  return Response.json({ document: { ...updated, fileSize: updated.fileSize?.toString() ?? null } });
}
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await adminOnly(); if (!session) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params; const document = await pdfDb.pdfResourceDocument.findUnique({ where: { id }, select: { createdBy: true } }); if (!document) return Response.json({ error: "Document not found." }, { status: 404 }); if (document.createdBy !== session.userId) return Response.json({ error: "You do not have permission to delete this document." }, { status: 403 }); await pdfDb.pdfResourceDocument.delete({ where: { id } }); return Response.json({ deleted: true });
}
