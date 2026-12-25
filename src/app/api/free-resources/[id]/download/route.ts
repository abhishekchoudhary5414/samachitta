import { prisma } from "@/lib/prisma";
import { randomUUID } from "node:crypto";
import { getSession } from "@/lib/auth";
import { getDriveFileStream } from "@/lib/google/resource-drive";
import { parseResourceVisitorId, RESOURCE_VISITOR_COOKIE } from "@/lib/free-resource-visitor";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const resource = await prisma.freeResource.findFirst({ where: { id, status: "PUBLISHED", isDownloadable: true, resourceType: { in: ["PDF", "WORKBOOK", "WORKSHEET", "EBOOK"] }, fileDriveId: { not: null } }, select: { id: true, fileDriveId: true, originalFileName: true, mimeType: true, resourceType: true } });
  if (!resource?.fileDriveId) return Response.json({ error: "Download is unavailable." }, { status: 404 });
  const upstream = await getDriveFileStream(resource.fileDriveId, request.headers.get("range") || undefined);
  if ((!upstream.ok && upstream.status !== 206) || !upstream.body) return Response.json({ error: "Resource file is temporarily unavailable." }, { status: upstream.status === 404 ? 404 : 502 });
  const session = await getSession();
  const studentId = session?.role === "CUSTOMER" ? session.userId : null;
  const existingVisitorId = studentId ? null : parseResourceVisitorId(request);
  const visitorId = studentId ? null : existingVisitorId ?? randomUUID();
  const requestedEventKey = new URL(request.url).searchParams.get("eventKey");
  const eventKey = requestedEventKey && /^[0-9a-f-]{36}$/i.test(requestedEventKey)
    ? requestedEventKey
    : randomUUID();
  const downloadCount = await prisma.$transaction(async (tx) => {
    const created = await tx.resourceDownload.createMany({
      data: [{ resourceId: id, studentId, anonymousVisitorId: visitorId, eventKey }],
      skipDuplicates: true,
    });
    const updated = created.count
      ? await tx.freeResource.update({ where: { id }, data: { downloadCount: { increment: 1 } }, select: { downloadCount: true } })
      : await tx.freeResource.findUnique({ where: { id }, select: { downloadCount: true } });
    return updated?.downloadCount ?? 0;
  });
  const headers = new Headers({
    "Content-Type": resource.mimeType || upstream.headers.get("content-type") || "application/octet-stream",
    "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(resource.originalFileName || `${resource.id}.pdf`)}`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Resource-Download-Count": String(downloadCount),
  });
  if (!studentId && !existingVisitorId && visitorId) {
    headers.append(
      "Set-Cookie",
      `${RESOURCE_VISITOR_COOKIE}=${encodeURIComponent(visitorId)}; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
    );
  }
  for (const header of ["content-length", "content-range", "accept-ranges"]) {
    const value = upstream.headers.get(header);
    if (value) headers.set(header, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
