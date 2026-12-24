import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { publicResourceSelect, serializeResource } from "@/lib/resources";
import { cookies } from "next/headers";
import { RESOURCE_VISITOR_COOKIE, validateResourceVisitorId } from "@/lib/free-resource-visitor";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "CUSTOMER") return Response.json({ error: "Student access required." }, { status: 403 });
  const cookieStore = await cookies();
  const visitorId = validateResourceVisitorId(cookieStore.get(RESOURCE_VISITOR_COOKIE)?.value);
  const [studentRows, guestRows] = await Promise.all([
    prisma.resourceLike.findMany({
      where: { studentId: session.userId, resource: { status: "PUBLISHED" } },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { createdAt: true, resource: { select: publicResourceSelect() } },
    }),
    visitorId
      ? prisma.resourceLike.findMany({
          where: { anonymousVisitorId: visitorId, resource: { status: "PUBLISHED" } },
          orderBy: { createdAt: "desc" },
          take: 100,
          select: { createdAt: true, resource: { select: publicResourceSelect() } },
        })
      : Promise.resolve([]),
  ]);
  const likesByResource = new Map<string, { resource: (typeof studentRows)[number]["resource"]; createdAt: Date }>();
  [...studentRows, ...guestRows].forEach((row) => {
    const current = likesByResource.get(row.resource.id);
    if (!current || row.createdAt > current.createdAt) likesByResource.set(row.resource.id, row);
  });
  const resources = [...likesByResource.values()]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 100)
    .map((row) => ({ ...serializeResource(row.resource), liked: true, likedAt: row.createdAt }));
  return Response.json({ resources }, { headers: { "Cache-Control": "private, no-store" } });
}
