import { prisma } from "@/lib/prisma";
import { pageMetadata } from "@/lib/seo/metadata";
import Hero from "@/components/Hero/Hero";
import Introduction from "@/components/Introduction/Introduction";
import FeaturedCourses from "@/components/FeaturedCourses/FeaturedCourses";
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
import SocialMediaSection from "@/components/SocialMedia/SocialMediaSection";
import FinalCta from "@/components/FinalCta/FinalCta";
import MeetLifeCoaches from "@/components/LifeCoaches/MeetLifeCoaches";

export const metadata = pageMetadata("/");

export default async function HomePage() {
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

  return (
    <>
      <Hero />
      <Introduction />
      <FeaturedCourses />
      <MeetLifeCoaches />
      <WhyChooseUs />
      <HowItWorks />
      <GuidedMeditationsSection meditations={meditations} />
      <PractitionerIntro />
      <Testimonials testimonials={testimonials} />
      <Newsletter />
      <SocialMediaSection />
      <ContactSection />
      <FinalCta />
    </>
  );
}
