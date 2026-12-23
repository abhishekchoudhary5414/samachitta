import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const GUEST_COOKIE = "serena_blog_guest";
const GUEST_ID_PATTERN = /^[0-9a-f-]{36}$/i;

type LikeIdentity =
  | { kind: "user"; userId: string }
  | { kind: "guest"; guestId: string; isNewGuest: boolean };

async function getLikeIdentity(): Promise<LikeIdentity> {
  const session = await getSession();
  if (session?.role === "CUSTOMER") {
    const customer = await prisma.user.findUnique({ where: { id: session.userId }, select: { id: true } });
    if (customer) return { kind: "user", userId: customer.id };
  }

  const cookieStore = await cookies();
  const storedId = cookieStore.get(GUEST_COOKIE)?.value;
  const guestId = storedId && GUEST_ID_PATTERN.test(storedId) ? storedId : crypto.randomUUID();
  return { kind: "guest", guestId, isNewGuest: guestId !== storedId };
}

function responseWithGuestCookie(
  body: Record<string, unknown>,
  identity: Awaited<ReturnType<typeof getLikeIdentity>>,
) {
  const response = Response.json(body);
  if (identity.kind === "guest" && identity.isNewGuest) {
    response.headers.append(
      "Set-Cookie",
      `${GUEST_COOKIE}=${identity.guestId}; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
    );
  }
  return response;
}

async function getPublishedBlog(id: string) {
  return prisma.blog.findFirst({ where: { id, status: "PUBLISHED" }, select: { id: true, likeCount: true } });
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const [blog, identity] = await Promise.all([getPublishedBlog(id), getLikeIdentity()]);
  if (!blog) return Response.json({ error: "Article not found." }, { status: 404 });

  const like = identity.kind === "user"
    ? await prisma.blogLike.findUnique({ where: { userId_blogId: { userId: identity.userId, blogId: id } }, select: { id: true } })
    : await prisma.blogLike.findUnique({ where: { guestId_blogId: { guestId: identity.guestId, blogId: id } }, select: { id: true } });
  return responseWithGuestCookie({ liked: Boolean(like), likeCount: blog.likeCount }, identity);
}

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const [blog, identity] = await Promise.all([getPublishedBlog(id), getLikeIdentity()]);
  if (!blog) return Response.json({ error: "Article not found." }, { status: 404 });

  await prisma.$transaction(async (tx) => {
    const result = await tx.blogLike.createMany({
      data: [{ blogId: id, ...(identity.kind === "user" ? { userId: identity.userId } : { guestId: identity.guestId }) }],
      skipDuplicates: true,
    });
    if (result.count > 0) await tx.blog.update({ where: { id }, data: { likeCount: { increment: 1 } } });
  });

  const updatedBlog = await prisma.blog.findUnique({ where: { id }, select: { likeCount: true } });
  return responseWithGuestCookie({ liked: true, likeCount: updatedBlog?.likeCount ?? blog.likeCount }, identity);
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const [blog, identity] = await Promise.all([getPublishedBlog(id), getLikeIdentity()]);
  if (!blog) return Response.json({ error: "Article not found." }, { status: 404 });

  await prisma.$transaction(async (tx) => {
    const result = await tx.blogLike.deleteMany({
      where: { blogId: id, ...(identity.kind === "user" ? { userId: identity.userId } : { guestId: identity.guestId }) },
    });
    if (result.count > 0) await tx.blog.updateMany({ where: { id, likeCount: { gt: 0 } }, data: { likeCount: { decrement: 1 } } });
  });

  const updatedBlog = await prisma.blog.findUnique({ where: { id }, select: { likeCount: true } });
  return responseWithGuestCookie({ liked: false, likeCount: updatedBlog?.likeCount ?? blog.likeCount }, identity);
}