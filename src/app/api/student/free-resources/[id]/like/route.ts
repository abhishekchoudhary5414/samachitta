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
  const cookieVisitorId = parseResourceVisitorId(request);
  const visitorId = cookieVisitorId ?? (!session ? createResourceVisitorId() : null);
  return {
    userId: session?.userId ?? null,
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
  const { id } = await context.params;
  const resource = await prisma.freeResource.findFirst({
    where: { id, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!resource) return NextResponse.json({ error: "Resource not found." }, { status: 404 });

  try {
    await prisma.$transaction(async (tx) => {
      const identityKeys = [
        ...(identity.userId ? [`user:${identity.userId}`] : []),
        ...(identity.visitorId ? [`visitor:${identity.visitorId}`] : []),
      ];
      for (const identityKey of identityKeys) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${id}), hashtext(${identityKey}))`;
      }

      if (identity.userId) {
        const [userLike, guestLike] = await Promise.all([
          tx.resourceLike.findUnique({
            where: { studentId_resourceId: { studentId: identity.userId, resourceId: id } },
            select: { id: true },
          }),
          identity.visitorId
            ? tx.resourceLike.findFirst({
                where: { anonymousVisitorId: identity.visitorId, resourceId: id },
                select: { id: true },
              })
            : null,
        ]);
        if (guestLike && !userLike) {
          await tx.resourceLike.update({
            where: { id: guestLike.id },
            data: { studentId: identity.userId, anonymousVisitorId: null },
          });
        } else if (guestLike && userLike) {
          await tx.resourceLike.delete({ where: { id: guestLike.id } });
          await tx.freeResource.updateMany({
            where: { id, likeCount: { gt: 0 } },
            data: { likeCount: { decrement: 1 } },
          });
        } else if (!userLike) {
          const created = await tx.resourceLike.createMany({
            data: [{ studentId: identity.userId, resourceId: id }],
            skipDuplicates: true,
          });
          if (created.count) {
            await tx.freeResource.update({ where: { id }, data: { likeCount: { increment: 1 } } });
          }
        }
      } else if (identity.visitorId) {
        const existingLike = await tx.resourceLike.findFirst({
          where: { resourceId: id, anonymousVisitorId: identity.visitorId },
          select: { id: true },
        });
        if (!existingLike) {
          await tx.resourceLike.create({
            data: { resourceId: id, anonymousVisitorId: identity.visitorId },
          });
          await tx.freeResource.update({ where: { id }, data: { likeCount: { increment: 1 } } });
        }
      }
    });

    const [like, record] = await Promise.all([
      identity.userId
        ? prisma.resourceLike.findUnique({
            where: { studentId_resourceId: { studentId: identity.userId, resourceId: id } },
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
  } catch (error) {
    console.error("POST /api/student/free-resources/[id]/like failed", error);
    return NextResponse.json({ error: "Could not update your saved resource." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await getIdentity(request);
  const { id } = await context.params;
  const existing = await prisma.freeResource.findFirst({
    where: { id, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!existing) return NextResponse.json({ error: "Resource not found." }, { status: 404 });

  try {
    await prisma.$transaction(async (tx) => {
      const identityKeys = [
        ...(identity.userId ? [`user:${identity.userId}`] : []),
        ...(identity.visitorId ? [`visitor:${identity.visitorId}`] : []),
      ];
      for (const identityKey of identityKeys) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${id}), hashtext(${identityKey}))`;
      }
      const deleted = await tx.resourceLike.deleteMany({
        where: {
          resourceId: id,
          OR: [
            ...(identity.userId ? [{ studentId: identity.userId }] : []),
            ...(identity.visitorId ? [{ anonymousVisitorId: identity.visitorId }] : []),
          ],
        },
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
  } catch (error) {
    console.error("DELETE /api/student/free-resources/[id]/like failed", error);
    return NextResponse.json({ error: "Could not update your saved resource." }, { status: 500 });
  }
}
