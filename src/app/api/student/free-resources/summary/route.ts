import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "CUSTOMER") return Response.json({ error: "Student access required." }, { status: 403 });
  const [liked, downloads, viewed, videosInProgress] = await Promise.all([
    prisma.resourceLike.count({ where: { studentId: session.userId, resource: { status: "PUBLISHED" } } }),
    prisma.resourceDownload.count({ where: { studentId: session.userId, resource: { status: "PUBLISHED" } } }),
    prisma.resourceView.groupBy({ by: ["resourceId"], where: { studentId: session.userId, resource: { status: "PUBLISHED" } } }),
    prisma.resourceVideoProgress.count({ where: { studentId: session.userId, isCompleted: false, resource: { status: "PUBLISHED" } } }),
  ]);
  return Response.json({ liked, downloads, viewed: viewed.length, videosInProgress });
}
