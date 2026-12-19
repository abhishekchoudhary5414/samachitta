import type { Metadata } from "next";
import TermsPageLayout, { type TermsSection } from "./TermPageLayout";

export const metadata: Metadata = {
  title: "Terms & Conditions | SamaChitta",
  description:
    "Terms and conditions governing your use of SamaChitta courses, Life Coach sessions, and wellness tools.",
};

const SECTIONS: TermsSection[] = [
  {
    title: "Acceptance of Terms",
    icon: "accept",
    paragraphs: [
      "By accessing or using SamaChitta, you agree to be bound by these Terms & Conditions and our Privacy Policy.",
    ],
  },
  {
    title: "Educational & Wellness Purpose",
    icon: "purpose",
    paragraphs: [
      "All meditation courses, manifestation programs, Life Coach sessions, and self-assessment tools offered on SamaChitta are for educational and personal wellness purposes only.",
    ],
  },
  {
    title: "Accounts & Conduct",
    icon: "account",
    paragraphs: [
      "You are responsible for maintaining the confidentiality of your account credentials. Course materials and live session links are for your personal use and may not be redistributed or resold.",
    ],
  },
  {
    title: "Payments & Scheduling",
    icon: "payment",
    paragraphs: [
      "Course enrollments and 1-on-1 coaching sessions are confirmed upon successful payment. Rescheduling or cancellations are governed by our Refund Policy.",
    ],
  },
];

export default function TermsPage() {
  return (
    <TermsPageLayout
      eyebrow="Legal & Terms"
      title="Terms & Conditions"
      subtitle="Please review these terms carefully before using SamaChitta's courses, coaching sessions, and wellness tools."
      lastUpdated="December 2026"
      sections={SECTIONS}
    />
  );
}