import { Suspense } from "react";
import { pageMetadata } from "@/lib/seo/metadata";
import Hero from "@/components/Hero/Hero";
import Introduction from "@/components/Introduction/Introduction";
import FeaturedCourses from "@/components/FeaturedCourses/FeaturedCourses";
import WhyChooseUs from "@/components/WhyChooseUs/WhyChooseUs";
import Testimonials from "@/components/Testimonials/Testimonials";
import ContactSection from "@/components/ContactSection/ContactSection";
import FinalCta from "@/components/FinalCta/FinalCta";
import MeetLifeCoaches from "@/components/LifeCoaches/MeetLifeCoaches";
import SocialMediaHomeSection from "@/components/SocialMedia/SocialMediaHomeSection";
import CoachCardSkeleton from "@/components/LifeCoaches/CoachCardSkeleton";
import SocialMediaSkeleton from "@/components/SocialMedia/SocialMediaSkeleton";

export const metadata = pageMetadata("/");

export default function HomePage() {
  return (
    <>
      <Hero />
      <Introduction />
      <FeaturedCourses />
      <Suspense fallback={<CoachCardSkeleton />}>
        <MeetLifeCoaches />
      </Suspense>
      <WhyChooseUs />
      <Testimonials />
      <Suspense fallback={<SocialMediaSkeleton />}>
        <SocialMediaHomeSection />
      </Suspense>
      <ContactSection />
      <FinalCta />
    </>
  );
}
