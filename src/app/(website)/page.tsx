import { prisma } from "@/lib/prisma";
import { getCategoryById, getFeaturedCourses } from "@/lib/course-utils";
import Hero from "@/components/Hero/Hero";
import Introduction from "@/components/Introduction/Introduction";
import FeaturedCourses, {
  CourseCardItem,
} from "@/components/FeaturedCourses/FeaturedCourses";
import WhyChooseUs from "@/components/WhyChooseUs/WhyChooseUs";
import HowItWorks from "@/components/HowItWorks/HowItWorks";
import GuidedMeditationsSection, {
  MeditationItem,
} from "@/components/GuidedMeditationsSection/GuidedMeditationsSection";
import PractitionerIntro from "@/components/PractitionerIntro/PractitionerIntro";
import Testimonials, {
  TestimonialItem,
} from "@/components/Testimonials/Testimonials";
import Newsletter from "@/components/Newsletter/Newsletter";
import ContactSection from "@/components/ContactSection/ContactSection";
import FinalCta from "@/components/FinalCta/FinalCta";
import MeetLifeCoaches from "@/components/LifeCoaches/MeetLifeCoaches";


export default async function HomePage() {
  const jsonFeatured = getFeaturedCourses();
  const courses: CourseCardItem[] = jsonFeatured.map((c) => ({
    id: c.id,
    title: c.title,
    slug: c.slug,
    subtitle: c.shortDescription,
    priceUsd: Math.round(c.pricing.amount * 100),
    level: c.level,
    durationLabel: c.duration,
    categoryName: getCategoryById(c.category)?.name || "Mindfulness",
    lessonCount: c.totalLessons,
  }));

  let meditations: MeditationItem[] = [];
  let testimonials: TestimonialItem[] = [];

  try {
    meditations = await prisma.meditation.findMany({
      where: { isPublished: true, isFeatured: true },
      orderBy: { createdAt: "asc" },
      take: 3,
    });

    testimonials = await prisma.testimonial.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: "asc" },
      take: 6,
    });
  } catch {
    // Graceful fallback if database is not yet migrated/seeded
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Samachitta",
    description:
      "Online meditation courses, guided mindfulness programs, and manifestation coaching for clients in the United States.",
    areaServed: "US",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <FeaturedCourses courses={courses} />
      <Introduction />
      <MeetLifeCoaches />
      <WhyChooseUs />
      <HowItWorks />
      <GuidedMeditationsSection meditations={meditations} />
      <PractitionerIntro />
      <Testimonials testimonials={testimonials} />
      <Newsletter />
      <ContactSection />
      <FinalCta />
    </>
  );
}
