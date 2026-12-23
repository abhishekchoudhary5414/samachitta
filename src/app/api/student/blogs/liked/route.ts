import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "CUSTOMER") return Response.json({ error: "Customer access required." }, { status: 403 });

  const url = new URL(request.url);
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const pageSize = 8;
  const [total, likes] = await Promise.all([prisma.blogLike.count({ where: { userId: session.userId, blog: { status: "PUBLISHED" } } }), prisma.blogLike.findMany({
    where: { userId: session.userId, blog: { status: "PUBLISHED" } },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: {
      id: true,
      createdAt: true,
      blog: {
        select: {
          id: true,
          title: true,
          slug: true,
          excerpt: true,
          featuredImage: true,
          publishedAt: true,
          category: { select: { name: true } },
        },
      },
    },
  })]);

  return Response.json({
    total,
    page,
    pageSize,
    pages: Math.ceil(total / pageSize),
    blogs: likes.map(({ id, createdAt, blog }) => ({
      id,
      likedAt: createdAt.toISOString(),
      blog: { ...blog, publishedAt: blog.publishedAt?.toISOString() ?? null },
    })),
  });
}