import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getDriveFileMetadata, getDriveFileStream } from "@/lib/google/resource-drive";
import { findBuilderImageAccess } from "@/lib/pdf-resource-access";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const [resource, category] = await Promise.all([
    prisma.freeResource.findFirst({ where: { thumbnailDriveId: id, status: "PUBLISHED" }, select: { id: true } }),
    prisma.resourceCategory.findFirst({ where: { thumbnailDriveId: id, isActive: true }, select: { id: true } }),
  ]);
  const session = await getSession();
  const builderImage = await findBuilderImageAccess(id, session?.role === "ADMIN");
  if (!resource && !category && !builderImage) {
    const draft = session?.role === "ADMIN" ? await prisma.freeResource.findFirst({ where: { thumbnailDriveId: id }, select: { id: true } }) : null;
    if (!draft) return new Response("Not found", { status: 404 });
  }
  try {
    const metadata = await getDriveFileMetadata(id);
    if (!metadata.mimeType?.startsWith("image/")) return new Response("Unsupported media", { status: 415 });
    const upstream = await getDriveFileStream(id);
    if (!upstream.ok || !upstream.body) return new Response("Image unavailable", { status: 502 });
    return new Response(upstream.body, { headers: { "Content-Type": metadata.mimeType, "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return new Response("Image unavailable", { status: 502 });
  }
}
