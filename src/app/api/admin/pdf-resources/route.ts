import { z } from "zod";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_PDF_SETTINGS, PDF_TEMPLATES } from "@/lib/pdf-resource-builder";

const schema = z.object({
  id: z.string().optional(), title: z.string().trim().min(2).max(180), slug: z.string().trim().min(2).max(120), subtitle: z.string().max(250).optional().nullable(),
  shortDescription: z.string().trim().min(5).max(320), author: z.string().max(120).optional().nullable(), categoryId: z.string().min(1),
  tags: z.array(z.string().max(40)).max(30).default([]), markdown: z.string().max(500_000), template: z.enum(PDF_TEMPLATES), settings: z.object({ pageSize: z.enum(["a4", "a5", "letter"]).default("a4"), orientation: z.enum(["portrait", "landscape"]).default("portrait"), fontSize: z.number().min(7).max(28).default(11), headingSize: z.number().min(12).max(48).default(19), lineSpacing: z.number().min(1).max(2.5).default(1.5), margin: z.number().min(24).max(90).default(48), fontFamily: z.enum(["helvetica", "times", "courier"]).optional(), coverPage: z.boolean().default(true), header: z.boolean().default(true), footer: z.boolean().default(true), pageNumbers: z.boolean().default(true), tableOfContents: z.boolean().default(false), watermark: z.boolean().default(false), closingPage: z.boolean().default(false) }).default(DEFAULT_PDF_SETTINGS),
  status: z.enum(["DRAFT", "GENERATED", "SCHEDULED", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"]).default("DRAFT"), isDownloadable: z.boolean().default(true), isFeatured: z.boolean().default(false), coverDriveId: z.string().max(200).optional().nullable(), thumbnailDriveId: z.string().max(200).optional().nullable(), images: z.array(z.object({ driveFileId: z.string().regex(/^[A-Za-z0-9_-]{10,200}$/), alt: z.string().max(250).default(""), caption: z.string().max(300).default(""), width: z.enum(["full", "half"]).default("full"), align: z.enum(["center", "left", "right"]).default("center") })).max(100).default([]),
});
async function adminOnly() { const session = await getSession(); return session?.role === "ADMIN" ? session : null; }
const serialize = <T extends { fileSize: bigint | null }>(item: T) => ({ ...item, fileSize: item.fileSize?.toString() ?? null });

export async function GET(request: Request) {
  if (!(await adminOnly())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const url = new URL(request.url); const page = Math.max(1, Number(url.searchParams.get("page")) || 1); const take = 20; const q = (url.searchParams.get("q") || "").trim().slice(0, 100); const status = url.searchParams.get("status");
  const where = { ...(status && ["DRAFT", "GENERATED", "SCHEDULED", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"].includes(status) ? { status: status as "DRAFT" | "GENERATED" | "SCHEDULED" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED" } : {}), ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { slug: { contains: q, mode: "insensitive" as const } }] } : {}) };
  const [documents, total, categories] = await Promise.all([prisma.pdfResourceDocument.findMany({ where, include: { category: { select: { id: true, name: true } }, versions: { orderBy: { version: "desc" }, take: 5 } }, orderBy: { updatedAt: "desc" }, skip: (page - 1) * take, take }), prisma.pdfResourceDocument.count({ where }), prisma.resourceCategory.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: [{ displayOrder: "asc" }, { name: "asc" }] })]);
  return new Response(
    JSON.stringify(
      { documents: documents.map((item) => serialize(item)), categories, total, page, pages: Math.ceil(total / take) },
      (_, v) => (typeof v === "bigint" ? Number(v) : v)
    ),
    { headers: { "Content-Type": "application/json" } }
  );
}

export async function POST(request: Request) {
  const session = await adminOnly(); if (!session) return Response.json({ error: "Forbidden" }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return Response.json({ error: "Invalid resource document.", details: parsed.error.flatten() }, { status: 400 });
  const { id, ...data } = parsed.data;
  const category = await prisma.resourceCategory.findFirst({ where: { id: data.categoryId, isActive: true }, select: { id: true } }); if (!category) return Response.json({ error: "Choose an active resource category." }, { status: 400 });
  const markdownImageIds = Array.from(data.markdown.matchAll(/\]\(drive:([A-Za-z0-9_-]+)\)/g), (match) => match[1]);
  const submittedImageIds = new Set(data.images.map((image) => image.driveFileId));
  if (markdownImageIds.length > 20 || markdownImageIds.some((driveId) => !submittedImageIds.has(driveId))) return Response.json({ error: "Content images must use uploaded Drive references and may not exceed 20 images." }, { status: 400 });
  try {
    if (!id && ["PUBLISHED", "SCHEDULED"].includes(data.status)) return Response.json({ error: "Generate the PDF before publishing or scheduling it." }, { status: 409 });
    const documentData = { ...data, images: data.images as Prisma.InputJsonValue, settings: data.settings as Prisma.InputJsonValue };
    if (id) {
      const current = await prisma.pdfResourceDocument.findUnique({ where: { id }, select: { createdBy: true } });
      if (!current) return Response.json({ error: "Document not found." }, { status: 404 });
      if (current.createdBy !== session.userId) return Response.json({ error: "You do not have permission to edit this document." }, { status: 403 });
      if (data.status === "PUBLISHED") {
        const existing = await prisma.pdfResourceDocument.findUnique({ where: { id }, select: { fileDriveId: true } });
        if (!existing?.fileDriveId) return Response.json({ error: "Generate the PDF before publishing." }, { status: 409 });
      }
      const editableData = { title: documentData.title, slug: documentData.slug, subtitle: documentData.subtitle, shortDescription: documentData.shortDescription, author: documentData.author, categoryId: documentData.categoryId, tags: documentData.tags, coverDriveId: documentData.coverDriveId, thumbnailDriveId: documentData.thumbnailDriveId, images: documentData.images, markdown: documentData.markdown, template: documentData.template, settings: documentData.settings, isDownloadable: documentData.isDownloadable, isFeatured: documentData.isFeatured };
      const document = await prisma.pdfResourceDocument.update({ where: { id }, data: editableData });
      return Response.json({ document: serialize(document) });
    }
    const document = await prisma.pdfResourceDocument.create({ data: { ...documentData, createdBy: session.userId } });
    return Response.json({ document: serialize(document) }, { status: id ? 200 : 201 });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") return Response.json({ error: "That slug is already in use." }, { status: 409 });
    return Response.json({ error: "Could not save this resource document." }, { status: 500 });
  }
}
