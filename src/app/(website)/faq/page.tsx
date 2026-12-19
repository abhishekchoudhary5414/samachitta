import type { Metadata } from "next";
import LegalPageLayout from "@/components/LegalPage/LegalPageLayout";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | SamaChitta",
  description:
    "Answers to common questions about SamaChitta meditation courses, Life Coaches, Google Meet sessions, and wellness assessments.",
};

export default function FaqPage() {
  return (
    <LegalPageLayout
      eyebrow="Help Center"
      title="Frequently Asked Questions"
      subtitle="Everything you need to know about our courses, Life Coaches, and live sessions."
      lastUpdated="December 2026"
      sections={[
        {
          title: "How do I join a live 1-on-1 or course session?",
          paragraphs: [
            "Once your session is scheduled, a unique Google Meet link is automatically generated and shown in your Student Dashboard under My Sessions & Meetings, as well as in your confirmation email.",
          ],
        },
        {
          title: "How does Life Coach assignment work?",
          paragraphs: [
            "You can explore our Life Coaches on the homepage, request your preferred coach, or ask our team to recommend the best coach for your goals from your dashboard.",
          ],
        },
        {
          title: "Can I change my session time slot?",
          paragraphs: [
            "Yes. Inside your enrolled course or dashboard, you can view your Life Coach's available empty slots and reschedule to another open time.",
          ],
        },
        {
          title: "Is the Mental Wellness Assessment a medical diagnosis?",
          paragraphs: [
            "No. It is a 10-question self-reflection tool designed to help you understand your general emotional and mental well-being over the past two weeks.",
          ],
        },
      ]}
    />
  );
}
