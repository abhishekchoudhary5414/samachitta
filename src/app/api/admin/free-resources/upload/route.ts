import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { beginResourceDriveUpload, cancelResourceDriveUpload, type ResourceDriveFolder } from "@/lib/google/resource-drive";

export const runtime = "nodejs";
export const maxDuration = 300;
const inputSchema = z.object({ fileName: z.string().trim().min(1).max(255), mimeType: z.string().max(120), totalBytes: z.number().int().positive().max(Number.MAX_SAFE_INTEGER), kind: z.enum(["thumbnail", "file"]), resourceType: z.enum(["PDF", "VIDEO", "WORKBOOK", "WORKSHEET", "EBOOK"]) });

function uploadOptions(kind: "thumbnail" | "file", resourceType: "PDF" | "VIDEO" | "WORKBOOK" | "WORKSHEET" | "EBOOK", mimeType: string): ResourceDriveFolder | null {
  if (kind === "thumbnail") return ["image/png", "image/jpeg", "image/webp"].includes(mimeType) ? "Thumbnails" : null;
  if (resourceType === "PDF" && mimeType === "application/pdf") return "PDFs";
  if (resourceType === "VIDEO" && ["video/mp4", "video/webm", "video/quicktime"].includes(mimeType)) return "Videos";
  if (resourceType === "WORKBOOK" && mimeType === "application/pdf") return "Workbooks";
  if (resourceType === "WORKSHEET" && mimeType === "application/pdf") return "Worksheets";
  if (resourceType === "EBOOK" && mimeType === "application/pdf") return "eBooks";
  return null;
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid upload details." }, { status: 400 });
  const input = parsed.data;
  const normalizedMimeType = input.fileName.toLowerCase().endsWith(".pdf")
    ? "application/pdf"
    : (!input.mimeType || input.mimeType === "application/octet-stream"
      ? "application/octet-stream"
      : input.mimeType);
  const folder = uploadOptions(input.kind, input.resourceType, normalizedMimeType);
  if (!folder) return Response.json({ error: "This file type is not supported for the selected resource type." }, { status: 415 });
  const maxBytes = Math.max(1, Number(process.env.FREE_RESOURCE_MAX_UPLOAD_BYTES) || 2 * 1024 * 1024 * 1024);
  if (input.totalBytes > maxBytes) return Response.json({ error: `Maximum upload size is ${Math.floor(maxBytes / 1024 / 1024)} MB.` }, { status: 413 });
  const fileName = input.fileName.replace(/[^\w.() -]/g, "_").slice(-180) || `resource-${Date.now()}`;
  let sessionUrl: string | null = null;
  try {
    sessionUrl = await beginResourceDriveUpload({ fileName, mimeType: normalizedMimeType, totalBytes: input.totalBytes, folder });
    const stored = await prisma.resourceUploadSession.create({ data: { adminId: session.userId, sessionUrl, fileName, mimeType: normalizedMimeType, totalBytes: BigInt(input.totalBytes), folderName: folder, expiresAt: new Date(Date.now() + 60 * 60 * 1000) }, select: { id: true } });
    return Response.json({ uploadId: stored.id, fileName, chunkBytes: 8 * 1024 * 1024 }, { status: 201 });
  } catch (error) {
    if (sessionUrl) await cancelResourceDriveUpload(sessionUrl);
    console.error("Free resource Drive upload initialization failed", error);
    return Response.json({ error: "Could not initialize a secure Google Drive upload." }, { status: 502 });
  }
}
