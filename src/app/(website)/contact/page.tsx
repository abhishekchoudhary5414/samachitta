import type { Metadata } from "next";
import Breadcrumb from "@/components/common/Breadcrumb";
import ContactSection from "@/components/ContactSection/ContactSection";

export const metadata: Metadata = {
  title: "Contact Us | SamaChitta",
  description:
    "Have a question about our meditation courses, guided practices, or 1-on-1 coaching? Reach out to SamaChitta.",
};

export default function ContactPage() {
  return (
    <>
      <ContactSection />
    </>
  );
}
