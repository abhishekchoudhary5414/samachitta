import { getSession } from "@/lib/auth";
import { getDriveFileStream } from "@/lib/google/resource-drive";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession(); if (!session || session.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params; const document = await prisma.pdfResourceDocument.findUnique({ where: { id }, select: { createdBy: true, fileDriveId: true, title: true } });
  if (!document) return Response.json({ error: "Document not found." }, { status: 404 }); if (document.createdBy !== session.userId) return Response.json({ error: "Forbidden" }, { status: 403 }); if (!document.fileDriveId) return Response.json({ error: "Generate the PDF before previewing it." }, { status: 404 });
  const upstream = await getDriveFileStream(document.fileDriveId); if (!upstream.ok || !upstream.body) return Response.json({ error: "PDF preview is unavailable." }, { status: 502 });
  const download = new URL(_request.url).searchParams.get("download") === "1";
  const fileName = encodeURIComponent(`${document.title.replace(/[^\w.-]/g, "_")}.pdf`);
  return new Response(upstream.body, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${fileName}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
