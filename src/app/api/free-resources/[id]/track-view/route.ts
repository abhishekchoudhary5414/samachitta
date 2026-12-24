import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  parseResourceVisitorId,
  recordResourceView,
  RESOURCE_VISITOR_COOKIE,
} from "@/lib/free-resource-visitor";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const session = await getSession();
  const studentId = session?.role === "CUSTOMER" ? session.userId : null;
  const existingVisitorId = studentId ? null : parseResourceVisitorId(request);
  const visitorId = studentId ? null : existingVisitorId ?? randomUUID();
  const result = await prisma.$transaction((tx) =>
    recordResourceView(tx, id, { studentId, visitorId }),
  );

  if (!result) return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  const response = NextResponse.json({ ok: true, ...result });
  if (!studentId && !existingVisitorId && visitorId) {
    response.cookies.set(RESOURCE_VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}
