import type { Metadata } from "next";
import LegalPageLayout, { type LegalSection } from "./LegalPageLayout";

export const metadata: Metadata = {
  title: "Privacy Policy | Samachitta",
  description:
    "Learn how Samachitta collects, protects, and respects your personal and wellness data.",
};

const SECTIONS: LegalSection[] = [
  {
    title: "Information We Collect",
    icon: "data",
    paragraphs: [
      "We collect only the information you provide when creating an account, enrolling in courses, booking 1-on-1 sessions, or completing self-reflection wellness assessments—such as your name, email address, date of birth, gender, timezone, and session preferences.",
    ],
  },
  {
    title: "How We Use Your Information",
    icon: "usage",
    paragraphs: [
      "Your data is used to deliver your meditation courses, schedule Google Meet sessions with your Life Coach, personalize your wellness recommendations, and send essential booking or account notifications.",
      "We never sell or rent your personal information to third parties.",
    ],
  },
  {
    title: "Wellness Assessments & Coach Notes",
    icon: "wellness",
    paragraphs: [
      "Your Mental Wellness Assessment responses are stored securely in your private account. Private session notes recorded by your assigned Life Coach are visible only to your coach and are never shared publicly.",
    ],
  },
  {
    title: "Data Security & Contact",
    icon: "security",
    paragraphs: [
      "We use encrypted connections, hashed passwords, and role-based access controls to protect your account. To request data export or deletion, email us using the address below.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      eyebrow="Legal & Privacy"
      title="Privacy Policy"
      subtitle="Your trust and inner peace matter to us. Here is how Samachitta handles your personal information."
      lastUpdated="December 2026"
      contactEmail="hello@serenapath.com"
      sections={SECTIONS}
    />
  );
}