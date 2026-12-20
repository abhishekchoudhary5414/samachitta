import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getDriveFileStream } from "@/lib/google/resource-drive";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const resource = await prisma.freeResource.findFirst({ where: { id, status: "PUBLISHED", isDownloadable: true, resourceType: { in: ["PDF", "WORKBOOK", "WORKSHEET", "EBOOK"] }, fileDriveId: { not: null } }, select: { id: true, fileDriveId: true, originalFileName: true, mimeType: true, resourceType: true } });
  if (!resource?.fileDriveId) return Response.json({ error: "Download is unavailable." }, { status: 404 });
  const upstream = await getDriveFileStream(resource.fileDriveId, request.headers.get("range") || undefined);
  if (!upstream.ok && upstream.status !== 206) return Response.json({ error: "Resource file is temporarily unavailable." }, { status: upstream.status === 404 ? 404 : 502 });
  const session = await getSession();
  const visitorCookie = request.headers.get("cookie")?.match(/(?:^|;\s*)samachitta_visitor_id=([^;]+)/)?.[1];
  const visitorId = visitorCookie && /^[A-Za-z0-9_-]{8,100}$/.test(visitorCookie) ? decodeURIComponent(visitorCookie) : null;
  await prisma.$transaction([
    prisma.resourceDownload.create({ data: { resourceId: id, studentId: session?.role === "CUSTOMER" ? session.userId : null, anonymousVisitorId: session?.role === "CUSTOMER" ? null : visitorId } }),
    prisma.freeResource.update({ where: { id }, data: { downloadCount: { increment: 1 } } }),
  ]);
  const headers = new Headers({
    "Content-Type": resource.mimeType || upstream.headers.get("content-type") || "application/octet-stream",
    "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(resource.originalFileName || `${resource.id}.pdf`)}`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  for (const header of ["content-length", "content-range", "accept-ranges"]) {
    const value = upstream.headers.get(header);
    if (value) headers.set(header, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
