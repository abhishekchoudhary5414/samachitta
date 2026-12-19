import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getPublishedCourses } from "@/lib/course-utils";
import { prisma } from "@/lib/prisma";

const COURSE_COOKIE = "checkout-course";
const COOKIE_PATH = "/checkout";

export async function POST(request: Request) {
  try {
    const { courseSlug } = await request.json();
    if (typeof courseSlug !== "string" || !courseSlug.trim()) {
      return NextResponse.json({ error: "Choose a course before checkout." }, { status: 400 });
    }

    const slug = courseSlug.trim();
    const dbCourse = await prisma.course.findUnique({
      where: { slug },
      select: { isPublished: true },
    });
    const jsonCourse = getPublishedCourses().some((course) => course.slug === slug);
    if ((dbCourse && !dbCourse.isPublished) || (!dbCourse && !jsonCourse)) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const cookieStore = await cookies();
    cookieStore.set(COURSE_COOKIE, slug, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: COOKIE_PATH,
      maxAge: 60 * 60,
    });
    return NextResponse.json({ selected: true });
  } catch {
    return NextResponse.json({ error: "Unable to prepare checkout." }, { status: 500 });
  }
}

