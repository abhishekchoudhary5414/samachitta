import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  createResourceVisitorId,
  parseResourceVisitorId,
  RESOURCE_VISITOR_COOKIE,
} from "@/lib/free-resource-visitor";

async function getIdentity(request: Request) {
  const session = await getSession();
  if (session && session.role !== "CUSTOMER") {
    return { error: NextResponse.json({ error: "Student access required." }, { status: 403 }) };
  }
  const cookieVisitorId = parseResourceVisitorId(request);
  const visitorId = cookieVisitorId ?? (!session ? createResourceVisitorId() : null);
  return {
    studentId: session?.role === "CUSTOMER" ? session.userId : null,
    visitorId,
    shouldSetCookie: !session && !cookieVisitorId,
  };
}

function setVisitorCookie(response: NextResponse, visitorId: string | null, shouldSetCookie: boolean) {
  if (!visitorId || !shouldSetCookie) return response;
  response.cookies.set(RESOURCE_VISITOR_COOKIE, visitorId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await getIdentity(request);
  if ("error" in identity) return identity.error;
  const { id } = await context.params;
  const resource = await prisma.freeResource.findFirst({
    where: { id, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!resource) return NextResponse.json({ error: "Resource not found." }, { status: 404 });

  await prisma.$transaction(async (tx) => {
    if (identity.studentId && identity.visitorId) {
      const [studentLike, guestLike] = await Promise.all([
        tx.resourceLike.findUnique({
          where: { studentId_resourceId: { studentId: identity.studentId, resourceId: id } },
          select: { id: true },
        }),
        tx.resourceLike.findFirst({
          where: { anonymousVisitorId: identity.visitorId, resourceId: id },
          select: { id: true },
        }),
      ]);
      if (guestLike) {
        await tx.resourceLike.delete({ where: { id: guestLike.id } });
        if (!studentLike) {
          await tx.resourceLike.create({ data: { studentId: identity.studentId, resourceId: id } });
        } else {
          await tx.freeResource.updateMany({
            where: { id, likeCount: { gt: 0 } },
            data: { likeCount: { decrement: 1 } },
          });
        }
      } else if (!studentLike) {
        await tx.resourceLike.create({ data: { studentId: identity.studentId, resourceId: id } });
        await tx.freeResource.update({ where: { id }, data: { likeCount: { increment: 1 } } });
      }
    } else {
      const result = await tx.resourceLike.createMany({
        data: [{ resourceId: id, studentId: null, anonymousVisitorId: identity.visitorId }],
        skipDuplicates: true,
      });
      if (result.count) {
        await tx.freeResource.update({ where: { id }, data: { likeCount: { increment: 1 } } });
      }
    }
  });

  const [like, record] = await Promise.all([
    identity.studentId
      ? prisma.resourceLike.findUnique({
          where: { studentId_resourceId: { studentId: identity.studentId, resourceId: id } },
          select: { id: true },
        })
        : prisma.resourceLike.findFirst({
          where: { anonymousVisitorId: identity.visitorId, resourceId: id },
          select: { id: true },
        }),
    prisma.freeResource.findUnique({ where: { id }, select: { likeCount: true } }),
  ]);
  return setVisitorCookie(
    NextResponse.json({ liked: Boolean(like), likeCount: record?.likeCount ?? 0 }),
    identity.visitorId,
    identity.shouldSetCookie,
  );
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await getIdentity(request);
  if ("error" in identity) return identity.error;
  const { id } = await context.params;
  const existing = await prisma.freeResource.findFirst({
    where: { id, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!existing) return NextResponse.json({ error: "Resource not found." }, { status: 404 });

  await prisma.$transaction(async (tx) => {
    const deleted = await tx.resourceLike.deleteMany({
      where: identity.studentId && identity.visitorId
        ? { resourceId: id, OR: [{ studentId: identity.studentId }, { anonymousVisitorId: identity.visitorId }] }
        : identity.studentId
          ? { resourceId: id, studentId: identity.studentId }
          : { resourceId: id, anonymousVisitorId: identity.visitorId },
    });
    if (deleted.count) {
      await tx.freeResource.updateMany({
        where: { id, likeCount: { gt: 0 } },
        data: { likeCount: { decrement: deleted.count } },
      });
    }
  });

  const record = await prisma.freeResource.findUnique({ where: { id }, select: { likeCount: true } });
  return setVisitorCookie(
    NextResponse.json({ liked: false, likeCount: record?.likeCount ?? 0 }),
    identity.visitorId,
    identity.shouldSetCookie,
  );
}
