import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";

export const RESOURCE_VISITOR_COOKIE = "samachitta_resource_visitor_id";
const VISITOR_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateResourceVisitorId(value: string | undefined | null): string | null {
  if (!value) return null;
  try {
    const decoded = decodeURIComponent(value);
    return VISITOR_ID_PATTERN.test(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

export function parseResourceVisitorId(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie") || "";
  const cookieValue = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${RESOURCE_VISITOR_COOKIE}=`))
    ?.slice(RESOURCE_VISITOR_COOKIE.length + 1);
  return validateResourceVisitorId(cookieValue);
}

export function resourceLikeIdentityFilter(
  userId: string | null,
  visitorId: string | null,
): Prisma.ResourceLikeWhereInput {
  return {
    OR: [
      ...(userId ? [{ studentId: userId }] : []),
      ...(visitorId ? [{ anonymousVisitorId: visitorId }] : []),
    ],
  };
}

export function createResourceVisitorId(): string {
  return randomUUID();
}

export async function recordResourceView(
  tx: Prisma.TransactionClient,
  resourceId: string,
  identity: { studentId: string | null; visitorId: string | null },
): Promise<{ counted: boolean; viewCount: number } | null> {
  const resource = await tx.freeResource.findFirst({
    where: { id: resourceId, status: "PUBLISHED" },
    select: { id: true, viewCount: true },
  });
  if (!resource) return null;
  // Every tracked request should have a stable identity. Never group unrelated
  // cookie-less guests under a shared SQL NULL identity.
  if (!identity.studentId && !identity.visitorId) {
    return { counted: false, viewCount: resource.viewCount };
  }

  const identityKey = identity.studentId
    ? `student:${identity.studentId}`
    : `visitor:${identity.visitorId}`;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${resourceId}), hashtext(${identityKey}))`;
  const prior = await tx.resourceView.findFirst({
    where: {
      resourceId,
      viewedAt: { gte: new Date(Date.now() - 20 * 60 * 1000) },
      ...(identity.studentId
        ? { studentId: identity.studentId }
        : { anonymousVisitorId: identity.visitorId }),
    },
    select: { id: true },
  });
  if (prior) {
    const current = await tx.freeResource.findUnique({ where: { id: resourceId }, select: { viewCount: true } });
    return { counted: false, viewCount: current?.viewCount ?? resource.viewCount };
  }
  await tx.resourceView.create({
    data: {
      resourceId,
      studentId: identity.studentId,
      anonymousVisitorId: identity.studentId ? null : identity.visitorId,
    },
  });
  const updated = await tx.freeResource.update({
    where: { id: resourceId },
    data: { viewCount: { increment: 1 } },
    select: { viewCount: true },
  });
  return { counted: true, viewCount: updated.viewCount };
}

export async function migrateGuestResourceActivity(
  tx: Prisma.TransactionClient,
  visitorId: string | null,
  studentId: string,
): Promise<void> {
  if (!visitorId) return;

  const [guestLikes, studentLikes] = await Promise.all([
    tx.resourceLike.findMany({
      where: { anonymousVisitorId: visitorId },
      select: { resourceId: true },
    }),
    tx.resourceLike.findMany({
      where: { studentId },
      select: { resourceId: true },
    }),
  ]);

  const studentResourceIds = new Set(studentLikes.map((like) => like.resourceId));
  const duplicateCounts = new Map<string, number>();
  for (const like of guestLikes) {
    if (studentResourceIds.has(like.resourceId)) {
      duplicateCounts.set(like.resourceId, (duplicateCounts.get(like.resourceId) ?? 0) + 1);
    }
  }

  if (guestLikes.length) {
    await tx.resourceLike.createMany({
      data: guestLikes
        .filter((like) => !studentResourceIds.has(like.resourceId))
        .map((like) => ({ studentId, resourceId: like.resourceId })),
      skipDuplicates: true,
    });
    await tx.resourceLike.deleteMany({ where: { anonymousVisitorId: visitorId } });
  }

  for (const [resourceId, count] of duplicateCounts) {
    await tx.freeResource.updateMany({
      where: { id: resourceId, likeCount: { gt: 0 } },
      data: { likeCount: { decrement: count } },
    });
  }

  await Promise.all([
    tx.resourceView.updateMany({
      where: { anonymousVisitorId: visitorId, studentId: null },
      data: { anonymousVisitorId: null, studentId },
    }),
    tx.resourceDownload.updateMany({
      where: { anonymousVisitorId: visitorId, studentId: null },
      data: { anonymousVisitorId: null, studentId },
    }),
  ]);
}
