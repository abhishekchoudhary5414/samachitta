import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { id: true, email: true, role: true, status: true } });
  if (!user || user.status !== "ACTIVE" || user.role !== session.role) return Response.json({ error: "Account unavailable." }, { status: 403 });
  return Response.json({ user });
}
