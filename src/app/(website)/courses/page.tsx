import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import type { CourseCategory, Course } from "@/types/course";
import CoursesClient from "./CoursesClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Online Meditation & Manifestation Courses",
  description:
    "Explore self-paced online meditation courses, manifestation programs, breathwork, and personal growth classes priced in USD for US learners.",
  keywords: [
    "Online Meditation Courses",
    "Manifestation Courses Online",
    "Law of Attraction Course",
    "Guided Meditation Classes",
    "Mindfulness Courses",
    "Abundance Mindset Course",
    "Personal Growth Programs",
    "Online Spiritual Wellness Courses",
  ],
};

export default async function CoursesPage() {
  const session = await getSession();
  const [dbCategories, dbCourses, enrollments] = await Promise.all([
    prisma.courseCategory.findMany({
      where: { isPublished: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    }),
    prisma.course.findMany({
      where: { isPublished: true },
      include: { category: true },
      orderBy: { createdAt: "desc" },
    }),
    session
      ? prisma.enrollment.findMany({
          where: { userId: session.userId },
          select: { courseId: true },
        })
      : Promise.resolve([]),
  ]);
  const enrolledCourseIds = enrollments.map((e) => e.courseId);

  const categories: CourseCategory[] = dbCategories.map((c) => ({
    id: c.slug,
    name: c.name,
    slug: c.slug,
    tagline: c.isFeatured ? "Featured Path" : "Learning Path",
    description: c.shortDescription || c.description || "",
    image: c.imageUrl || "/images/course-placeholder.jpg",
    icon: "Sparkles",
    topics: [],
    seo: { metaTitle: c.name, metaDescription: c.shortDescription || "" },
  }));

  const courses: Course[] = dbCourses.map((c) => {
    const effectiveCents =
      c.discountPriceUsd && c.discountPriceUsd < c.priceUsd
        ? c.discountPriceUsd
        : c.priceUsd;
    const levelMap: Record<string, Course["level"]> = {
      BEGINNER: "Beginner",
      INTERMEDIATE: "Intermediate",
      ADVANCED: "Advanced",
    };
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      category: c.category?.slug || c.categoryId,
      subcategory: "",
      level: levelMap[c.level] || "Beginner",
      duration: c.durationLabel || "Self-paced",
      shortDescription: c.subtitle || "",
      description: c.description || "",
      image: c.imageUrl || "/images/course-placeholder.jpg",
      thumbnail: c.imageUrl || "/images/course-placeholder.jpg",
      format: "Self-paced",
      instructor: {
        name: "SamaChitta",
        designation: "Mindfulness Guide",
        bio: "",
        image: "/logo/logo.svg",
      },
      language: "English",
      totalLessons: c.sessionCount,
      enrolledCount: 0,
      rating: 5,
      reviewCount: 0,
      whatYouWillLearn: c.learningObjectives,
      learningOutcomes: c.learningObjectives,
      accessType: "lifetime",
      features: [],
      isPopular: false,
      seo: { metaTitle: c.title, metaDescription: c.subtitle || "", keywords: [] },
      tags: [],
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
      pricing: {
        type: effectiveCents === 0 ? "free" : "one-time",
        amount: effectiveCents / 100,
        currency: "USD",
      },
      isFeatured: false,
      isPublished: c.isPublished,
      modules: [],
      benefits: c.benefits.map((b) => ({ title: b, description: "" })),
      whoShouldEnroll: c.whoShouldEnroll,
      requirements: c.requirements,
      faqs: Array.isArray(c.faqs)
        ? (c.faqs as Array<{ question: string; answer: string }>)
        : [],
    };
  });

  return (
    <CoursesClient
      categories={categories}
      courses={courses}
      enrolledCourseIds={enrolledCourseIds}
    />
  );
}