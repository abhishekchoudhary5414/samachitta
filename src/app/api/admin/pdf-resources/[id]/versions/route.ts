import { getSession } from "@/lib/auth";
import { getDriveFileStream } from "@/lib/google/resource-drive";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession(); if (!session || session.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params; const versionId = new URL(_request.url).searchParams.get("version");
  const document = await prisma.pdfResourceDocument.findUnique({ where: { id }, select: { createdBy: true } }); if (!document) return Response.json({ error: "Document not found." }, { status: 404 }); if (document.createdBy !== session.userId) return Response.json({ error: "Forbidden" }, { status: 403 });
  const version = await prisma.pdfResourceVersion.findFirst({ where: { id: versionId || "", documentId: id } }); if (!version) return Response.json({ error: "PDF version not found." }, { status: 404 });
  const file = await getDriveFileStream(version.fileDriveId); if (!file.ok || !file.body) return Response.json({ error: "Stored PDF version is unavailable." }, { status: 502 });
  return new Response(file.body, { headers: { "Content-Type": "application/pdf", "Content-Length": version.fileSize.toString(), "Content-Disposition": `attachment; filename="resource-v${version.version}.pdf"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
