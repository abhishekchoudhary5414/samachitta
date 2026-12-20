import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function requireStudent() {
  const session = await getSession();
  if (!session) return { error: Response.json({ error: "Please sign in to save resources." }, { status: 401 }) };
  if (session.role !== "CUSTOMER") return { error: Response.json({ error: "Student access required." }, { status: 403 }) };
  return { userId: session.userId };
}

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const student = await requireStudent();
  if (student.error) return student.error;
  const { id } = await context.params;
  const resource = await prisma.freeResource.findFirst({ where: { id, status: "PUBLISHED" }, select: { id: true } });
  if (!resource) return Response.json({ error: "Resource not found." }, { status: 404 });
  await prisma.$transaction(async (tx) => {
    const result = await tx.resourceLike.createMany({ data: [{ studentId: student.userId, resourceId: id }], skipDuplicates: true });
    if (result.count) await tx.freeResource.update({ where: { id }, data: { likeCount: { increment: 1 } } });
  });
  const [liked, record] = await Promise.all([
    prisma.resourceLike.findUnique({ where: { studentId_resourceId: { studentId: student.userId, resourceId: id } }, select: { id: true } }),
    prisma.freeResource.findUnique({ where: { id }, select: { likeCount: true } }),
  ]);
  return Response.json({ liked: Boolean(liked), likeCount: record?.likeCount || 0 });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const student = await requireStudent();
  if (student.error) return student.error;
  const { id } = await context.params;
  await prisma.$transaction(async (tx) => {
    const result = await tx.resourceLike.deleteMany({ where: { studentId: student.userId, resourceId: id } });
    if (result.count) await tx.freeResource.updateMany({ where: { id }, data: { likeCount: { decrement: 1 } } });
  });
  const record = await prisma.freeResource.findUnique({ where: { id }, select: { likeCount: true, status: true } });
  return Response.json({ liked: false, likeCount: record?.status === "PUBLISHED" ? record.likeCount : 0 });
}
