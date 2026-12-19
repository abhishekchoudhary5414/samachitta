import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getCourseBySlug } from "@/lib/course-utils";
import { prisma } from "@/lib/prisma";
import type { CoursePricing } from "@/types/course";
import Breadcrumb from "@/components/common/Breadcrumb";
import CheckoutClient from "./CheckoutClient";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const session = await getSession();

  if (!session) {
    redirect(`/login?redirect=/checkout/${courseSlug}`);
  }

  const dbCourse = await prisma.course.findUnique({ where: { slug: courseSlug } });
  const jsonCourse = getCourseBySlug(courseSlug);
  const dbPriceCents = dbCourse
    ? dbCourse.discountPriceUsd !== null && dbCourse.discountPriceUsd < dbCourse.priceUsd
      ? dbCourse.discountPriceUsd
      : dbCourse.priceUsd
    : 0;
  const dbPricing: CoursePricing | undefined = dbCourse
    ? {
        type: dbPriceCents === 0 ? "free" : "one-time",
        amount: dbPriceCents / 100,
        currency: "USD",
        ...(dbCourse.discountPriceUsd !== null && dbCourse.discountPriceUsd < dbCourse.priceUsd
          ? {
              originalAmount: dbCourse.priceUsd / 100,
              discount: Math.round(
                ((dbCourse.priceUsd - dbCourse.discountPriceUsd) / dbCourse.priceUsd) * 100
              ),
            }
          : {}),
      }
    : undefined;
  const course = dbCourse?.isPublished
    ? {
        id: dbCourse.id,
        slug: dbCourse.slug,
        title: dbCourse.title,
        thumbnail: dbCourse.imageUrl || "/images/course-placeholder.jpg",
        duration: dbCourse.durationLabel || "Self-paced",
        accessType: "Lifetime access",
        pricing: dbPricing!,
      }
    : dbCourse
      ? undefined
      : jsonCourse;
  if (!course) {
    notFound();
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Courses", href: "/courses" },
          { label: course.title, href: `/courses/${course.slug}` },
          { label: "Checkout" },
        ]}
      />
      <CheckoutClient
        course={course}
        customerName={session.name}
        customerEmail={session.email}
      />
    </>
  );
}
