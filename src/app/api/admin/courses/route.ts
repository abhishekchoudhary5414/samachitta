import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { CourseLevel } from "@prisma/client";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const {
    title,
    slug,
    categoryId,
    subtitle,
    description,
    priceUsd = 0,
    discountPriceUsd = null,
    sessionCount = 1,
    durationLabel = "4 Weeks",
    level = "BEGINNER",
    imageUrl = "/images/course-placeholder.png",
    isPublished = true,
    benefits = [],
    learningObjectives = [],
    whoShouldEnroll = [],
    requirements = [],
    faqs = [],
    modules = [],
    seo = {},
  } = body;

  if (!title || !slug || !categoryId || !description) {
    return NextResponse.json(
      { error: "Title, slug, category, and description are required." },
      { status: 400 }
    );
  }

  const cleanSlug = String(slug)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");

  const existing = await prisma.course.findUnique({ where: { slug: cleanSlug } });
  if (existing) {
    return NextResponse.json(
      { error: "A course with this slug already exists." },
      { status: 409 }
    );
  }

  const course = await prisma.course.create({
    data: {
      title: String(title).trim(),
      slug: cleanSlug,
      categoryId,
      subtitle: subtitle ? String(subtitle).trim() : null,
      description: String(description).trim(),
      learningObjectives: Array.isArray(learningObjectives) ? learningObjectives : [],
      benefits: Array.isArray(benefits) ? benefits : [],
      whoShouldEnroll: Array.isArray(whoShouldEnroll) ? whoShouldEnroll : [],
      requirements: Array.isArray(requirements) ? requirements : [],
      faqs: Array.isArray(faqs) ? faqs : [],
      priceUsd: Math.round(Number(priceUsd) || 0),
      discountPriceUsd: discountPriceUsd
        ? Math.round(Number(discountPriceUsd))
        : null,
      sessionCount: Number(sessionCount) || 1,
      durationLabel: String(durationLabel).trim(),
      level: level as CourseLevel,
      imageUrl: String(imageUrl).trim(),
      isPublished: Boolean(isPublished),
      metaTitle: seo.title ? String(seo.title).trim() : null,
      metaDescription: seo.description ? String(seo.description).trim() : null,
      canonicalUrl: seo.canonicalPath ? String(seo.canonicalPath).trim() : null,
      ogImage: seo.ogImage ? String(seo.ogImage).trim() : String(imageUrl).trim(),
      noIndex: Boolean(seo.noIndex),
      ...(Array.isArray(modules) && modules.length > 0
        ? {
            modules: {
              create: modules.map(
                (
                  m: {
                    title: string;
                    weekNumber?: number;
                    dayNumber?: number;
                    lessons?: Array<{
                      title: string;
                      description?: string;
                      durationMinutes?: number;
                    }>;
                  },
                  mIdx: number
                ) => ({
                  title: m.title,
                  weekNumber: Number(m.weekNumber) || 1,
                  dayNumber: Number(m.dayNumber) || 1,
                  sortOrder: mIdx + 1,
                  lessons: {
                    create: (m.lessons || []).map((l, lIdx) => ({
                      title: l.title,
                      description: l.description || null,
                      durationMinutes: Number(l.durationMinutes) || 15,
                      sortOrder: lIdx + 1,
                    })),
                  },
                })
              ),
            },
          }
        : {}),
    },
  });

  revalidateTag("homepage-course-categories", "max");
  revalidateTag("public-courses", "max");
  await revalidatePublicSeo(course.isPublished && !course.noIndex ? [`/courses/${course.slug}`] : []);
  return NextResponse.json({ course }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { courseId, isPublished } = await request.json();
  const previous = await prisma.course.findUnique({ where: { id: courseId }, select: { slug: true, isPublished: true, noIndex: true, isArchived: true } });
  const updated = await prisma.course.update({
    where: { id: courseId },
    data: { isPublished: Boolean(isPublished) },
  });

  revalidateTag("homepage-course-categories", "max");
  revalidateTag("public-courses", "max");
  const changedPaths = new Set<string>();
  if (previous?.isPublished && !previous.noIndex && !previous.isArchived) changedPaths.add(`/courses/${previous.slug}`);
  if (updated.isPublished && !updated.noIndex && !updated.isArchived) changedPaths.add(`/courses/${updated.slug}`);
  await revalidatePublicSeo([...changedPaths]);
  return NextResponse.json({ course: updated });
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { courseId } = await request.json();
  const course = await prisma.course.findUnique({ where: { id: courseId }, select: { slug: true, isPublished: true, noIndex: true, isArchived: true } });
  await prisma.course.delete({ where: { id: courseId } });

  revalidateTag("homepage-course-categories", "max");
  revalidateTag("public-courses", "max");
  await revalidatePublicSeo(course?.isPublished && !course.noIndex && !course.isArchived ? [`/courses/${course.slug}`] : []);
  return NextResponse.json({ ok: true });
}
