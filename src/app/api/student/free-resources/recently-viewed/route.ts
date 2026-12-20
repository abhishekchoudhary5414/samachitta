import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { publicResourceSelect, serializeResource } from "@/lib/resources";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "CUSTOMER") return Response.json({ error: "Student access required." }, { status: 403 });
  const rows = await prisma.resourceView.findMany({ where: { studentId: session.userId, resource: { status: "PUBLISHED" } }, orderBy: { viewedAt: "desc" }, distinct: ["resourceId"], take: 100, select: { viewedAt: true, resource: { select: publicResourceSelect() } } });
  return Response.json({ resources: rows.map((row) => ({ ...serializeResource(row.resource), viewedAt: row.viewedAt })) });
}
