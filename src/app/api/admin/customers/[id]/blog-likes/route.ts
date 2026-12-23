import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (session?.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;
  const customer = await prisma.user.findFirst({ where: { id, role: "CUSTOMER" }, select: { id: true, name: true, email: true } });
  if (!customer) return Response.json({ error: "Customer not found." }, { status: 404 });

  const likes = await prisma.blogLike.findMany({
    where: { userId: customer.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      blog: { select: { id: true, title: true, slug: true, excerpt: true, featuredImage: true, status: true } },
    },
  });

  return Response.json({ customer, likes: likes.map((like) => ({ ...like, createdAt: like.createdAt.toISOString() })) });
}