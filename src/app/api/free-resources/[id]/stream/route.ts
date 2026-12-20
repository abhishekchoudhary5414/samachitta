import { prisma } from "@/lib/prisma";
import { getDriveFileStream } from "@/lib/google/resource-drive";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const resource = await prisma.freeResource.findFirst({ where: { id, status: "PUBLISHED", resourceType: "VIDEO" }, select: { id: true, fileDriveId: true, videoUrl: true, videoSource: true, mimeType: true } });
  if (!resource) return Response.json({ error: "Video not found." }, { status: 404 });
  if (resource.videoSource === "YOUTUBE" && resource.videoUrl) return Response.redirect(resource.videoUrl, 302);
  if (!resource.fileDriveId) return Response.json({ error: "Video is unavailable." }, { status: 404 });
  const upstream = await getDriveFileStream(resource.fileDriveId, request.headers.get("range") || undefined);
  if (!upstream.ok && upstream.status !== 206) return Response.json({ error: "Video is temporarily unavailable." }, { status: upstream.status === 404 ? 404 : 502 });
  const headers = new Headers({ "Content-Type": resource.mimeType || "video/mp4", "Cache-Control": "private, max-age=60", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" });
  for (const header of ["content-length", "content-range"]) {
    const value = upstream.headers.get(header);
    if (value) headers.set(header, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
