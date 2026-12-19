import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import CoursePlayerClient from "./CoursePlayerClient";


export default async function CoursePlayerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const { slug } = await params;
  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      modules: {
        orderBy: { sortOrder: "asc" },
        include: {
          lessons: { orderBy: { sortOrder: "asc" } },
        },
      },
    },
  });

  if (!course) {
    notFound();
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: {
      userId_courseId: {
        userId: session.userId,
        courseId: course.id,
      },
    },
  });

  if (!enrollment && session.role !== "ADMIN") {
    redirect(`/courses/${slug}`);
  }

  const progress = await prisma.lessonProgress.findMany({
    where: { userId: session.userId, completed: true },
    select: { lessonId: true },
  });

  return (
    <CoursePlayerClient
      courseTitle={course.title}
      courseSlug={course.slug}
      modules={course.modules}
      initialCompletedIds={progress.map((p) => p.lessonId)}
    />
  );
}
