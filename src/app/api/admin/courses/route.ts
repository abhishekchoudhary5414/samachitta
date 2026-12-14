import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { courseId, isPublished } = await request.json();
  const updated = await prisma.course.update({
    where: { id: courseId },
    data: { isPublished: Boolean(isPublished) },
  });

  return NextResponse.json({ course: updated });
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { courseId } = await request.json();
  await prisma.course.delete({ where: { id: courseId } });

  return NextResponse.json({ ok: true });
}
