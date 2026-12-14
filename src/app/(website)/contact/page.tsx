import type { Metadata } from "next";
import Breadcrumb from "@/components/common/Breadcrumb";
import ContactSection from "@/components/ContactSection/ContactSection";

export const metadata: Metadata = {
  title: "Contact Us | Samachitta",
  description:
    "Have a question about our meditation courses, guided practices, or 1-on-1 coaching? Reach out to Samachitta.",
};

export default function ContactPage() {
  return (
    <>
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
      <ContactSection />
    </>
  );
}
