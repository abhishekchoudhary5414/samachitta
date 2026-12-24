import { z } from "zod";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadResourceToDrive } from "@/lib/google/resource-drive";
import { generateResourcePdf, PDF_TEMPLATES, type PdfSettings } from "@/lib/pdf-resource-builder";
import { getDriveFileMetadata, getDriveFileStream } from "@/lib/google/resource-drive";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const runtime = "nodejs";
export const maxDuration = 300;
const inputSchema = z.object({ id: z.string().optional(), document: z.record(z.string(), z.unknown()).optional() });

type PdfResourceDocumentRecord = {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  author: string | null;
  markdown: string;
  template: string;
  settings: unknown;
  status: string;
  coverDriveId: string | null;
  images: unknown;
  createdBy: string;
  fileDriveId: string | null;
  fileSize: bigint | null;
  pageCount: number | null;
};

type PdfResourceDb = {
  pdfResourceDocument: {
    findUnique(args: { where: { id: string } }): Promise<PdfResourceDocumentRecord | null>;
    update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<PdfResourceDocumentRecord>;
  };
  pdfResourceVersion: {
    findFirst(args: { where: { documentId: string }; orderBy: { version: "desc" }; select: { version: true } }): Promise<{ version: number } | null>;
    create(args: { data: { documentId: string; version: number; markdown: string; template: string; settings: Prisma.InputJsonValue; fileDriveId: string; fileSize: bigint; pageCount: number } }): Promise<unknown>;
  };
};

const pdfDb = prisma as unknown as PdfResourceDb;

export async function POST(request: Request) {
  const session = await getSession(); if (!session || session.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
  const parsed = inputSchema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return Response.json({ error: "Invalid generation request." }, { status: 400 });
  let document = parsed.data.id ? await pdfDb.pdfResourceDocument.findUnique({ where: { id: parsed.data.id } }) : null;
  if (!document && parsed.data.document) {
    const response = await fetch(new URL("/api/admin/pdf-resources", request.url), { method: "POST", headers: { cookie: request.headers.get("cookie") || "", "content-type": "application/json" }, body: JSON.stringify(parsed.data.document), cache: "no-store" });
    const result = await response.json() as { document?: { id: string }; error?: string };
    if (!response.ok || !result.document) return Response.json({ error: result.error || "Save the draft before generation." }, { status: response.status });
    document = await pdfDb.pdfResourceDocument.findUnique({ where: { id: result.document.id } });
  }
  if (!document) return Response.json({ error: "Document not found. Save the draft first." }, { status: 404 });
  if (document.createdBy !== session.userId) return Response.json({ error: "You do not have permission to generate this document." }, { status: 403 });
  if (document.status === "PUBLISHED") return Response.json({ error: "Unpublish this resource before regenerating its public PDF." }, { status: 409 });
  if (document.status === "ARCHIVED") return Response.json({ error: "Restore this archived document to draft before generating a new PDF." }, { status: 409 });
  if (document.markdown.length > 200_000) return Response.json({ error: "Markdown exceeds the 200,000 character PDF generation limit." }, { status: 413 });
  if (!document.markdown.trim()) return Response.json({ error: "Add Markdown content before generating the PDF." }, { status: 400 });
  if (!PDF_TEMPLATES.includes(document.template as (typeof PDF_TEMPLATES)[number])) return Response.json({ error: "Unsupported PDF template." }, { status: 400 });
  try {
    const rawSettings = { pageSize: "a4", orientation: "portrait", fontSize: 11, headingSize: 19, lineSpacing: 1.5, margin: 48, coverPage: true, header: true, footer: true, pageNumbers: true, tableOfContents: false, watermark: false, closingPage: false, ...(document.settings as Record<string, unknown>) };
    const settingsSchema = z.object({ pageSize: z.enum(["a4", "a5", "letter"]), orientation: z.enum(["portrait", "landscape"]), fontSize: z.number().min(7).max(28), headingSize: z.number().min(12).max(48), lineSpacing: z.number().min(1).max(2.5), margin: z.number().min(24).max(90), fontFamily: z.enum(["helvetica", "times", "courier"]).optional(), coverPage: z.boolean(), header: z.boolean(), footer: z.boolean(), pageNumbers: z.boolean(), tableOfContents: z.boolean(), watermark: z.boolean(), closingPage: z.boolean() });
    const validatedSettings = settingsSchema.safeParse(rawSettings);
    if (!validatedSettings.success) return Response.json({ error: "PDF settings are invalid or outside supported limits." }, { status: 400 });
    const settings = validatedSettings.data as PdfSettings;
    const markdownImageIds: string[] = [];
    const markdownImagePattern = /\]\(drive:([A-Za-z0-9_-]+)\)/g;
    let markdownImageMatch: RegExpExecArray | null;
    while ((markdownImageMatch = markdownImagePattern.exec(document.markdown))) {
      if (markdownImageMatch[1]) markdownImageIds.push(markdownImageMatch[1]);
    }
    const imageIds = Array.from(new Set([document.coverDriveId, ...markdownImageIds].filter((value): value is string => Boolean(value))));
    if (imageIds.length > 21) return Response.json({ error: "A PDF may reference at most 20 content images and one cover image." }, { status: 400 });
    const imageValues: unknown[] = Array.isArray(document.images) ? document.images : [];
    const storedImageIds = new Set(
      imageValues
        .filter((image: unknown): image is { driveFileId: string } => typeof image === "object" && image !== null && "driveFileId" in image && typeof (image as { driveFileId?: unknown }).driveFileId === "string")
        .map((image) => image.driveFileId)
    );
    if (imageIds.some((id) => id !== document.coverDriveId && !storedImageIds.has(id))) return Response.json({ error: "A Markdown image reference is not attached to this document." }, { status: 400 });
    const imageEntries = await Promise.all(imageIds.map(async (id) => {
      const response = await getDriveFileStream(id);
      if (!response.ok) throw new Error("An image could not be retrieved from Drive.");
      const metadata = await getDriveFileMetadata(id);
      const mime = metadata.mimeType || response.headers.get("content-type") || "";
      if (!/^image\/(png|jpeg)$/.test(mime)) throw new Error("A document image has an unsupported format; upload PNG or JPEG.");
      const lengthHeader = response.headers.get("content-length");
      if (lengthHeader && Number(lengthHeader) > 8 * 1024 * 1024) throw new Error("Document image exceeds the 8 MB size limit.");
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.byteLength > 8 * 1024 * 1024) throw new Error("Document image exceeds the 8 MB size limit.");
      const format = mime === "image/jpeg" ? "jpeg" : "png";
      return [id, `data:image/${format};base64,${bytes.toString("base64")}`] as const;
    }));
    const images = Object.fromEntries(imageEntries);
    const coverImage = document.coverDriveId ? images[document.coverDriveId] : undefined;
    const storedImages: Array<{ driveFileId: string; caption: string }> = imageValues
      .filter((image: unknown): image is { driveFileId: string; caption: string } => typeof image === "object" && image !== null && "driveFileId" in image && typeof (image as { driveFileId?: unknown }).driveFileId === "string" && "caption" in image && typeof (image as { caption?: unknown }).caption === "string")
      .map((image) => ({ driveFileId: image.driveFileId, caption: image.caption }));
    const imageCaptions = Object.fromEntries(
      storedImages
        .filter((image) => typeof image.caption === "string" && image.caption.length > 0)
        .map((image) => [image.driveFileId, image.caption])
    );
    let logoImage: string | undefined;
    try {
      const logo = await readFile(join(process.cwd(), "public", "logo", "logo.png"));
      logoImage = `data:image/png;base64,${logo.toString("base64")}`;
    } catch {
      logoImage = undefined;
    }
    const pdf = generateResourcePdf({ title: document.title, subtitle: document.subtitle, author: document.author, markdown: document.markdown, template: document.template as (typeof PDF_TEMPLATES)[number], settings, coverImage, images, imageCaptions, logo: logoImage });
    const maxBytes = Math.max(1, Number(process.env.FREE_RESOURCE_MAX_UPLOAD_BYTES) || 2 * 1024 * 1024 * 1024); if (pdf.buffer.byteLength > maxBytes) return Response.json({ error: "Generated PDF exceeds the configured Drive upload limit." }, { status: 413 });
    const uploaded = await uploadResourceToDrive({ buffer: pdf.buffer, fileName: `${document.slug}.pdf`, mimeType: "application/pdf", folder: "PDFs" });
    const size = BigInt(pdf.buffer.byteLength);
    const updated = await prisma.$transaction(async (tx) => {
      const pdfTx = tx as unknown as PdfResourceDb;
      const latestVersion = await pdfTx.pdfResourceVersion.findFirst({ where: { documentId: document.id }, orderBy: { version: "desc" }, select: { version: true } });
      await pdfTx.pdfResourceVersion.create({ data: { documentId: document.id, version: (latestVersion?.version ?? 0) + 1, markdown: document.markdown, template: document.template, settings: document.settings as Prisma.InputJsonValue, fileDriveId: uploaded.driveFileId, fileSize: size, pageCount: pdf.pageCount } });
      return pdfTx.pdfResourceDocument.update({ where: { id: document.id }, data: { fileDriveId: uploaded.driveFileId, fileSize: size, pageCount: pdf.pageCount, generatedAt: new Date(), status: document.status === "PUBLISHED" ? "PUBLISHED" : "GENERATED" } });
    });
    return Response.json({ document: { ...updated, fileSize: updated.fileSize?.toString() ?? null }, pageCount: pdf.pageCount });
  } catch (error) {
    console.error("PDF resource generation failed", error);
    return Response.json({ error: "PDF generation or Google Drive upload failed. The saved draft remains available for retry." }, { status: 502 });
  }
}
