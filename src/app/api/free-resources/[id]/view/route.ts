import { prisma } from "@/lib/prisma";
import { getDriveFileStream } from "@/lib/google/resource-drive";
import { randomUUID } from "node:crypto";
import { getSession } from "@/lib/auth";
import { parseResourceVisitorId, recordResourceView, RESOURCE_VISITOR_COOKIE } from "@/lib/free-resource-visitor";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const resource = await prisma.freeResource.findFirst({ where: { id, status: "PUBLISHED", fileDriveId: { not: null }, resourceType: { in: ["PDF", "WORKBOOK", "WORKSHEET", "EBOOK"] } }, select: { id: true, fileDriveId: true, originalFileName: true, mimeType: true } });
  if (!resource?.fileDriveId) return Response.json({ error: "Preview is unavailable." }, { status: 404 });
  const upstream = await getDriveFileStream(resource.fileDriveId, request.headers.get("range") || undefined);
  if ((!upstream.ok && upstream.status !== 206) || !upstream.body) return Response.json({ error: "Resource preview is temporarily unavailable." }, { status: upstream.status === 404 ? 404 : 502 });
  const session = await getSession();
  const studentId = session?.role === "CUSTOMER" ? session.userId : null;
  const existingVisitorId = studentId ? null : parseResourceVisitorId(request);
  const visitorId = studentId ? null : existingVisitorId ?? randomUUID();
  const view = await prisma.$transaction((tx) => recordResourceView(tx, id, { studentId, visitorId }));
  if (!view) return Response.json({ error: "Resource not found." }, { status: 404 });
  const headers = new Headers({ "Content-Type": resource.mimeType || "application/pdf", "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(resource.originalFileName || "resource.pdf")}`, "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" });
  headers.set("X-Resource-View-Count", String(view.viewCount));
  if (!studentId && !existingVisitorId && visitorId) {
    headers.append("Set-Cookie", `${RESOURCE_VISITOR_COOKIE}=${encodeURIComponent(visitorId)}; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly${process.env.NODE_ENV === "production" ? "; Secure" : ""}`);
  }
  for (const header of ["content-length", "content-range"]) {
    const value = upstream.headers.get(header);
    if (value) headers.set(header, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
