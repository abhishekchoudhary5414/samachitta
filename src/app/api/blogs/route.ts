import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const GUEST_COOKIE = "serena_blog_guest";
const GUEST_ID_PATTERN = /^[0-9a-f-]{36}$/i;
const PAGE_SIZE = 8;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const query = (url.searchParams.get("q") || "").trim().slice(0, 100);
  const category = (url.searchParams.get("category") || "").trim().slice(0, 120);
  const where = {
    status: "PUBLISHED" as const,
    ...(query ? { title: { contains: query, mode: "insensitive" as const } } : {}),
    ...(category ? { category: { slug: category } } : {}),
  };

  const session = await getSession();
  const cookieStore = await cookies();
  const storedGuestId = cookieStore.get(GUEST_COOKIE)?.value;
  const guestId = storedGuestId && GUEST_ID_PATTERN.test(storedGuestId) ? storedGuestId : crypto.randomUUID();
  const userId = session?.role === "CUSTOMER" ? session.userId : null;
  const likeIdentity = userId ? { userId } : { guestId };

  const [total, rows] = await Promise.all([
    prisma.blog.count({ where }),
    prisma.blog.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        featuredImage: true,
        publishedAt: true,
        likeCount: true,
        category: { select: { name: true } },
        likes: { where: likeIdentity, select: { id: true }, take: 1 },
      },
    }),
  ]);

  const response = Response.json({
    blogs: rows.map(({ likes, ...blog }) => ({ ...blog, liked: likes.length > 0 })),
    total,
    page,
    pageSize: PAGE_SIZE,
    pages: Math.ceil(total / PAGE_SIZE),
  });
  if (!userId && guestId !== storedGuestId) {
    response.headers.append("Set-Cookie", `${GUEST_COOKIE}=${guestId}; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly${process.env.NODE_ENV === "production" ? "; Secure" : ""}`);
  }
  return response;
}
