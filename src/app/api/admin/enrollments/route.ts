import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const enrollments = await prisma.enrollment.findMany({
      orderBy: { enrolledAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        course: {
          select: {
            title: true,
            slug: true,
            durationLabel: true,
            priceUsd: true,
          },
        },
      },
    });

    return NextResponse.json({
      enrollments: enrollments.map((e) => ({
        id: e.id,
        studentName: e.user.name,
        studentEmail: e.user.email,
        courseTitle: e.course.title,
        courseSlug: e.course.slug,
        durationLabel: e.course.durationLabel,
        priceUsd: e.course.priceUsd,
        enrolledAt: e.enrolledAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/enrollments error:", error);
    return NextResponse.json(
      { error: "Failed to load enrolled courses." },
      { status: 500 }
    );
  }
}
