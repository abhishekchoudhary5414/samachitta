import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { parseResourceVisitorId } from "@/lib/free-resource-visitor";

export async function GET(request: Request) {
  const ids = [...new Set((new URL(request.url).searchParams.get("ids") || "").split(",").filter(Boolean))];
  if (!ids.length || ids.length > 48 || ids.some((id) => id.length > 64)) {
    return Response.json({ error: "Provide between 1 and 48 valid resource IDs." }, { status: 400 });
  }

  const [resources, session] = await Promise.all([
    prisma.freeResource.findMany({
      where: { id: { in: ids }, status: "PUBLISHED" },
      select: { id: true, viewCount: true, downloadCount: true, likeCount: true },
    }),
    getSession(),
  ]);
  const visitorId = session?.role === "CUSTOMER" ? null : parseResourceVisitorId(request);
  const likedRows = resources.length && (session?.role === "CUSTOMER" || visitorId)
    ? await prisma.resourceLike.findMany({
        where: {
          resourceId: { in: resources.map((resource) => resource.id) },
          ...(session?.role === "CUSTOMER" ? { studentId: session.userId } : { anonymousVisitorId: visitorId }),
        },
        select: { resourceId: true },
      })
    : [];
  const likedIds = new Set(likedRows.map((row) => row.resourceId));
  return Response.json(
    { resources: resources.map((resource) => ({ ...resource, liked: likedIds.has(resource.id) })) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
