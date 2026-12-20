import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cancelResourceDriveUpload, getResourceDriveUploadStatus, sendResourceDriveChunk } from "@/lib/google/resource-drive";

export const runtime = "nodejs";
export const maxDuration = 300;
const MAX_CHUNK_BYTES = 8 * 1024 * 1024;

function fileSignatureMatches(buffer: Buffer, mimeType: string, folderName: string) {
  if (folderName === "Thumbnails") {
    if (mimeType === "image/png") return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    if (mimeType === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    if (mimeType === "image/webp") return buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
    return false;
  }
  if (mimeType === "application/pdf") return buffer.subarray(0, Math.min(buffer.byteLength, 1024)).toString("binary").includes("%PDF-");
  if (mimeType === "video/mp4" || mimeType === "video/quicktime") return buffer.toString("ascii", 4, 8) === "ftyp";
  if (mimeType === "video/webm") return buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  return false;
}

export async function PATCH(request: Request, context: { params: Promise<{ uploadId: string }> }) {
  const admin = await getSession();
  if (!admin || admin.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
  const { uploadId } = await context.params;
  const upload = await prisma.resourceUploadSession.findFirst({ where: { id: uploadId, adminId: admin.userId } });
  if (!upload) return Response.json({ error: "Upload session not found." }, { status: 404 });
  if (upload.expiresAt < new Date()) {
    await cancelResourceDriveUpload(upload.sessionUrl);
    await prisma.resourceUploadSession.delete({ where: { id: upload.id } });
    return Response.json({ error: "Upload session expired. Start the upload again." }, { status: 410 });
  }
  const header = request.headers.get("content-range") || "";
  const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(header);
  if (!range) return Response.json({ error: "A valid Content-Range header is required." }, { status: 400 });
  const start = Number(range[1]); const end = Number(range[2]); const total = Number(range[3]);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || !Number.isSafeInteger(total) || BigInt(total) !== upload.totalBytes || start !== Number(upload.nextOffset) || end < start || end >= total || end - start + 1 > MAX_CHUNK_BYTES) {
    return Response.json({ error: "Chunk range is invalid or out of sequence." }, { status: 416, headers: { "Upload-Offset": upload.nextOffset.toString() } });
  }
  const declaredLength = Number(request.headers.get("content-length"));
  if (declaredLength && declaredLength !== end - start + 1) return Response.json({ error: "Chunk size does not match Content-Range." }, { status: 400 });
  const bytes = Buffer.from(await request.arrayBuffer());
  if (!bytes.length || bytes.byteLength !== end - start + 1 || bytes.byteLength > MAX_CHUNK_BYTES) return Response.json({ error: "Upload chunks must be between 1 byte and 8 MiB." }, { status: 413 });
  if (start === 0 && !fileSignatureMatches(bytes, upload.mimeType, upload.folderName)) return Response.json({ error: "File contents do not match the declared media type." }, { status: 415 });

  try {
    const result = await sendResourceDriveChunk(upload.sessionUrl, bytes, start, total);
    if (result.status === 200 || result.status === 201) {
      if (!result.file?.id) throw new Error("Drive completed upload without a file ID.");
      await prisma.resourceUploadSession.delete({ where: { id: upload.id } });
      return Response.json({ complete: true, driveFileId: result.file.id, fileName: result.file.name || upload.fileName, mimeType: result.file.mimeType || upload.mimeType, fileSize: result.file.size || upload.totalBytes.toString(), ...(upload.folderName === "Thumbnails" ? { url: `/api/free-resources/assets/${result.file.id}` } : {}) });
    }
    if (result.status === 308) {
      const googleRange = result.range && /(?:bytes=)?0-(\d+)/.exec(result.range);
      const nextOffset = googleRange ? Number(googleRange[1]) + 1 : end + 1;
      if (!Number.isSafeInteger(nextOffset) || nextOffset <= start || nextOffset > total) throw new Error("Google Drive returned an invalid upload offset.");
      await prisma.resourceUploadSession.update({ where: { id: upload.id }, data: { nextOffset: BigInt(nextOffset) } });
      if (nextOffset >= total) {
        const status = await getResourceDriveUploadStatus(upload.sessionUrl, total);
        if (status.status === 200 || status.status === 201) {
          if (!status.file?.id) throw new Error("Drive completed upload without a file ID.");
          await prisma.resourceUploadSession.delete({ where: { id: upload.id } });
          return Response.json({ complete: true, driveFileId: status.file.id, fileName: status.file.name || upload.fileName, mimeType: status.file.mimeType || upload.mimeType, fileSize: status.file.size || upload.totalBytes.toString(), ...(upload.folderName === "Thumbnails" ? { url: `/api/free-resources/assets/${status.file.id}` } : {}) });
        }
      }
      return Response.json({ complete: false, uploadedBytes: nextOffset }, { headers: { "Upload-Offset": String(nextOffset) } });
    }
    if (result.status === 404 || result.status === 410) {
      await prisma.resourceUploadSession.delete({ where: { id: upload.id } });
      return Response.json({ error: "Google Drive upload session expired." }, { status: 410 });
    }
    return Response.json({ error: "Google Drive did not accept the upload chunk." }, { status: 502 });
  } catch (error) {
    console.error("Free resource upload chunk failed", error);
    return Response.json({ error: "Could not transfer this file chunk to Google Drive." }, { status: 502 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ uploadId: string }> }) {
  const admin = await getSession();
  if (!admin || admin.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
  const { uploadId } = await context.params;
  const upload = await prisma.resourceUploadSession.findFirst({ where: { id: uploadId, adminId: admin.userId } });
  if (!upload) return Response.json({ ok: true });
  await cancelResourceDriveUpload(upload.sessionUrl);
  await prisma.resourceUploadSession.delete({ where: { id: upload.id } });
  return Response.json({ ok: true });
}
