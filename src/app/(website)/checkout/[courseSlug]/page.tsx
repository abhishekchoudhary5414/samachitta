import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getCourseBySlug } from "@/lib/course-utils";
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

  const course = getCourseBySlug(courseSlug);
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
