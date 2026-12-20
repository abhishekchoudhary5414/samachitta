import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { getCourseBySlug } from "@/lib/course-utils";
import { prisma } from "@/lib/prisma";
import type { CoursePricing } from "@/types/course";
import CheckoutClient from "./CheckoutClient";

export const metadata: Metadata = { title: "Secure Checkout", robots: { index: false, follow: false, noarchive: true } };
export default async function CheckoutPage() {
  const cookieStore = await cookies();
  const courseSlug = cookieStore.get("checkout-course")?.value;
  if (!courseSlug) notFound();

  const session = await getSession();
  if (!session) {
    redirect(`/login?redirect=${encodeURIComponent("/checkout")}`);
  }

  const account = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { currency: true },
  });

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
  if (!course) notFound();

  return (
    <CheckoutClient
      course={course}
      customerName={session.name}
      customerEmail={session.email}
      customerCurrency={account?.currency || "USD"}
    />
  );
}
