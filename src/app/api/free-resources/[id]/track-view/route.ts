import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const resource = await prisma.freeResource.findFirst({ where: { id, status: "PUBLISHED" }, select: { id: true } });
  if (!resource) return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  const session = await getSession();
  const userId = session?.role === "CUSTOMER" ? session.userId : null;
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)samachitta_visitor_id=([^;]+)/);
  const rawVisitor = match?.[1] ? decodeURIComponent(match[1]) : null;
  const visitorId = rawVisitor && /^[A-Za-z0-9_-]{8,100}$/.test(rawVisitor) ? rawVisitor : null;
  if (!userId && !visitorId) return NextResponse.json({ ok: true, counted: false });
  const where = { resourceId: id, viewedAt: { gte: new Date(Date.now() - 20 * 60 * 1000) }, ...(userId ? { studentId: userId } : { anonymousVisitorId: visitorId }) };
  const prior = await prisma.resourceView.findFirst({ where, select: { id: true } });
  if (prior) return NextResponse.json({ ok: true, counted: false });
  await prisma.$transaction([
    prisma.resourceView.create({ data: { resourceId: id, studentId: userId, anonymousVisitorId: userId ? null : visitorId } }),
    prisma.freeResource.update({ where: { id }, data: { viewCount: { increment: 1 } } }),
  ]);
  return NextResponse.json({ ok: true, counted: true });
}
